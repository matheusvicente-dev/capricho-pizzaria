import { useState, useEffect, useCallback } from "react";
import { toast } from "sonner";
import type { CartItem } from "@/lib/commerce/cart";
import { ensureWritten, supabase } from "@/lib/core/supabase";

export type ProductId = string | number;

export interface ProductDayPromo {
  productId: ProductId;
  days: number[]; // 0 = Dom, 1 = Seg, 2 = Ter, 3 = Qua, 4 = Qui, 5 = Sex, 6 = Sáb
  discountPercent: number; // ex: 10, 15, 20
  label?: string;
}

export interface LastCustomerOrder {
  orderId?: string;
  orderNumber?: number;
  customerName?: string;
  createdAt: string;
  items: CartItem[];
}

export interface CourierRateConfig {
  dailyRate?: number; // ex: 40 ou 50
  perTripRate?: number; // ex: 5 (quando fixo)
  rateMode?: "fixed" | "fee"; // "fixed" = valor fixo por corrida | "fee" = taxa de entrega do pedido
  phone?: string;
}

export interface MarketingSettings {
  googleReviewUrl: string;
  postSaleTemplate: string;
  recoveryCoupon: string;
  recoveryDiscount: number;
}

export interface StoreOpsState {
  deliveryTimeEstimate: string;
  pickupTimeEstimate: string;
  pausedProductIds: ProductId[];
  dayPromos: Record<string, ProductDayPromo>;
  couriers: string[];
  courierRates: Record<string, CourierRateConfig>; // courierName -> CourierRateConfig
  marketingSettings: MarketingSettings;
}

const OPS_STORAGE_KEY = "capricho_store_ops_v1";
const LAST_ORDER_STORAGE_KEY = "capricho_last_customer_order_v1";
export const STORE_OPS_EVENT = "capricho_store_ops_changed";

export const DEFAULT_MARKETING_SETTINGS: MarketingSettings = {
  googleReviewUrl: "https://maps.google.com/?cid=capricho-pizzaria",
  postSaleTemplate:
    "Olá, *{nome}*! 🍕✨ Aqui é da *Capricho Pizzaria*.\n\nSua pizza do pedido *#{pedido}* chegou quentinha e no capricho? Adoraríamos ouvir o que você achou!\n\n⭐ *Poderia deixar sua avaliação rápida de 5 estrelas no Google? (leva menos de 1 minuto):*\n{link_google}\n\nMuito obrigado pelo carinho e preferência! Tenha uma excelente noite! ❤️",
  recoveryCoupon: "VOLTA10",
  recoveryDiscount: 10,
};

export const DEFAULT_STORE_OPS: StoreOpsState = {
  deliveryTimeEstimate: "35–50 min",
  pickupTimeEstimate: "20 min",
  pausedProductIds: [],
  dayPromos: {},
  couriers: [],
  courierRates: {},
  marketingSettings: DEFAULT_MARKETING_SETTINGS,
};

export const WEEKDAY_NAMES = [
  { day: 0, short: "Dom", full: "Domingo" },
  { day: 1, short: "Seg", full: "Segunda-feira" },
  { day: 2, short: "Ter", full: "Terça-feira" },
  { day: 3, short: "Qua", full: "Quarta-feira" },
  { day: 4, short: "Qui", full: "Quinta-feira" },
  { day: 5, short: "Sex", full: "Sexta-feira" },
  { day: 6, short: "Sáb", full: "Sábado" },
];

export function isDefaultGoogleReviewUrl(url?: string | null): boolean {
  const trimmed = (url ?? "").trim();
  if (!trimmed) return true;
  return trimmed.toLowerCase().includes("cid=capricho-pizzaria");
}

function normalizeStoreOps(raw: Partial<StoreOpsState> | null | undefined): StoreOpsState {
  if (!raw || typeof raw !== "object") return DEFAULT_STORE_OPS;
  return {
    ...DEFAULT_STORE_OPS,
    ...raw,
    deliveryTimeEstimate:
      typeof raw.deliveryTimeEstimate === "string" && raw.deliveryTimeEstimate.trim()
        ? raw.deliveryTimeEstimate
        : DEFAULT_STORE_OPS.deliveryTimeEstimate,
    pickupTimeEstimate:
      typeof raw.pickupTimeEstimate === "string" && raw.pickupTimeEstimate.trim()
        ? raw.pickupTimeEstimate
        : DEFAULT_STORE_OPS.pickupTimeEstimate,
    pausedProductIds: Array.isArray(raw.pausedProductIds) ? raw.pausedProductIds : [],
    dayPromos: raw.dayPromos && typeof raw.dayPromos === "object" ? raw.dayPromos : {},
    couriers: Array.isArray(raw.couriers) ? raw.couriers : [],
    courierRates: raw.courierRates && typeof raw.courierRates === "object" ? raw.courierRates : {},
    marketingSettings:
      raw.marketingSettings && typeof raw.marketingSettings === "object"
        ? { ...DEFAULT_MARKETING_SETTINGS, ...raw.marketingSettings }
        : DEFAULT_MARKETING_SETTINGS,
  };
}

