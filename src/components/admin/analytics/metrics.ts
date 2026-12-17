import type { OrderRecord } from "@/lib/orders";
import { normalizePhoneKey } from "@/components/admin/marketing/crm";
import { getOrderCourierTripFee } from "@/lib/commerce/pricing";
import type { CourierRateConfig } from "@/lib/store/store-ops";

export type PeriodFilterType =
  | "hoje"
  | "ontem"
  | "7dias"
  | "15dias"
  | "30dias"
  | "mes"
  | "mes_anterior"
  | "personalizado"
  | "todos";

export type ProductTabType = "pizzas" | "combos" | "bebidas";

export interface AnalyticsStats {
  totalOrders: number;
  totalRevenue: number;
  avgTicket: number;
  todayOrdersCount: number;
  todayRevenue: number;
  totalItemsSold: number;
}

export interface PizzaRankingItem {
  name: string;
  qtyGrande: number;
  qtyBroto: number;
  totalQty: number;
  totalRevenue: number;
}

export interface ComboPromoRankingItem {
  name: string;
  category: string;
  totalQty: number;
  totalRevenue: number;
}

export interface BeverageRankingItem {
  name: string;
  totalQty: number;
  totalRevenue: number;
}

export interface CourierClosingStat {
  name: string;
  deliveries: number;
  fees: number;
  totalVolume: number;
}

export interface ClosingSummary {
  validCount: number;
  cancelledCount: number;
  pixTotal: number;
  pixCount: number;
  cardTotal: number;
  cardCount: number;
  cashTotal: number;
  cashCount: number;
  deliveryCount: number;
  pickupCount: number;
  totalDeliveryFees: number;
  netProductsRevenue: number;
  courierStats: CourierClosingStat[];
}

export interface VipCustomerRankingItem {
  key: string;
  name: string;
  phone: string;
  ordersCount: number;
  totalSpent: number;
  lastOrderDate: string;
  lastItems: string;
}

export interface DailyChartPoint {
  date: string;
  displayDate: string;
  vendas: number;
  pedidos: number;
}

export interface CategoryChartPoint {
  name: string;
  value: number;
  count: number;
  color: string;
}

export const CATEGORY_COLORS: Record<string, string> = {
  salgadas: "#ef4444",
  doces: "#ec4899",
  especiais: "#f97316",
  combos: "#f59e0b",
  promocoes: "#8b5cf6",
  bebidas: "#06b6d4",
  "meia-a-meia": "#eab308",
  outros: "#64748b",
};

export const PERIOD_TABS: ReadonlyArray<{ id: PeriodFilterType; label: string }> = [
  { id: "hoje", label: "Hoje" },
  { id: "ontem", label: "Ontem" },
  { id: "7dias", label: "7 Dias" },
  { id: "15dias", label: "15 Dias" },
  { id: "30dias", label: "30 Dias" },
  { id: "mes", label: "Este Mês" },
  { id: "mes_anterior", label: "Mês Anterior" },
  { id: "personalizado", label: "Personalizado" },
  { id: "todos", label: "Todo o Histórico" },
];

/** Formats a numeric value into Brazilian Real currency format (without symbol). */
export function formatCurrencyBRL(value: number): string {
  return value.toFixed(2).replace(".", ",");
}

