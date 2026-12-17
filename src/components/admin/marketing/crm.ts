import type { OrderRecord } from "@/lib/orders";
import type { MarketingSettings } from "@/lib/store/store-ops";
import { sanitizeCsvCell } from "@/lib/core/security";
import { normalizeBrPhone } from "@/lib/core/format";

export type SegmentFilter = "all" | "vip" | "active" | "at_risk" | "inactive";
export type SortByOption = "orders" | "spent" | "recent" | "inactive_days";
export type CampaignType = "recovery" | "vip" | "satisfaction" | "custom";

export interface CustomerProfile {
  key: string;
  name: string;
  phone: string;
  ordersCount: number;
  totalSpent: number;
  averageTicket: number;
  firstOrderDate: string;
  lastOrderDate: string;
  daysSinceLastOrder: number;
  favoriteFlavors: string[];
  neighborhood: string;
  segment: "vip" | "active" | "at_risk" | "inactive";
  marketingOptIn: boolean; // LGPD: vale a escolha do pedido mais recente
}

export interface CrmMetrics {
  total: number;
  vips: number;
  active: number;
  atRisk: number;
  inactive: number;
  totalLTV: number;
  avgOrders: string;
}

/** Chave do cliente = telefone normalizado como no banco (com/sem +55 ou 0 é o mesmo). */
export const normalizePhoneKey = normalizeBrPhone;

export function buildCustomerProfiles(orders: OrderRecord[]): CustomerProfile[] {
  const now = new Date().getTime();
  const map: Record<
    string,
    {
      name: string;
      phone: string;
      orders: OrderRecord[];
      flavorsCount: Record<string, number>;
      neighborhoodsCount: Record<string, number>;
    }
  > = {};

  // Agrupa por telefone. Sem telefone (balcão ou dados apagados a pedido do cliente/12 meses)
  // não há com quem falar nem consentimento para guardar: fica fora do CRM.
  orders.forEach((o) => {
    if (o.status === "cancelado") return;
    const key = normalizePhoneKey(o.customerPhone);
    if (key.length < 10) return;

    if (!map[key]) {
      map[key] = {
        name: o.customerName?.trim() || "Cliente",
        phone: o.customerPhone?.trim() || "",
        orders: [],
        flavorsCount: {},
        neighborhoodsCount: {},
      };
    }

    map[key].orders.push(o);
    if (o.customerName && o.customerName !== "Cliente") {
      map[key].name = o.customerName.trim();
    }
    if (o.customerPhone) {
      map[key].phone = o.customerPhone.trim();
    }

    // Contabiliza sabores favoritos
    o.items.forEach((i) => {
      const itemName = i.name.split("(")[0].trim();
      map[key].flavorsCount[itemName] = (map[key].flavorsCount[itemName] || 0) + i.qty;
    });

    // Contabiliza bairros
    if (o.neighborhood) {
      map[key].neighborhoodsCount[o.neighborhood] =
        (map[key].neighborhoodsCount[o.neighborhood] || 0) + 1;
    }
  });

  return Object.entries(map).map(([key, data]) => {
    const sortedOrders = [...data.orders].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );

    const totalSpent = sortedOrders.reduce((acc, o) => acc + o.total, 0);
    const ordersCount = sortedOrders.length;
    const averageTicket = ordersCount > 0 ? totalSpent / ordersCount : 0;
    const lastOrderDate = sortedOrders[0].createdAt;
    const firstOrderDate = sortedOrders[sortedOrders.length - 1].createdAt;

    const lastOrderTime = new Date(lastOrderDate).getTime();
    const diffMs = Math.max(0, now - lastOrderTime);
    const daysSinceLastOrder = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    const favoriteFlavors = Object.entries(data.flavorsCount)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([name]) => name);

    const topNeighborhood =
      Object.entries(data.neighborhoodsCount).sort((a, b) => b[1] - a[1])[0]?.[0] ||
      "Balcão / Não inf.";

    let segment: CustomerProfile["segment"] = "active";
    if (ordersCount >= 4 || totalSpent >= 300) {
      segment = "vip";
    } else if (daysSinceLastOrder <= 15) {
      segment = "active";
    } else if (daysSinceLastOrder <= 30) {
      segment = "at_risk";
    } else {
      segment = "inactive";
    }

    return {
      key,
      name: data.name,
      phone: data.phone,
      ordersCount,
      totalSpent,
      averageTicket,
      firstOrderDate,
      lastOrderDate,
      daysSinceLastOrder,
      favoriteFlavors,
      neighborhood: topNeighborhood,
      segment,
      marketingOptIn: sortedOrders[0].marketingOptIn === true,
    };
  });
}

export function computeCrmMetrics(customers: CustomerProfile[], orders: OrderRecord[]): CrmMetrics {
  const total = customers.length;
  const vips = customers.filter((c) => c.segment === "vip").length;
  const active = customers.filter((c) => c.segment === "active").length;
  const atRisk = customers.filter((c) => c.segment === "at_risk").length;
  const inactive = customers.filter((c) => c.segment === "inactive").length;

  const totalLTV = customers.reduce((acc, c) => acc + c.totalSpent, 0);
  const avgOrders =
    total > 0 ? (orders.filter((o) => o.status !== "cancelado").length / total).toFixed(1) : "0";

  return { total, vips, active, atRisk, inactive, totalLTV, avgOrders };
}

