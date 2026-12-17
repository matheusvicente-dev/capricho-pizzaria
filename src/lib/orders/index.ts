import { useState, useEffect, useCallback, useMemo } from "react";
import { toast } from "sonner";
import { ensureWritten, supabase } from "@/lib/core/supabase";
import { generateSecureOrderId, sanitizeCsvCell } from "@/lib/core/security";
import {
  sendNativePushNotification,
  getWebhookConfig,
  triggerWhatsAppWebhook,
} from "@/lib/core/notifications";
import {
  formatStatusWhatsAppText,
  buildWhatsAppStatusMessage,
  buildWhatsAppPostSaleMessage,
  buildWhatsAppDirectLink,
  parseWhatsAppOrderText,
  type WhatsAppParserOptions,
} from "@/lib/orders/orders-whatsapp";

export {
  formatStatusWhatsAppText,
  buildWhatsAppStatusMessage,
  buildWhatsAppPostSaleMessage,
  buildWhatsAppDirectLink,
  parseWhatsAppOrderText,
  type WhatsAppParserOptions,
};

export type OrderStatus =
  "recebido" | "preparando" | "pronto" | "em_entrega" | "entregue" | "cancelado";

export type OrderItem = {
  id: string;
  name: string;
  category:
    | "salgadas"
    | "doces"
    | "especiais"
    | "combos"
    | "promocoes"
    | "bebidas"
    | "meia-a-meia"
    | string;
  size?: "broto" | "grande" | "unica" | string;
  qty: number;
  price: number;
  adicionais?: { name: string; price: number }[];
  obs?: string;
  slug?: string; // produto (ou "meia-a-b"): o banco confere o preço por ele
};

export type OrderRecord = {
  id: string;
  orderNumber: number; // ex: 1001, 1002...
  createdAt: string; // ISO String
  customerName?: string;
  customerPhone?: string;
  deliveryType: "delivery" | "pickup";
  address?: string;
  neighborhood?: string;
  deliveryFee: number;
  subtotal: number;
  discount?: number;
  couponCode?: string;
  total: number;
  paymentMethod: "pix" | "cartao" | "dinheiro" | string;
  changeFor?: string;
  items: OrderItem[];
  status: OrderStatus;
  notes?: string;
  rawMessage?: string; // Mensagem original completa do WhatsApp
  marketingOptIn?: boolean; // LGPD: cliente aceitou receber promoções no WhatsApp
  courier?: string; // motoboy da entrega (gravado no próprio pedido)
  postSaleSentAt?: string; // quando a pesquisa pós-venda foi aberta
};

const finiteOrZero = (v: unknown) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};

// Item vindo do banco com tipo errado (pedido antigo, robô, admin) não pode derrubar o painel:
// um "adicionais" em texto travava o quadro inteiro (achado do Gemini, revisão cruzada nº 2)
function toOrderItem(raw: unknown, index: number): OrderItem {
  const i = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const text = (v: unknown) =>
    typeof v === "string" ? v : typeof v === "number" || typeof v === "boolean" ? String(v) : "";
  return {
    id: text(i.id) || `item_${index}`,
    name: text(i.name) || "Item",
    category: text(i.category),
    size: typeof i.size === "string" ? i.size : undefined,
    qty: finiteOrZero(i.qty),
    price: finiteOrZero(i.price),
    adicionais: Array.isArray(i.adicionais)
      ? i.adicionais.map((a) => {
          const ad = a && typeof a === "object" ? (a as Record<string, unknown>) : {};
          return { name: text(ad.name), price: finiteOrZero(ad.price) };
        })
      : undefined,
    obs: typeof i.obs === "string" ? i.obs : undefined,
    slug: typeof i.slug === "string" ? i.slug : undefined,
  };
}