/** Formats a Date into YYYY-MM-DD local string. */
export function toYMD(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/** Returns default 7-day start/end YYYY-MM-DD strings for custom period inputs. */
export function getDefaultCustomDateRange(now: Date = new Date()): { start: string; end: string } {
  const start = new Date(now);
  start.setDate(start.getDate() - 7);
  return { start: toYMD(start), end: toYMD(now) };
}

/** Returns true when the selected period represents a single day (hourly breakdown). */
export function isSingleDayPeriod(
  periodFilter: PeriodFilterType,
  customStartDate: string,
  customEndDate: string,
): boolean {
  return (
    periodFilter === "hoje" ||
    periodFilter === "ontem" ||
    (periodFilter === "personalizado" &&
      Boolean(customStartDate) &&
      Boolean(customEndDate) &&
      customStartDate === customEndDate)
  );
}

/** Builds a human-readable Portuguese description of the active period filter. */
export function formatPeriodDescription(
  periodFilter: PeriodFilterType,
  customStartDate: string,
  customEndDate: string,
  now: Date = new Date(),
): string {
  const fmt = (d: Date) =>
    d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric" });

  if (periodFilter === "hoje") {
    return `Hoje (${fmt(now)})`;
  }
  if (periodFilter === "ontem") {
    const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
    return `Ontem (${fmt(yesterday)})`;
  }
  if (periodFilter === "7dias") {
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6);
    return `Últimos 7 dias (${fmt(start)} a ${fmt(now)})`;
  }
  if (periodFilter === "15dias") {
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 14);
    return `Últimos 15 dias (${fmt(start)} a ${fmt(now)})`;
  }
  if (periodFilter === "30dias") {
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 29);
    return `Últimos 30 dias (${fmt(start)} a ${fmt(now)})`;
  }
  if (periodFilter === "mes") {
    const monthName = now.toLocaleDateString("pt-BR", { month: "long" });
    return `Este mês (${monthName.charAt(0).toUpperCase() + monthName.slice(1)}/${now.getFullYear()})`;
  }
  if (periodFilter === "mes_anterior") {
    const lastMonthDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const monthName = lastMonthDate.toLocaleDateString("pt-BR", { month: "long" });
    return `Mês anterior (${monthName.charAt(0).toUpperCase() + monthName.slice(1)}/${lastMonthDate.getFullYear()})`;
  }
  if (periodFilter === "personalizado") {
    if (customStartDate && customEndDate) {
      if (customStartDate === customEndDate) {
        const [y, m, d] = customStartDate.split("-").map(Number);
        return `Dia específico: ${fmt(new Date(y, m - 1, d))}`;
      }
      const [sy, sm, sd] = customStartDate.split("-").map(Number);
      const [ey, em, ed] = customEndDate.split("-").map(Number);
      return `Período: ${fmt(new Date(sy, sm - 1, sd))} a ${fmt(new Date(ey, em - 1, ed))}`;
    }
    if (customStartDate) {
      const [sy, sm, sd] = customStartDate.split("-").map(Number);
      return `A partir de: ${fmt(new Date(sy, sm - 1, sd))}`;
    }
    if (customEndDate) {
      const [ey, em, ed] = customEndDate.split("-").map(Number);
      return `Até: ${fmt(new Date(ey, em - 1, ed))}`;
    }
    return "Período personalizado";
  }
  return "Todo o histórico registrado";
}

/** Primeiro instante do período (null = histórico inteiro), para buscar os pedidos no banco. */
export function getPeriodStart(
  periodFilter: PeriodFilterType,
  customStartDate: string,
  now: Date = new Date(),
): Date | null {
  const day = (offset: number) =>
    new Date(now.getFullYear(), now.getMonth(), now.getDate() - offset);
  if (periodFilter === "hoje") return day(0);
  if (periodFilter === "ontem") return day(1);
  if (periodFilter === "7dias") return day(6);
  if (periodFilter === "15dias") return day(14);
  if (periodFilter === "30dias") return day(29);
  if (periodFilter === "mes") return new Date(now.getFullYear(), now.getMonth(), 1);
  if (periodFilter === "mes_anterior") return new Date(now.getFullYear(), now.getMonth() - 1, 1);
  if (periodFilter === "personalizado" && customStartDate) {
    const [y, m, d] = customStartDate.split("-").map(Number);
    return new Date(y, m - 1, d);
  }
  return null;
}