function writeLocalStoreOps(updated: StoreOpsState): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(OPS_STORAGE_KEY, JSON.stringify(updated));
    window.dispatchEvent(new CustomEvent(STORE_OPS_EVENT, { detail: updated }));
  } catch (e) {
    console.warn("Erro ao salvar configurações operacionais:", e);
  }
}

interface StoreOpsPublicRow {
  delivery_time_estimate?: string | null;
  pickup_time_estimate?: string | null;
  paused_product_ids?: ProductId[] | null;
  day_promos?: Record<string, ProductDayPromo> | null;
}

interface StoreOpsAdminRow {
  couriers?: string[] | null;
  courier_rates?: Record<string, CourierRateConfig> | null;
  marketing_settings?: Partial<MarketingSettings> | null;
}

function extractPublicPatch(row: StoreOpsPublicRow): Partial<StoreOpsState> {
  const patch: Partial<StoreOpsState> = {};
  if (typeof row.delivery_time_estimate === "string" && row.delivery_time_estimate.trim()) {
    patch.deliveryTimeEstimate = row.delivery_time_estimate;
  }
  if (typeof row.pickup_time_estimate === "string" && row.pickup_time_estimate.trim()) {
    patch.pickupTimeEstimate = row.pickup_time_estimate;
  }
  if (Array.isArray(row.paused_product_ids)) {
    patch.pausedProductIds = row.paused_product_ids;
  }
  if (row.day_promos && typeof row.day_promos === "object") {
    patch.dayPromos = row.day_promos;
  }
  return patch;
}

function extractAdminPatch(row: StoreOpsAdminRow): Partial<StoreOpsState> {
  const patch: Partial<StoreOpsState> = {};
  if (Array.isArray(row.couriers)) {
    patch.couriers = row.couriers;
  }
  if (row.courier_rates && typeof row.courier_rates === "object") {
    patch.courierRates = row.courier_rates;
  }
  if (row.marketing_settings && typeof row.marketing_settings === "object") {
    patch.marketingSettings = { ...DEFAULT_MARKETING_SETTINGS, ...row.marketing_settings };
  }
  return patch;
}

// Coluna de cada campo; cada gravação manda só as colunas que mudaram (dois aparelhos abertos
// não desfazem a mudança um do outro).
const PUBLIC_COLUMNS: Partial<Record<keyof StoreOpsState, string>> = {
  deliveryTimeEstimate: "delivery_time_estimate",
  pickupTimeEstimate: "pickup_time_estimate",
  pausedProductIds: "paused_product_ids",
  dayPromos: "day_promos",
};
const ADMIN_COLUMNS: Partial<Record<keyof StoreOpsState, string>> = {
  couriers: "couriers",
  courierRates: "courier_rates",
  marketingSettings: "marketing_settings",
};

function pickColumns(
  changed: Partial<StoreOpsState>,
  columns: Partial<Record<keyof StoreOpsState, string>>,
): Record<string, unknown> | null {
  const row: Record<string, unknown> = {};
  for (const [key, column] of Object.entries(columns)) {
    if (column && key in changed) row[column] = changed[key as keyof StoreOpsState];
  }
  return Object.keys(row).length > 0 ? row : null;
}

async function persistStoreOpsToSupabase(changed: Partial<StoreOpsState>): Promise<void> {
  const updated_at = new Date().toISOString();
  const publicRow = pickColumns(changed, PUBLIC_COLUMNS);
  const adminRow = pickColumns(changed, ADMIN_COLUMNS);
  if (publicRow) {
    await ensureWritten(
      supabase
        .from("store_ops_public")
        .upsert({ id: 1, ...publicRow, updated_at }, { onConflict: "id" })
        .select("id"),
    );
  }
  if (adminRow) {
    await ensureWritten(
      supabase
        .from("store_ops_admin")
        .upsert({ id: 1, ...adminRow, updated_at }, { onConflict: "id" })
        .select("id"),
    );
  }
}