// Mapeia uma linha do banco Supabase (snake_case) para OrderRecord (camelCase)
export function mapSupabaseRowToOrder(row: Record<string, unknown>): OrderRecord {
  return {
    id: String(row.id),
    orderNumber: finiteOrZero(row.order_number) || 1000,
    createdAt:
      typeof row.created_at === "string" && row.created_at
        ? row.created_at
        : new Date().toISOString(),
    customerName:
      typeof row.customer_name === "string" && row.customer_name ? row.customer_name : undefined,
    customerPhone:
      typeof row.customer_phone === "string" && row.customer_phone ? row.customer_phone : undefined,
    deliveryType: row.delivery_type === "pickup" ? "pickup" : "delivery",
    address: typeof row.address === "string" && row.address ? row.address : undefined,
    neighborhood:
      typeof row.neighborhood === "string" && row.neighborhood ? row.neighborhood : undefined,
    deliveryFee: finiteOrZero(row.delivery_fee),
    subtotal: finiteOrZero(row.subtotal),
    discount: row.discount ? finiteOrZero(row.discount) : undefined,
    couponCode:
      typeof row.coupon_code === "string" && row.coupon_code ? row.coupon_code : undefined,
    total: finiteOrZero(row.total),
    paymentMethod:
      typeof row.payment_method === "string" && row.payment_method ? row.payment_method : "pix",
    changeFor: typeof row.change_for === "string" && row.change_for ? row.change_for : undefined,
    items: Array.isArray(row.items) ? row.items.map(toOrderItem) : [],
    status: (typeof row.status === "string" && row.status ? row.status : "recebido") as OrderStatus,
    notes: typeof row.notes === "string" && row.notes ? row.notes : undefined,
    rawMessage:
      typeof row.raw_message === "string" && row.raw_message ? row.raw_message : undefined,
    marketingOptIn: row.marketing_opt_in === true,
    courier: typeof row.courier === "string" && row.courier ? row.courier : undefined,
    postSaleSentAt:
      typeof row.post_sale_sent_at === "string" && row.post_sale_sent_at
        ? row.post_sale_sent_at
        : undefined,
  };
}

// Mapeia um OrderRecord para inserção/atualização no Supabase (snake_case)
export function mapOrderToSupabaseRow(order: OrderRecord) {
  return {
    id: order.id,
    order_number: order.orderNumber,
    created_at: order.createdAt,
    customer_name: order.customerName || null,
    customer_phone: order.customerPhone || null,
    delivery_type: order.deliveryType,
    address: order.address || null,
    neighborhood: order.neighborhood || null,
    delivery_fee: order.deliveryFee,
    subtotal: order.subtotal,
    discount: order.discount || 0,
    coupon_code: order.couponCode || null,
    total: order.total,
    payment_method: order.paymentMethod,
    change_for: order.changeFor || null,
    items: order.items,
    status: order.status,
    notes: order.notes || null,
    raw_message: order.rawMessage || null,
    marketing_opt_in: order.marketingOptIn ?? false,
  };
}

const LEGACY_STORAGE_KEY = "capricho_orders_data_v1";
const SYNC_EVENT = "capricho_orders_updated";
const RECENT_LIMIT = 500;

// Pedidos ficam só na memória desta aba; o banco é a única fonte. Versões antigas guardavam
// todos os pedidos (nome, telefone, endereço) no navegador para sempre: apaga essa cópia (LGPD).
let memoryOrders: OrderRecord[] = [];
// Excluídos nesta aba (ou avisados pelo tempo real): somem também do histórico já carregado
const deletedOrderIds = new Set<string>();
// Pedido fora dos 500 recentes alterado em outro aparelho: o tempo real avisa e o histórico já
// carregado (Estatísticas, Marketing, acerto) mostra a versão nova sem trocar o período
const remoteOrderUpdates = new Map<string, OrderRecord>();

export function rememberRemoteOrderUpdate(order: OrderRecord): void {
  remoteOrderUpdates.set(order.id, order);
}

export function purgeLegacyOrderCopy(): void {
  try {
    localStorage.removeItem(LEGACY_STORAGE_KEY);
  } catch {
    // navegador sem localStorage
  }
}
if (typeof window !== "undefined") purgeLegacyOrderCopy();