export function filterAndSortCustomers(
  customers: CustomerProfile[],
  segmentFilter: SegmentFilter,
  searchQuery: string,
  sortBy: SortByOption,
): CustomerProfile[] {
  return customers
    .filter((c) => {
      if (segmentFilter !== "all" && c.segment !== segmentFilter) return false;
      if (!searchQuery.trim()) return true;

      const q = searchQuery.toLowerCase().trim();
      const matchName = c.name.toLowerCase().includes(q);
      const matchPhone = c.phone.includes(q);
      const matchNeighborhood = c.neighborhood.toLowerCase().includes(q);
      const matchFlavors = c.favoriteFlavors.some((f) => f.toLowerCase().includes(q));

      return matchName || matchPhone || matchNeighborhood || matchFlavors;
    })
    .sort((a, b) => {
      if (sortBy === "orders") return b.ordersCount - a.ordersCount;
      if (sortBy === "spent") return b.totalSpent - a.totalSpent;
      if (sortBy === "recent")
        return new Date(b.lastOrderDate).getTime() - new Date(a.lastOrderDate).getTime();
      if (sortBy === "inactive_days") return b.daysSinceLastOrder - a.daysSinceLastOrder;
      return 0;
    });
}

export function buildCampaignMessage(
  customer: CustomerProfile,
  type: CampaignType,
  settings: MarketingSettings,
  customMessageText = "",
): string {
  const flavorsText =
    customer.favoriteFlavors.length > 0 ? customer.favoriteFlavors.join(" e ") : "nossas pizzas";
  const origin = typeof window !== "undefined" ? window.location.origin : "";

  if (type === "recovery") {
    return (
      `Olá, *${customer.name}*! 🍕❤️\n\n` +
      `Passando para dizer que sentimos sua falta aqui na *Capricho Pizzaria*! Faz ${customer.daysSinceLastOrder} dias desde seu último pedido (${flavorsText}).\n\n` +
      `Nosso forno a lenha já está aceso e preparamos suas pizzas favoritas com todo carinho!\n\n` +
      `👉 *Faça seu pedido no site:* ${origin}\n\n` +
      `Esperamos você para saborear sua pizza quentinha hoje!`
    );
  }

  if (type === "vip") {
    return (
      `Olá, *${customer.name}*! 🍕❤️\n\n` +
      `Passando para agradecer imensamente pelo seu carinho e preferência de sempre com a *Capricho Pizzaria*! (${customer.ordersCount} pedidos realizados conosco).\n\n` +
      `Clientes fiéis como você fazem todo o nosso esforço na cozinha valer a pena todos os dias. Muito obrigado pela confiança!\n\n` +
      `Um grande abraço de toda a nossa equipe!`
    );
  }

  if (type === "satisfaction") {
    return (
      `Olá, *${customer.name}*! 🍕✨\n\n` +
      `Aqui é da equipe da *Capricho Pizzaria*!\n\n` +
      `Você já pediu ${customer.ordersCount}x com a gente e a sua opinião é muito especial para continuarmos melhorando sempre.\n\n` +
      `⭐ *Poderia deixar uma avaliação rápida de 5 estrelas no nosso Google? (leva apenas 15 segundinhos):*\n` +
      `${settings.googleReviewUrl}\n\n` +
      `Muito obrigado pelo apoio e preferência de sempre! ❤️`
    );
  }

  return customMessageText || `Olá, *${customer.name}*! 🍕`;
}

export function exportCustomersCsv(customers: CustomerProfile[]): void {
  const headers = [
    "Nome",
    "Telefone",
    "Segmento",
    "Total Pedidos",
    "Valor Gasto (R$)",
    "Ticket Médio (R$)",
    "Último Pedido",
    "Dias Sem Pedir",
    "Bairro",
    "Sabores Favoritos",
  ];
  const rows = customers.map((c) => [
    sanitizeCsvCell(c.name),
    sanitizeCsvCell(c.phone),
    sanitizeCsvCell(c.segment.toUpperCase()),
    c.ordersCount,
    c.totalSpent.toFixed(2),
    c.averageTicket.toFixed(2),
    sanitizeCsvCell(new Date(c.lastOrderDate).toLocaleDateString("pt-BR")),
    c.daysSinceLastOrder,
    sanitizeCsvCell(c.neighborhood),
    sanitizeCsvCell(c.favoriteFlavors.join(", ")),
  ]);

  // Blob, não "data:" + encodeURI: um "#" em nome/endereço cortava o arquivo ali
  const csvContent = "\uFEFF" + [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
  const url = URL.createObjectURL(new Blob([csvContent], { type: "text/csv;charset=utf-8;" }));
  const link = document.createElement("a");
  link.setAttribute("href", url);
  link.setAttribute(
    "download",
    `clientes_marketing_capricho_${new Date().toISOString().split("T")[0]}.csv`,
  );
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