/** Filters orders according to the active period preset or custom date bounds. */
export function filterOrdersByPeriod(
  orders: OrderRecord[],
  periodFilter: PeriodFilterType,
  customStartDate: string,
  customEndDate: string,
  now: Date = new Date(),
): OrderRecord[] {
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
  const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
  const startOfYesterday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() - 1,
    0,
    0,
    0,
    0,
  );
  const endOfYesterday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() - 1,
    23,
    59,
    59,
    999,
  );

  return orders.filter((order) => {
    const orderTime = new Date(order.createdAt).getTime();

    if (periodFilter === "hoje") {
      return orderTime >= startOfToday.getTime() && orderTime <= endOfToday.getTime();
    }
    if (periodFilter === "ontem") {
      return orderTime >= startOfYesterday.getTime() && orderTime <= endOfYesterday.getTime();
    }
    if (periodFilter === "7dias" || periodFilter === "15dias" || periodFilter === "30dias") {
      const offsetDays = periodFilter === "7dias" ? 6 : periodFilter === "15dias" ? 14 : 29;
      const startRange = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate() - offsetDays,
        0,
        0,
        0,
        0,
      );
      return orderTime >= startRange.getTime() && orderTime <= endOfToday.getTime();
    }
    if (periodFilter === "mes") {
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
      return orderTime >= startOfMonth.getTime() && orderTime <= endOfToday.getTime();
    }
    if (periodFilter === "mes_anterior") {
      const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1, 0, 0, 0, 0);
      const endOfLastMonth = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999);
      return orderTime >= startOfLastMonth.getTime() && orderTime <= endOfLastMonth.getTime();
    }
    if (periodFilter === "personalizado") {
      if (!customStartDate && !customEndDate) return true;
      let passStart = true;
      let passEnd = true;

      if (customStartDate) {
        const [sY, sM, sD] = customStartDate.split("-").map(Number);
        const sDate = new Date(sY, sM - 1, sD, 0, 0, 0, 0);
        passStart = orderTime >= sDate.getTime();
      }
      if (customEndDate) {
        const [eY, eM, eD] = customEndDate.split("-").map(Number);
        const eDate = new Date(eY, eM - 1, eD, 23, 59, 59, 999);
        passEnd = orderTime <= eDate.getTime();
      }
      return passStart && passEnd;
    }

    return true;
  });
}

/** Computes headline KPI metrics for the filtered period and today's snapshot. */
export function computeAnalyticsStats(
  filteredOrders: OrderRecord[],
  allOrders: OrderRecord[],
  now: Date = new Date(),
): AnalyticsStats {
  const validOrders = filteredOrders.filter((o) => o.status !== "cancelado");
  const totalOrders = validOrders.length;
  const totalRevenue = validOrders.reduce((sum, o) => sum + o.total, 0);
  const avgTicket = totalOrders > 0 ? totalRevenue / totalOrders : 0;

  const todayOrders = allOrders.filter((o) => {
    const d = new Date(o.createdAt);
    return (
      d.getDate() === now.getDate() &&
      d.getMonth() === now.getMonth() &&
      d.getFullYear() === now.getFullYear() &&
      o.status !== "cancelado"
    );
  });

  const totalItemsSold = validOrders.reduce(
    (sum, o) => sum + o.items.reduce((iSum, item) => iSum + item.qty, 0),
    0,
  );

  return {
    totalOrders,
    totalRevenue,
    avgTicket,
    todayOrdersCount: todayOrders.length,
    todayRevenue: todayOrders.reduce((s, o) => s + o.total, 0),
    totalItemsSold,
  };
}

function isPizzaCategory(cat: string): boolean {
  return (
    cat.includes("salgada") ||
    cat.includes("doce") ||
    cat.includes("especial") ||
    cat.includes("meia")
  );
}

function isComboOrPromoCategory(cat: string): boolean {
  return cat.includes("combo") || cat.includes("promo");
}

/** Ranks pizza flavors ordered in the selected period, split by Grande/Broto sizes. */
export function computePizzaRanking(filteredOrders: OrderRecord[]): PizzaRankingItem[] {
  const map: Record<string, PizzaRankingItem> = {};
  const validOrders = filteredOrders.filter((o) => o.status !== "cancelado");

  validOrders.forEach((order) => {
    order.items.forEach((item) => {
      const cat = (item.category || "").toLowerCase();
      if (!isPizzaCategory(cat)) return;

      const key = item.name.trim();
      if (!map[key]) {
        map[key] = { name: key, qtyGrande: 0, qtyBroto: 0, totalQty: 0, totalRevenue: 0 };
      }
      if (item.size === "broto") {
        map[key].qtyBroto += item.qty;
      } else {
        map[key].qtyGrande += item.qty;
      }
      map[key].totalQty += item.qty;
      map[key].totalRevenue += item.qty * item.price;
    });
  });

  return Object.values(map).sort((a, b) => b.totalQty - a.totalQty);
}