export function getStoredOrders(): OrderRecord[] {
  return memoryOrders;
}

// Troca a lista em memória e avisa as telas abertas
export function saveOrders(orders: OrderRecord[]): void {
  memoryOrders = orders;
  if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent(SYNC_EVENT));
}

// Busca os pedidos mais recentes no banco e substitui a lista (o banco manda)
export async function syncOrdersFromSupabase(): Promise<OrderRecord[] | null> {
  try {
    const { data, error } = await supabase
      .from("orders")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(RECENT_LIMIT);
    if (error || !Array.isArray(data)) return null;
    const remoteOrders = data.map((row) => mapSupabaseRowToOrder(row as Record<string, unknown>));
    const known = new Set(memoryOrders.map((o) => o.id));
    const missed =
      memoryOrders.length > 0
        ? remoteOrders.filter((o) => !known.has(o.id) && o.status === "recebido")
        : [];
    saveOrders(remoteOrders);
    if (missed.length > 0) {
      toast.success(
        `🍕 Chegou pedido enquanto a conexão caiu: #${missed.map((o) => o.orderNumber).join(", #")}`,
        {
          duration: 15000,
        },
      );
    }
    return remoteOrders;
  } catch {
    return null;
  }
}

/** Todos os pedidos desde `since` (null = histórico inteiro), em páginas de 1000. */
export async function fetchOrdersSince(since: Date | null): Promise<OrderRecord[]> {
  const pageSize = 1000;
  const all: OrderRecord[] = [];
  for (let from = 0; ; from += pageSize) {
    let query = supabase
      .from("orders")
      .select("*")
      .order("created_at", { ascending: false })
      .order("id")
      .range(from, from + pageSize - 1);
    if (since) query = query.gte("created_at", since.toISOString());
    const { data, error } = await query;
    if (error) throw new Error(error.message);
    all.push(...(data ?? []).map((row) => mapSupabaseRowToOrder(row as Record<string, unknown>)));
    if (!data || data.length < pageSize) return all;
  }
}

/**
 * Pedidos de um período para relatórios (estatísticas, marketing, acerto de motoboy).
 * A tela de pedidos só carrega os 500 mais recentes; aqui o resto vem do banco, e os recentes
 * continuam ao vivo.
 */