export async function syncStoreOpsFromSupabase(): Promise<StoreOpsState | null> {
  try {
    let merged = getStoreOps();
    let hasRemoteUpdate = false;

    const { data: publicRow, error: publicError } = await supabase
      .from("store_ops_public")
      .select("delivery_time_estimate, pickup_time_estimate, paused_product_ids, day_promos")
      .eq("id", 1)
      .maybeSingle();

    if (!publicError && publicRow) {
      merged = normalizeStoreOps({
        ...merged,
        ...extractPublicPatch(publicRow as StoreOpsPublicRow),
      });
      hasRemoteUpdate = true;
    }

    const { data: sessionData } = await supabase.auth.getSession();
    if (sessionData?.session) {
      const { data: adminRow, error: adminError } = await supabase
        .from("store_ops_admin")
        .select("couriers, courier_rates, marketing_settings")
        .eq("id", 1)
        .maybeSingle();

      if (!adminError && adminRow) {
        merged = normalizeStoreOps({
          ...merged,
          ...extractAdminPatch(adminRow as StoreOpsAdminRow),
        });
        hasRemoteUpdate = true;
      }
    }

    if (hasRemoteUpdate) {
      writeLocalStoreOps(merged);
      return merged;
    }
    return null;
  } catch {
    return null;
  }
}

let singletonStoreOpsRealtimeStarted = false;

function ensureStoreOpsRealtimeSubscription(): void {
  if (typeof window === "undefined" || singletonStoreOpsRealtimeStarted) return;
  singletonStoreOpsRealtimeStarted = true;

  try {
    supabase
      .channel("capricho-store-ops-rt")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "store_ops_public" },
        (payload) => {
          if (!payload.new || typeof payload.new !== "object") return;
          const merged = normalizeStoreOps({
            ...getStoreOps(),
            ...extractPublicPatch(payload.new as StoreOpsPublicRow),
          });
          writeLocalStoreOps(merged);
        },
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "store_ops_admin" },
        (payload) => {
          if (!payload.new || typeof payload.new !== "object") return;
          const merged = normalizeStoreOps({
            ...getStoreOps(),
            ...extractAdminPatch(payload.new as StoreOpsAdminRow),
          });
          writeLocalStoreOps(merged);
        },
      )
      // ao (re)conectar, busca de novo: o que mudou durante a queda não é reenviado
      .subscribe((status) => {
        if (status === "SUBSCRIBED") void syncStoreOpsFromSupabase();
      });
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") void syncStoreOpsFromSupabase();
    });
  } catch (e) {
    console.warn("Aviso ao iniciar canal Realtime de operação da loja:", e);
  }
}

export function getStoreOps(): StoreOpsState {
  if (typeof window === "undefined") return DEFAULT_STORE_OPS;
  try {
    const raw = localStorage.getItem(OPS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<StoreOpsState>;
      return normalizeStoreOps(parsed);
    }
  } catch (e) {
    console.warn("Erro ao ler configurações operacionais:", e);
  }
  return DEFAULT_STORE_OPS;
}

// A tela muda na hora; se o banco recusar (sessão expirada, sem permissão), mostra o erro e
// volta para o que está no banco.
export function saveStoreOps(next: Partial<StoreOpsState>): StoreOpsState {
  const current = getStoreOps();
  const updated = normalizeStoreOps({ ...current, ...next });
  writeLocalStoreOps(updated);
  persistStoreOpsToSupabase(next).catch((e: unknown) => {
    toast.error(`Não foi salvo: ${e instanceof Error ? e.message : "erro desconhecido"}`, {
      duration: 10000,
    });
    void syncStoreOpsFromSupabase();
  });
  return updated;
}

export function isProductPaused(
  productId: ProductId | undefined | null,
  pausedIds: ProductId[],
): boolean {
  if (productId === undefined || productId === null) return false;
  const target = String(productId);
  return pausedIds.some((id) => String(id) === target);
}

export function toggleProductPaused(productId: ProductId): StoreOpsState {
  const current = getStoreOps();
  const target = String(productId);
  const exists = current.pausedProductIds.some((id) => String(id) === target);
  const pausedProductIds = exists
    ? current.pausedProductIds.filter((id) => String(id) !== target)
    : [...current.pausedProductIds, productId];
  return saveStoreOps({ pausedProductIds });
}

export function setProductDayPromo(
  productId: ProductId,
  days: number[],
  discountPercent: number,
  label?: string,
): StoreOpsState {
  const current = getStoreOps();
  const nextPromos = { ...current.dayPromos };
  const key = String(productId);
  if (days.length === 0 || discountPercent <= 0) {
    delete nextPromos[key];
  } else {
    nextPromos[key] = { productId, days, discountPercent, label };
  }
  return saveStoreOps({ dayPromos: nextPromos });
}