/** Ranks combos and promotions ordered in the selected period. */
export function computeComboPromoRanking(filteredOrders: OrderRecord[]): ComboPromoRankingItem[] {
  const map: Record<string, ComboPromoRankingItem> = {};
  const validOrders = filteredOrders.filter((o) => o.status !== "cancelado");

  validOrders.forEach((order) => {
    order.items.forEach((item) => {
      const cat = (item.category || "").toLowerCase();
      if (!isComboOrPromoCategory(cat)) return;

      const key = item.name.trim();
      if (!map[key]) {
        map[key] = {
          name: key,
          category: cat.includes("combo") ? "Combo" : "Promoção",
          totalQty: 0,
          totalRevenue: 0,
        };
      }
      map[key].totalQty += item.qty;
      map[key].totalRevenue += item.qty * item.price;
    });
  });

  return Object.values(map).sort((a, b) => b.totalQty - a.totalQty);
}

/** Ranks beverages and other items ordered in the selected period. */
export function computeBeverageRanking(filteredOrders: OrderRecord[]): BeverageRankingItem[] {
  const map: Record<string, BeverageRankingItem> = {};
  const validOrders = filteredOrders.filter((o) => o.status !== "cancelado");

  validOrders.forEach((order) => {
    order.items.forEach((item) => {
      const cat = (item.category || "").toLowerCase();
      const isBeverageOrOther =
        cat.includes("bebida") ||
        cat.includes("outro") ||
        (!isPizzaCategory(cat) && !isComboOrPromoCategory(cat));

      if (!isBeverageOrOther) return;

      const key = item.name.trim();
      if (!map[key]) {
        map[key] = { name: key, totalQty: 0, totalRevenue: 0 };
      }
      map[key].totalQty += item.qty;
      map[key].totalRevenue += item.qty * item.price;
    });
  });

  return Object.values(map).sort((a, b) => b.totalQty - a.totalQty);
}

/** Aggregates payment breakdown, delivery fees, and courier settlement stats for cash closing. */
export function computeClosingSummary(
  filteredOrders: OrderRecord[],
  totalRevenue: number,
  couriers: string[],
  courierRates: Record<string, CourierRateConfig> = {},
): ClosingSummary {
  const valid = filteredOrders.filter((o) => o.status !== "cancelado");
  const cancelledCount = filteredOrders.filter((o) => o.status === "cancelado").length;
  let pixTotal = 0;
  let pixCount = 0;
  let cardTotal = 0;
  let cardCount = 0;
  let cashTotal = 0;
  let cashCount = 0;
  let deliveryCount = 0;
  let pickupCount = 0;
  let totalDeliveryFees = 0;

  valid.forEach((o) => {
    const pm = (o.paymentMethod || "").toLowerCase();
    if (pm.includes("pix")) {
      pixTotal += o.total;
      pixCount += 1;
    } else if (pm.includes("cart") || pm.includes("cred") || pm.includes("deb")) {
      cardTotal += o.total;
      cardCount += 1;
    } else {
      cashTotal += o.total;
      cashCount += 1;
    }

    if (o.deliveryType === "delivery") {
      deliveryCount += 1;
      totalDeliveryFees += o.deliveryFee || 0;
    } else {
      pickupCount += 1;
    }
  });

  // Inclui motoboy que saiu da lista mas fez entrega no período; repasse pela mesma regra do acerto
  const courierNames = [
    ...new Set([...couriers, ...valid.map((o) => o.courier).filter((c): c is string => !!c)]),
  ];
  const courierStats = courierNames.map((c) => {
    const cOrders = valid.filter((o) => o.courier === c);
    const cfg = courierRates[c] || { rateMode: "fee" as const };
    return {
      name: c,
      deliveries: cOrders.length,
      fees: cOrders.reduce((acc, o) => acc + getOrderCourierTripFee(o.deliveryFee, cfg), 0),
      totalVolume: cOrders.reduce((acc, o) => acc + o.total, 0),
    };
  });

  return {
    validCount: valid.length,
    cancelledCount,
    pixTotal,
    pixCount,
    cardTotal,
    cardCount,
    cashTotal,
    cashCount,
    deliveryCount,
    pickupCount,
    totalDeliveryFees,
    netProductsRevenue: Math.max(0, totalRevenue - totalDeliveryFees),
    courierStats,
  };
}