export function useOrdersHistory(since: Date | null): { orders: OrderRecord[]; loading: boolean } {
  const { orders: live } = useOrdersStore();
  const [history, setHistory] = useState<OrderRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const sinceMs = since ? since.getTime() : null;

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchOrdersSince(sinceMs === null ? null : new Date(sinceMs))
      .then((rows) => {
        if (active) setHistory(rows);
      })
      .catch((e: unknown) => {
        if (active) toast.error(`Não foi possível carregar o histórico: ${(e as Error).message}`);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [sinceMs]);

  const orders = useMemo(
    () => mergeLiveWithHistory(live, history, sinceMs),
    [live, history, sinceMs],
  );

  return { orders, loading };
}

/**
 * Tudo que é mais novo que o pedido mais antigo da lista ao vivo já está nela (com exclusões e
 * mudanças de status em tempo real); do histórico entra só o que é mais velho que isso.
 */
export function mergeLiveWithHistory(
  live: OrderRecord[],
  history: OrderRecord[],
  sinceMs: number | null,
): OrderRecord[] {
  const oldestLive = live.length > 0 ? Date.parse(live[live.length - 1].createdAt) : null;
  const liveIds = new Set(live.map((o) => o.id));
  const inPeriod = (o: OrderRecord) => sinceMs === null || Date.parse(o.createdAt) >= sinceMs;
  // "<=": pedidos com o mesmo horário do mais antigo da lista ao vivo não se perdem na emenda
  const older = history
    .filter(
      (o) =>
        !liveIds.has(o.id) &&
        !deletedOrderIds.has(o.id) &&
        (oldestLive === null || Date.parse(o.createdAt) <= oldestLive),
    )
    .map((o) => remoteOrderUpdates.get(o.id) ?? o);
  return [...live.filter(inPeriod), ...older.filter(inPeriod)];
}

function notifyWebhookNewOrder(order: OrderRecord): void {
  try {
    const wh = getWebhookConfig();
    if (wh.enabled && wh.webhookUrl && order.customerPhone) {
      const msgText = formatStatusWhatsAppText(order, order.status);
      triggerWhatsAppWebhook(order, order.status, msgText).catch(() => {});
    }
  } catch {
    // ignore
  }
}

// Mostra o erro e volta a tela para o que está no banco
function reportWriteFailure(action: string, e: unknown): void {
  toast.error(`${action}: ${e instanceof Error ? e.message : "erro desconhecido"}`, {
    duration: 10000,
  });
  void syncOrdersFromSupabase();
}

/**
 * Pedido lançado no painel (manual ou colado do WhatsApp). O banco dá o número; só retorna
 * depois de gravado — em erro, lança a exceção para a tela mostrar.
 */
export async function createOrder(
  data: Omit<OrderRecord, "id" | "orderNumber" | "createdAt">,
): Promise<OrderRecord> {
  const row: Partial<ReturnType<typeof mapOrderToSupabaseRow>> = mapOrderToSupabaseRow({
    ...data,
    id: generateSecureOrderId(),
    orderNumber: 0,
    createdAt: "",
  });
  delete row.order_number; // número e horário vêm do banco
  delete row.created_at;

  const { data: saved, error } = await supabase.from("orders").insert(row).select("*").single();
  if (error || !saved) throw new Error(error?.message || "O banco não confirmou o pedido.");

  const newOrder = mapSupabaseRowToOrder(saved as Record<string, unknown>);
  if (!getStoredOrders().some((o) => o.id === newOrder.id)) {
    saveOrders([newOrder, ...getStoredOrders()]);
  }
  notifyWebhookNewOrder(newOrder);
  return newOrder;
}

// Pedido do site: o banco (place_order) valida preços/cupom/taxa e gera id e número.
// Lança erro com a mensagem do banco para mostrar ao cliente.
export async function placePublicOrder(
  data: Omit<OrderRecord, "id" | "orderNumber" | "createdAt" | "status">,
): Promise<OrderRecord> {
  const row = mapOrderToSupabaseRow({
    ...data,
    id: "",
    orderNumber: 0,
    createdAt: "",
    status: "recebido",
  });
  const { data: placed, error } = await supabase.rpc("place_order", {
    p_order: { ...row, discount: data.discount ?? 0 },
  });
  const first = Array.isArray(placed) ? placed[0] : null;
  // O banco devolve {erro} sem exceção quando precisa gravar a tentativa (ex.: cupom inexistente)
  if (error || !first || first.erro || !first.id) {
    throw new Error(
      error?.message || first?.erro || "Não foi possível registrar o pedido. Tente de novo.",
    );
  }
  const order: OrderRecord = {
    ...data,
    id: String(first.id),
    orderNumber: Number(first.order_number),
    createdAt: new Date().toISOString(),
    status: "recebido",
  };
  saveOrders([order, ...getStoredOrders()]);
  return order;
}

// Grava um patch no pedido: a tela muda na hora; se o banco recusar, mostra o erro e volta.
async function patchOrder(
  orderId: string,
  patch: Record<string, unknown>,
  local: Partial<OrderRecord>,
  action: string,
): Promise<boolean> {
  saveOrders(getStoredOrders().map((o) => (o.id === orderId ? { ...o, ...local } : o)));
  try {
    await ensureWritten(supabase.from("orders").update(patch).eq("id", orderId).select("id"));
    return true;
  } catch (e) {
    reportWriteFailure(action, e);
    return false;
  }
}

export function updateOrderStatus(orderId: string, status: OrderStatus): Promise<boolean> {
  return patchOrder(orderId, { status }, { status }, "Status não foi salvo");
}

export function setOrderCourier(orderId: string, courier: string): Promise<boolean> {
  const value = courier.trim().slice(0, 80) || null;
  return patchOrder(
    orderId,
    { courier: value },
    { courier: value ?? undefined },
    "Motoboy não foi salvo",
  );
}

export function markOrderPostSaleSent(orderId: string): Promise<boolean> {
  const now = new Date().toISOString();
  return patchOrder(
    orderId,
    { post_sale_sent_at: now },
    { postSaleSentAt: now },
    "Pós-venda não foi marcada",
  );
}

/**
 * Salva a edição de um pedido mandando só os campos que mudaram desde que a edição abriu
 * (assim não desfaz o status ou o motoboy que outro aparelho mudou nesse meio-tempo).
 * Usa update, nunca upsert: pedido excluído em outro aparelho não "ressuscita".
 */
export function updateOrder(updated: OrderRecord, original?: OrderRecord): Promise<boolean> {
  const next = mapOrderToSupabaseRow(updated) as Record<string, unknown>;
  const prev = original ? (mapOrderToSupabaseRow(original) as Record<string, unknown>) : null;
  const patch = Object.fromEntries(
    Object.entries(next).filter(
      ([key, value]) =>
        !["id", "order_number", "created_at"].includes(key) &&
        (!prev || JSON.stringify(value) !== JSON.stringify(prev[key])),
    ),
  );
  if (Object.keys(patch).length === 0) return Promise.resolve(true);
  return patchOrder(updated.id, patch, updated, "Pedido não foi salvo");
}

export async function deleteOrder(orderId: string): Promise<boolean> {
  deletedOrderIds.add(orderId);
  saveOrders(getStoredOrders().filter((o) => o.id !== orderId));
  try {
    await ensureWritten(supabase.from("orders").delete().eq("id", orderId).select("id"));
    return true;
  } catch (e) {
    deletedOrderIds.delete(orderId);
    reportWriteFailure("Pedido não foi excluído", e);
    return false;
  }
}

// Exporta pedidos para CSV
export function exportOrdersToCSV(orders: OrderRecord[]): void {
  if (orders.length === 0) {
    toast.warning("Nenhum pedido para exportar.");
    return;
  }

  const headers = [
    "Numero",
    "Data_Hora",
    "Cliente",
    "Telefone",
    "Tipo_Entrega",
    "Bairro",
    "Endereco",
    "Itens",
    "Subtotal",
    "Taxa_Entrega",
    "Total",
    "Forma_Pagamento",
    "Status",
  ];

  const rows = orders.map((o) => {
    const itemsSummary = o.items
      .map((i) => `${i.qty}x ${i.name} (${i.category}${i.size ? " - " + i.size : ""})`)
      .join(" | ");
    const dateFormatted = new Date(o.createdAt).toLocaleString("pt-BR");

    return [
      sanitizeCsvCell(`#${o.orderNumber}`),
      sanitizeCsvCell(dateFormatted),
      sanitizeCsvCell(o.customerName || "Cliente"),
      sanitizeCsvCell(o.customerPhone || ""),
      sanitizeCsvCell(o.deliveryType === "delivery" ? "Delivery" : "Retirada"),
      sanitizeCsvCell(o.neighborhood || ""),
      sanitizeCsvCell(o.address || ""),
      sanitizeCsvCell(itemsSummary),
      o.subtotal.toFixed(2),
      o.deliveryFee.toFixed(2),
      o.total.toFixed(2),
      sanitizeCsvCell(o.paymentMethod.toUpperCase()),
      sanitizeCsvCell(o.status.toUpperCase()),
    ].join(";");
  });

  const csvContent = "\uFEFF" + [headers.join(";"), ...rows].join("\n");
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.setAttribute("href", url);
  link.setAttribute("download", `pedidos_capricho_${new Date().toISOString().slice(0, 10)}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// Toca som de alerta sonoro para novos pedidos (usando Web Audio API nativo)
export function playOrderAlertSound(): void {
  if (typeof window === "undefined") return;
  try {
    const AudioContextClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) return;
    const ctx = new AudioContextClass();
    const now = ctx.currentTime;

    const osc1 = ctx.createOscillator();
    const gain1 = ctx.createGain();
    osc1.type = "sine";
    osc1.frequency.setValueAtTime(659.25, now);
    gain1.gain.setValueAtTime(0.25, now);
    gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
    osc1.connect(gain1);
    gain1.connect(ctx.destination);
    osc1.start(now);
    osc1.stop(now + 0.4);

    const osc2 = ctx.createOscillator();
    const gain2 = ctx.createGain();
    osc2.type = "sine";
    osc2.frequency.setValueAtTime(830.61, now + 0.12);
    gain2.gain.setValueAtTime(0.3, now + 0.12);
    gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
    osc2.connect(gain2);
    gain2.connect(ctx.destination);
    osc2.start(now + 0.12);
    osc2.stop(now + 0.55);

    const osc3 = ctx.createOscillator();
    const gain3 = ctx.createGain();
    osc3.type = "sine";
    osc3.frequency.setValueAtTime(987.77, now + 0.24);
    gain3.gain.setValueAtTime(0.35, now + 0.24);
    gain3.gain.exponentialRampToValueAtTime(0.001, now + 1.0);
    osc3.connect(gain3);
    gain3.connect(ctx.destination);
    osc3.start(now + 0.24);
    osc3.stop(now + 1.0);

    setTimeout(() => {
      if (ctx.state !== "closed") {
        ctx.close().catch(() => {});
      }
    }, 1200);
  } catch (e) {
    console.warn("Não foi possível reproduzir som de alerta:", e);
  }
}

// Canal Realtime Singleton (evita erro de múltiplas assinaturas quando AdminSidebar e páginas Admin usam useOrdersStore ao mesmo tempo)
let singletonRealtimeStarted = false;
let singletonRealtimeConnected = false;

function ensureOrdersRealtimeSubscription(): void {
  if (typeof window === "undefined" || singletonRealtimeStarted) return;
  singletonRealtimeStarted = true;

  try {
    const channelName = `capricho-orders-rt-${Date.now()}`;
    supabase
      .channel(channelName)
      .on("postgres_changes", { event: "*", schema: "public", table: "orders" }, (payload) => {
        const current = getStoredOrders();

        if (payload.eventType === "INSERT" && payload.new) {
          const incoming = mapSupabaseRowToOrder(payload.new as Record<string, unknown>);
          const alreadyExists = current.some((o) => o.id === incoming.id);
          if (!alreadyExists) {
            const updated = [incoming, ...current];
            saveOrders(updated);
            playOrderAlertSound();
            toast.success(`🍕 Novo Pedido #${incoming.orderNumber} recebido!`, {
              description: `${incoming.customerName || "Cliente"} — R$ ${incoming.total.toFixed(2).replace(".", ",")}`,
              duration: 8000,
            });
            sendNativePushNotification(
              `🍕 Novo Pedido #${incoming.orderNumber} — Capricho`,
              `${incoming.customerName || "Cliente"} • ${incoming.items.map((i) => `${i.qty}x ${i.name}`).join(", ")} (R$ ${incoming.total.toFixed(2).replace(".", ",")})`,
              { tag: `new-order-${incoming.orderNumber}`, url: "/admin/pedidos" },
            );
          }
        } else if (payload.eventType === "UPDATE" && payload.new) {
          const incoming = mapSupabaseRowToOrder(payload.new as Record<string, unknown>);
          const prev = current.find((o) => o.id === incoming.id);
          if (!prev) rememberRemoteOrderUpdate(incoming);
          const updated = current.map((o) => (o.id === incoming.id ? incoming : o));
          saveOrders(updated);

          if (prev && prev.status !== incoming.status) {
            const statusTitles: Record<OrderStatus, string> = {
              recebido: `🍕 Pedido #${incoming.orderNumber} Recebido!`,
              preparando: `🔥 Pedido #${incoming.orderNumber} entrou no forno!`,
              pronto: `🍕 Pedido #${incoming.orderNumber} está pronto!`,
              em_entrega: `🛵 Pedido #${incoming.orderNumber} saiu para entrega!`,
              entregue: `✅ Pedido #${incoming.orderNumber} concluído!`,
              cancelado: `❌ Pedido #${incoming.orderNumber} cancelado`,
            };
            sendNativePushNotification(
              statusTitles[incoming.status] || `Atualização do Pedido #${incoming.orderNumber}`,
              `Cliente: ${incoming.customerName || "Cliente"}`,
              { tag: `status-${incoming.orderNumber}-${incoming.status}` },
            );
          }
        } else if (payload.eventType === "DELETE" && payload.old) {
          const deletedId = String((payload.old as Record<string, unknown>).id);
          deletedOrderIds.add(deletedId);
          const updated = current.filter((o) => o.id !== deletedId);
          saveOrders(updated);
        }
      })
      .subscribe((status) => {
        singletonRealtimeConnected = status === "SUBSCRIBED";
        window.dispatchEvent(new CustomEvent(SYNC_EVENT));
        // A conexão volta sozinha depois de queda de Wi-Fi ou tela apagada, mas o que chegou no
        // intervalo não é reenviado: busca a lista de novo a cada (re)conexão.
        if (status === "SUBSCRIBED") void syncOrdersFromSupabase();
      });
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") void syncOrdersFromSupabase();
    });
  } catch (e) {
    console.warn("Aviso ao iniciar canal Realtime:", e);
  }
}

