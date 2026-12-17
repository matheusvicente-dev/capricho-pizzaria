import type { CourierRateConfig } from "@/lib/store/store-ops";

export function roundCurrency(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export interface MeiaAMeiaPriceInput {
  flavor1Price: number;
  flavor2Price: number;
  crustPrice?: number;
  addonPrices?: number[];
}

export interface MeiaAMeiaPriceResult {
  basePrice: number;
  crustPrice: number;
  addonsPrice: number;
  totalPrice: number;
}

/**
 * Calcula o preço de uma pizza meia-a-meia usando o maior valor entre os dois sabores,
 * somado ao valor da borda e dos adicionais.
 */
export function calculateMeiaAMeiaPrice(input: MeiaAMeiaPriceInput): MeiaAMeiaPriceResult {
  const f1 = Math.max(0, Number(input.flavor1Price) || 0);
  const f2 = Math.max(0, Number(input.flavor2Price) || 0);
  const basePrice = roundCurrency(Math.max(f1, f2));
  const crustPrice = roundCurrency(Math.max(0, Number(input.crustPrice) || 0));
  const addonsPrice = roundCurrency(
    (input.addonPrices ?? []).reduce((sum, price) => sum + Math.max(0, Number(price) || 0), 0),
  );
  const totalPrice = roundCurrency(Math.max(0, basePrice + crustPrice + addonsPrice));

  return {
    basePrice,
    crustPrice,
    addonsPrice,
    totalPrice,
  };
}

export interface CartLineItemInput {
  price: number;
  qty: number;
}

export interface CartTotalsInput {
  items: CartLineItemInput[];
  deliveryType: "delivery" | "pickup";
  deliveryFee?: number;
  discountAmount?: number;
}

export interface CartTotalsResult {
  itemCount: number;
  subtotal: number;
  discountAmount: number;
  discountedSubtotal: number;
  deliveryFee: number;
  finalTotal: number;
}

/**
 * Calcula subtotal do carrinho, desconto de cupom, taxa de entrega e total final
 * com piso em 0 e arredondamento em 2 casas decimais.
 */
export function calculateCartTotals(input: CartTotalsInput): CartTotalsResult {
  const itemCount = input.items.reduce((sum, item) => sum + Math.max(0, Number(item.qty) || 0), 0);
  const subtotal = roundCurrency(
    input.items.reduce(
      (sum, item) =>
        sum + Math.max(0, Number(item.price) || 0) * Math.max(0, Number(item.qty) || 0),
      0,
    ),
  );
  const rawDiscount = Math.max(0, Number(input.discountAmount) || 0);
  const discountAmount = roundCurrency(Math.min(subtotal, rawDiscount));
  const discountedSubtotal = roundCurrency(Math.max(0, subtotal - discountAmount));
  const deliveryFee =
    input.deliveryType === "delivery"
      ? roundCurrency(Math.max(0, Number(input.deliveryFee) || 0))
      : 0;
  const finalTotal = roundCurrency(Math.max(0, discountedSubtotal + deliveryFee));

  return {
    itemCount,
    subtotal,
    discountAmount,
    discountedSubtotal,
    deliveryFee,
    finalTotal,
  };
}

export interface SettlementOrderInput {
  id: string;
  total: number;
  deliveryFee?: number;
  paymentMethod?: string;
  courier?: string;
  createdAt?: string;
}

export interface MotoboySettlementInput {
  orders: SettlementOrderInput[];
  selectedCourier: string;
  courierRates: Record<string, CourierRateConfig>;
  fallbackCourierConfig: CourierRateConfig;
}

export interface MotoboySettlementResult {
  totalDeliveries: number;
  totalOrderVolume: number;
  daysWorked: number;
  dailyRate: number; // total de diárias (valor da diária x dias com entrega)
  totalFeesEarned: number;
  totalPayableToCourier: number;
  cashCollected: number;
  cardCollected: number;
  pixCollected: number;
  otherCollected: number;
  netDifference: number;
}

/**
 * Calcula a taxa repassada ao motoboy em uma corrida (modo fixo ou taxa de entrega do pedido).
 */
export function getOrderCourierTripFee(
  orderDeliveryFee: number | undefined,
  config: CourierRateConfig,
): number {
  if (config.rateMode === "fixed") {
    return roundCurrency(config.perTripRate !== undefined ? config.perTripRate : 5);
  }
  return roundCurrency(orderDeliveryFee || 0);
}

/**
 * Calcula o fechamento financeiro de motoboys: diária, taxas por corrida,
 * valores arrecadados por meio de pagamento e saldo líquido de repasse/pagamento.
 */
/** Motoboy sem configuração: R$ 40 de diária e repasse da taxa de entrega de cada pedido. */
export const DEFAULT_COURIER_RATE: CourierRateConfig = {
  dailyRate: 40,
  perTripRate: 5,
  rateMode: "fee",
};

/** Dias com entrega; havendo entrega, ao menos 1; data inválida não soma dia a mais. */
function countWorkDays(orders: SettlementOrderInput[]): number {
  if (orders.length === 0) return 0;
  const days = new Set(
    orders
      .map((o) => (o.createdAt ? new Date(o.createdAt) : null))
      .filter((d): d is Date => d !== null && !Number.isNaN(d.getTime()))
      .map((d) => d.toDateString()),
  ).size;
  return Math.max(1, days);
}

export function calculateMotoboySettlement(input: MotoboySettlementInput): MotoboySettlementResult {
  const totalDeliveries = input.orders.length;

  let totalFeesEarned = 0;
  let cashCollected = 0;
  let cardCollected = 0;
  let pixCollected = 0;
  let otherCollected = 0;
  let totalOrderVolume = 0;

  for (const order of input.orders) {
    const orderTotal = Number(order.total) || 0;
    totalOrderVolume += orderTotal;

    const cfg = (order.courier && input.courierRates[order.courier]) || input.fallbackCourierConfig;
    totalFeesEarned += getOrderCourierTripFee(order.deliveryFee, cfg);

    const pMethod = (order.paymentMethod || "").toLowerCase();
    if (pMethod.includes("dinheiro")) {
      cashCollected += orderTotal;
    } else if (
      pMethod.includes("cart") ||
      pMethod.includes("crédito") ||
      pMethod.includes("credito") ||
      pMethod.includes("débito") ||
      pMethod.includes("debito")
    ) {
      cardCollected += orderTotal;
    } else if (pMethod.includes("pix")) {
      pixCollected += orderTotal;
    } else {
      otherCollected += orderTotal;
    }
  }

  // Uma diária por dia com entrega no período (antes: uma só, mesmo em 7 dias ou no mês)
  const daysWorked = countWorkDays(input.orders);
  let dailyRate: number;
  if (input.selectedCourier !== "Todos") {
    dailyRate = roundCurrency((input.fallbackCourierConfig.dailyRate || 0) * daysWorked);
  } else {
    // visão geral: soma a diária de cada motoboy pelos dias em que ele entregou
    const byCourier = new Map<string, SettlementOrderInput[]>();
    for (const o of input.orders) {
      if (o.courier) byCourier.set(o.courier, [...(byCourier.get(o.courier) ?? []), o]);
    }
    dailyRate = roundCurrency(
      [...byCourier].reduce(
        (sum, [courier, list]) =>
          sum +
          ((input.courierRates[courier] ?? DEFAULT_COURIER_RATE).dailyRate ?? 0) *
            countWorkDays(list),
        0,
      ),
    );
  }
  const roundedFees = roundCurrency(totalFeesEarned);
  const totalPayableToCourier = roundCurrency(dailyRate + roundedFees);
  const roundedCash = roundCurrency(cashCollected);
  const netDifference = roundCurrency(roundedCash - totalPayableToCourier);

  return {
    totalDeliveries,
    totalOrderVolume: roundCurrency(totalOrderVolume),
    daysWorked,
    dailyRate,
    totalFeesEarned: roundedFees,
    totalPayableToCourier,
    cashCollected: roundedCash,
    cardCollected: roundCurrency(cardCollected),
    pixCollected: roundCurrency(pixCollected),
    otherCollected: roundCurrency(otherCollected),
    netDifference,
  };
}