/** Ranks top 10 loyal customers by order frequency and total spend in the selected period. */
export function computeVipCustomersRanking(
  filteredOrders: OrderRecord[],
): VipCustomerRankingItem[] {
  const valid = filteredOrders.filter((o) => o.status !== "cancelado");
  const map: Record<string, VipCustomerRankingItem> = {};

  valid.forEach((o) => {
    const cleanPhone = normalizePhoneKey(o.customerPhone);
    const key = cleanPhone || (o.customerName || "Cliente").toLowerCase().trim();
    if (!key) return;
    if (!map[key]) {
      map[key] = {
        key,
        name: o.customerName || "Cliente",
        phone: o.customerPhone || "",
        ordersCount: 0,
        totalSpent: 0,
        lastOrderDate: o.createdAt,
        lastItems: o.items.map((i) => `${i.qty}x ${i.name}`).join(", "),
      };
    }
    map[key].ordersCount += 1;
    map[key].totalSpent += o.total;
    if (new Date(o.createdAt).getTime() >= new Date(map[key].lastOrderDate).getTime()) {
      map[key].lastOrderDate = o.createdAt;
      map[key].name = o.customerName || map[key].name;
      if (o.customerPhone) map[key].phone = o.customerPhone;
      map[key].lastItems = o.items.map((i) => `${i.qty}x ${i.name}`).join(", ");
    }
  });

  return Object.values(map)
    .sort((a, b) => b.ordersCount - a.ordersCount || b.totalSpent - a.totalSpent)
    .slice(0, 10);
}

/** Formats the cash closing summary as a WhatsApp-ready text report. */
export function buildClosingWhatsAppText(
  periodDescription: string,
  closingSummary: ClosingSummary,
  totalRevenue: number,
): string {
  const lines = [
    `🧾 *FECHAMENTO DE CAIXA — CAPRICHO PIZZARIA*`,
    `📅 Período: ${periodDescription}`,
    `──────────────────────`,
    `📦 *Pedidos Concluídos:* ${closingSummary.validCount} (${closingSummary.deliveryCount} Delivery / ${closingSummary.pickupCount} Balcão)`,
    `💰 *Faturamento Bruto:* R$ ${formatCurrencyBRL(totalRevenue)}`,
    `🍕 *Venda Líquida (Produtos):* R$ ${formatCurrencyBRL(closingSummary.netProductsRevenue)}`,
    `🛵 *Total Taxas de Entrega:* R$ ${formatCurrencyBRL(closingSummary.totalDeliveryFees)}`,
    `──────────────────────`,
    `💳 *POR FORMA DE PAGAMENTO:*`,
    `• PIX (${closingSummary.pixCount}x): R$ ${formatCurrencyBRL(closingSummary.pixTotal)}`,
    `• Cartão (${closingSummary.cardCount}x): R$ ${formatCurrencyBRL(closingSummary.cardTotal)}`,
    `• Dinheiro (${closingSummary.cashCount}x): R$ ${formatCurrencyBRL(closingSummary.cashTotal)}`,
  ];
  const activeCouriers = closingSummary.courierStats.filter((c) => c.deliveries > 0);
  if (activeCouriers.length > 0) {
    lines.push(`──────────────────────`);
    lines.push(`🛵 *ACERTO DE MOTOBOYS:*`);
    activeCouriers.forEach((c) => {
      lines.push(`• ${c.name}: ${c.deliveries} entregas | Taxas: R$ ${formatCurrencyBRL(c.fees)}`);
    });
  }
  return lines.join("\n");
}