// Hook do React para os pedidos do painel (memória da aba + tempo real do Supabase)
export function useOrdersStore() {
  const [orders, setOrders] = useState<OrderRecord[]>(getStoredOrders);
  const [loading, setLoading] = useState(true);
  const [realtimeConnected, setRealtimeConnected] = useState(singletonRealtimeConnected);

  const refresh = useCallback(() => {
    setOrders(getStoredOrders());
    setRealtimeConnected(singletonRealtimeConnected);
    setLoading(false);
  }, []);

  useEffect(() => {
    refresh();
    ensureOrdersRealtimeSubscription();
    void syncOrdersFromSupabase();

    window.addEventListener(SYNC_EVENT, refresh);
    return () => window.removeEventListener(SYNC_EVENT, refresh);
  }, [refresh]);

  return {
    orders,
    loading,
    realtimeConnected,
    refresh,
    syncOrdersFromSupabase,
    createOrder,
    updateOrder,
    updateOrderStatus,
    setOrderCourier,
    markOrderPostSaleSent,
    deleteOrder,
    exportOrdersToCSV,
    playOrderAlertSound,
    buildWhatsAppStatusMessage,
    parseWhatsAppOrderText,
  };
}

const TRACKING_POLL_MS = 30_000;

// Hook da página pública de rastreio (/pedido/ord_…). O visitante não lê a tabela de pedidos:
// consulta get_order_tracking de novo a cada 30 s até o pedido ser entregue ou cancelado.
export function useOrderTracking(orderIdentifier: string) {
  const [order, setOrder] = useState<OrderRecord | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const cleanId = orderIdentifier.replace(/^#/, "").trim();

    const localMatch = getStoredOrders().find((o) => o.id === cleanId);
    if (localMatch) {
      setOrder(localMatch);
      setLoading(false);
    }

    const fetchRemote = async () => {
      let done = false;
      try {
        const { data, error } = await supabase.rpc("get_order_tracking", {
          p_identifier: cleanId,
        });
        if (!error && Array.isArray(data)) {
          const found = data[0] ? mapSupabaseRowToOrder(data[0] as Record<string, unknown>) : null;
          done = !found || found.status === "entregue" || found.status === "cancelado";
          if (found && mounted) setOrder(found);
        }
      } catch {
        // offline: tenta de novo na próxima volta
      } finally {
        if (mounted) setLoading(false);
      }
      if (mounted && !done) {
        timer = setTimeout(fetchRemote, TRACKING_POLL_MS);
      }
    };

    void fetchRemote();

    return () => {
      mounted = false;
      if (timer) clearTimeout(timer);
    };
  }, [orderIdentifier]);

  return { order, loading };
}