export function getActivePromoForProductToday(
  productId: ProductId | undefined | null,
  dayPromos: Record<string, ProductDayPromo>,
  todayDayOfWeek: number = new Date().getDay(),
): ProductDayPromo | null {
  if (productId === undefined || productId === null) return null;
  const promo = dayPromos[String(productId)];
  if (!promo || !Array.isArray(promo.days) || promo.discountPercent <= 0) return null;
  if (promo.days.includes(todayDayOfWeek)) {
    return promo;
  }
  return null;
}

export function applyPromoDiscount(
  price: number | null | undefined,
  discountPercent: number,
): number | null {
  if (price === null || price === undefined) return null;
  const discounted = price * (1 - discountPercent / 100);
  return Math.round(discounted * 100) / 100;
}

export function addCourier(name: string): StoreOpsState {
  const trimmed = name.trim();
  if (!trimmed) return getStoreOps();
  const current = getStoreOps();
  if (current.couriers.includes(trimmed)) return current;
  return saveStoreOps({ couriers: [...current.couriers, trimmed] });
}

export function removeCourier(name: string): StoreOpsState {
  const current = getStoreOps();
  return saveStoreOps({ couriers: current.couriers.filter((c) => c !== name) });
}

export function setCourierRate(
  courierName: string,
  config: Partial<CourierRateConfig>,
): StoreOpsState {
  const current = getStoreOps();
  const existing = current.courierRates[courierName] || {};
  const nextRates = {
    ...current.courierRates,
    [courierName]: { ...existing, ...config },
  };
  return saveStoreOps({ courierRates: nextRates });
}

export function updateMarketingSettings(settings: Partial<MarketingSettings>): StoreOpsState {
  const current = getStoreOps();
  const nextSettings = {
    ...current.marketingSettings,
    ...settings,
  };
  return saveStoreOps({ marketingSettings: nextSettings });
}

// --- Último Pedido do Cliente (Para botão "Repetir Último Pedido" e acompanhamento) ---
export function getLastCustomerOrder(): LastCustomerOrder | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(LAST_ORDER_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.items) && parsed.items.length > 0) {
        return parsed;
      }
    }
  } catch (e) {
    console.warn("Erro ao ler último pedido do cliente:", e);
  }
  return null;
}

export function saveLastCustomerOrder(order: LastCustomerOrder): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(LAST_ORDER_STORAGE_KEY, JSON.stringify(order));
    window.dispatchEvent(new CustomEvent(STORE_OPS_EVENT));
  } catch (e) {
    console.warn("Erro ao salvar último pedido do cliente:", e);
  }
}

export function useStoreOps() {
  const [ops, setOps] = useState<StoreOpsState>(getStoreOps);
  const [lastOrder, setLastOrder] = useState<LastCustomerOrder | null>(getLastCustomerOrder);

  useEffect(() => {
    setOps(getStoreOps());
    setLastOrder(getLastCustomerOrder());
    ensureStoreOpsRealtimeSubscription();
    void syncStoreOpsFromSupabase();

    const handleUpdate = () => {
      setOps(getStoreOps());
      setLastOrder(getLastCustomerOrder());
    };

    window.addEventListener(STORE_OPS_EVENT, handleUpdate);
    window.addEventListener("storage", handleUpdate);
    return () => {
      window.removeEventListener(STORE_OPS_EVENT, handleUpdate);
      window.removeEventListener("storage", handleUpdate);
    };
  }, []);

  const updateEstimates = useCallback(
    (deliveryTimeEstimate: string, pickupTimeEstimate: string) => {
      setOps(saveStoreOps({ deliveryTimeEstimate, pickupTimeEstimate }));
    },
    [],
  );

  return {
    ops,
    lastOrder,
    updateEstimates,
    updateTimeEstimates: updateEstimates,
    toggleProductPaused: (id: ProductId) => setOps(toggleProductPaused(id)),
    setProductDayPromo: (id: ProductId, days: number[], discount: number, label?: string) =>
      setOps(setProductDayPromo(id, days, discount, label)),
    addCourier: (name: string) => setOps(addCourier(name)),
    removeCourier: (name: string) => setOps(removeCourier(name)),
    setCourierRate: (courierName: string, config: Partial<CourierRateConfig>) =>
      setOps(setCourierRate(courierName, config)),
    updateMarketingSettings: (settings: Partial<MarketingSettings>) =>
      setOps(updateMarketingSettings(settings)),
  };
}