/** Aggregates revenue and order count by hour (single-day) or day (multi-day) for the area chart. */
export function computeChartDailyData(
  filteredOrders: OrderRecord[],
  periodFilter: PeriodFilterType,
  customStartDate: string,
  customEndDate: string,
): DailyChartPoint[] {
  const validOrders = [...filteredOrders]
    .filter((o) => o.status !== "cancelado")
    .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());

  const singleDay = isSingleDayPeriod(periodFilter, customStartDate, customEndDate);
  const map: Record<string, DailyChartPoint> = {};

  if (singleDay) {
    validOrders.forEach((order) => {
      const d = new Date(order.createdAt);
      const hour = d.getHours();
      const key = `${String(hour).padStart(2, "0")}:00`;
      if (!map[key]) {
        map[key] = { date: key, displayDate: `${key}h`, vendas: 0, pedidos: 0 };
      }
      map[key].vendas += order.total;
      map[key].pedidos += 1;
    });

    return Object.values(map).sort((a, b) => a.date.localeCompare(b.date));
  }

  validOrders.forEach((order) => {
    const d = new Date(order.createdAt);
    const key = toYMD(d);
    const displayDate = d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });

    if (!map[key]) {
      map[key] = { date: key, displayDate, vendas: 0, pedidos: 0 };
    }
    map[key].vendas += order.total;
    map[key].pedidos += 1;
  });

  return Object.values(map);
}

/** Aggregates revenue and unit count by product category for the pie chart. */
export function computeChartCategoryData(filteredOrders: OrderRecord[]): CategoryChartPoint[] {
  const map: Record<string, CategoryChartPoint> = {
    "Pizzas Salgadas": {
      name: "Pizzas Salgadas",
      value: 0,
      count: 0,
      color: CATEGORY_COLORS.salgadas,
    },
    "Pizzas Doces": {
      name: "Pizzas Doces",
      value: 0,
      count: 0,
      color: CATEGORY_COLORS.doces,
    },
    Combos: { name: "Combos", value: 0, count: 0, color: CATEGORY_COLORS.combos },
    Promoções: { name: "Promoções", value: 0, count: 0, color: CATEGORY_COLORS.promocoes },
    Bebidas: { name: "Bebidas", value: 0, count: 0, color: CATEGORY_COLORS.bebidas },
    Outros: { name: "Outros", value: 0, count: 0, color: CATEGORY_COLORS.outros },
  };

  const validOrders = filteredOrders.filter((o) => o.status !== "cancelado");

  validOrders.forEach((order) => {
    order.items.forEach((item) => {
      const cat = (item.category || "").toLowerCase();
      let targetKey = "Outros";

      if (cat.includes("salgada") || cat.includes("especial") || cat.includes("meia")) {
        targetKey = "Pizzas Salgadas";
      } else if (cat.includes("doce")) {
        targetKey = "Pizzas Doces";
      } else if (cat.includes("combo")) {
        targetKey = "Combos";
      } else if (cat.includes("promo")) {
        targetKey = "Promoções";
      } else if (cat.includes("bebida")) {
        targetKey = "Bebidas";
      }

      map[targetKey].value += item.qty * item.price;
      map[targetKey].count += item.qty;
    });
  });

  return Object.values(map).filter((item) => item.count > 0);
}

/** Filters and sorts orders descending by creation date for the history table. */
export function filterTableOrders(
  filteredOrders: OrderRecord[],
  searchQuery: string,
  statusFilter = "all",
): OrderRecord[] {
  return filteredOrders
    .filter((o) => {
      if (statusFilter !== "all" && o.status !== statusFilter) return false;
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      const numMatch =
        `#${o.orderNumber}`.toLowerCase().includes(q) || String(o.orderNumber).includes(q);
      const nameMatch = (o.customerName || "").toLowerCase().includes(q);
      const itemMatch = o.items.some((i) => i.name.toLowerCase().includes(q));
      const neighborhoodMatch = (o.neighborhood || "").toLowerCase().includes(q);
      return numMatch || nameMatch || itemMatch || neighborhoodMatch;
    })
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}
