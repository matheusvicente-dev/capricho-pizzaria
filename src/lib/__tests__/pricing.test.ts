import { describe, expect, it } from "vitest";
import {
  calculateCartTotals,
  calculateMeiaAMeiaPrice,
  calculateMotoboySettlement,
  getOrderCourierTripFee,
  roundCurrency,
} from "@/lib/commerce/pricing";

describe("pricing helpers", () => {
  describe("roundCurrency", () => {
    it("rounds floating point values to 2 decimal places", () => {
      expect(roundCurrency(0.1 + 0.2)).toBe(0.3);
      expect(roundCurrency(19.995)).toBe(20);
      expect(roundCurrency(Number.NaN)).toBe(0);
    });
  });

  describe("calculateMeiaAMeiaPrice", () => {
    it("uses the higher flavor price plus crust and addons", () => {
      const result = calculateMeiaAMeiaPrice({
        flavor1Price: 58.9,
        flavor2Price: 72.5,
        crustPrice: 12,
        addonPrices: [8, 5.5],
      });

      expect(result).toEqual({
        basePrice: 72.5,
        crustPrice: 12,
        addonsPrice: 13.5,
        totalPrice: 98,
      });
    });

    it("handles missing crust/addons and guards against negative inputs", () => {
      const result = calculateMeiaAMeiaPrice({
        flavor1Price: 60,
        flavor2Price: 55,
      });

      expect(result).toEqual({
        basePrice: 60,
        crustPrice: 0,
        addonsPrice: 0,
        totalPrice: 60,
      });
    });
  });

  describe("calculateCartTotals", () => {
    it("calculates subtotal, coupon discount, delivery fee, and final total for delivery", () => {
      const result = calculateCartTotals({
        items: [
          { price: 64.9, qty: 2 },
          { price: 14.5, qty: 1 },
        ],
        deliveryType: "delivery",
        deliveryFee: 7.5,
        discountAmount: 14.43,
      });

      expect(result).toEqual({
        itemCount: 3,
        subtotal: 144.3,
        discountAmount: 14.43,
        discountedSubtotal: 129.87,
        deliveryFee: 7.5,
        finalTotal: 137.37,
      });
    });

    it("ignores delivery fee for pickup orders", () => {
      const result = calculateCartTotals({
        items: [{ price: 70, qty: 1 }],
        deliveryType: "pickup",
        deliveryFee: 10,
        discountAmount: 7,
      });

      expect(result).toEqual({
        itemCount: 1,
        subtotal: 70,
        discountAmount: 7,
        discountedSubtotal: 63,
        deliveryFee: 0,
        finalTotal: 63,
      });
    });

    it("floors discounted subtotal at 0 when discount exceeds subtotal", () => {
      const result = calculateCartTotals({
        items: [{ price: 25, qty: 1 }],
        deliveryType: "pickup",
        deliveryFee: 0,
        discountAmount: 50,
      });

      expect(result).toEqual({
        itemCount: 1,
        subtotal: 25,
        discountAmount: 25,
        discountedSubtotal: 0,
        deliveryFee: 0,
        finalTotal: 0,
      });
    });
  });

  describe("calculateMotoboySettlement", () => {
    it("calculates settlement in fee mode when cash collected exceeds courier payout", () => {
      const result = calculateMotoboySettlement({
        orders: [
          {
            id: "o1",
            total: 95,
            deliveryFee: 7,
            paymentMethod: "dinheiro",
            courier: "João (Motoboy)",
          },
          {
            id: "o2",
            total: 80,
            deliveryFee: 8,
            paymentMethod: "dinheiro",
            courier: "João (Motoboy)",
          },
          { id: "o3", total: 65, deliveryFee: 5, paymentMethod: "pix", courier: "João (Motoboy)" },
        ],
        selectedCourier: "João (Motoboy)",
        courierRates: {
          "João (Motoboy)": { dailyRate: 40, perTripRate: 5, rateMode: "fee" },
        },
        fallbackCourierConfig: { dailyRate: 40, perTripRate: 5, rateMode: "fee" },
      });

      expect(result.totalDeliveries).toBe(3);
      expect(result.totalOrderVolume).toBe(240);
      expect(result.dailyRate).toBe(40);
      expect(result.totalFeesEarned).toBe(20);
      expect(result.totalPayableToCourier).toBe(60);
      expect(result.cashCollected).toBe(175);
      expect(result.pixCollected).toBe(65);
      expect(result.netDifference).toBe(115); // motoboy owes caixa R$ 115
    });

    it("calculates settlement in fixed mode when cash collected is less than payout", () => {
      const result = calculateMotoboySettlement({
        orders: [
          { id: "o1", total: 50, deliveryFee: 9, paymentMethod: "cartao", courier: "Rodrigo" },
          { id: "o2", total: 30, deliveryFee: 4, paymentMethod: "dinheiro", courier: "Rodrigo" },
          { id: "o3", total: 75, deliveryFee: 6, paymentMethod: "Crédito", courier: "Rodrigo" },
        ],
        selectedCourier: "Rodrigo",
        courierRates: {
          Rodrigo: { dailyRate: 50, perTripRate: 6, rateMode: "fixed" },
        },
        fallbackCourierConfig: { dailyRate: 50, perTripRate: 6, rateMode: "fixed" },
      });

      expect(result.dailyRate).toBe(50);
      expect(result.totalFeesEarned).toBe(18);
      expect(result.totalPayableToCourier).toBe(68);
      expect(result.cashCollected).toBe(30);
      expect(result.cardCollected).toBe(125);
      expect(result.netDifference).toBe(-38); // loja owes motoboy R$ 38
    });

    it("'Todos' soma a diária de cada motoboy e usa perTripRate padrão no modo fixo", () => {
      expect(getOrderCourierTripFee(8, { rateMode: "fixed" })).toBe(5);
      expect(getOrderCourierTripFee(8, { rateMode: "fee" })).toBe(8);

      const result = calculateMotoboySettlement({
        orders: [
          { id: "o1", total: 50, deliveryFee: 10, paymentMethod: "dinheiro", courier: "Carlos" },
        ],
        selectedCourier: "Todos",
        courierRates: {
          Carlos: { dailyRate: 40, perTripRate: 7, rateMode: "fixed" },
        },
        fallbackCourierConfig: { dailyRate: 0, perTripRate: 5, rateMode: "fee" },
      });

      expect(result.dailyRate).toBe(40); // Carlos: R$ 40 x 1 dia
      expect(result.totalFeesEarned).toBe(7);
      expect(result.totalPayableToCourier).toBe(47);
      expect(result.netDifference).toBe(3);
    });

    it("pays one daily rate per day with deliveries, not one for the whole week", () => {
      const result = calculateMotoboySettlement({
        orders: [
          {
            id: "a",
            total: 50,
            deliveryFee: 5,
            courier: "João",
            createdAt: "2026-11-20T22:00:00-03:00",
          },
          {
            id: "b",
            total: 50,
            deliveryFee: 5,
            courier: "João",
            createdAt: "2026-11-20T23:00:00-03:00",
          },
          {
            id: "c",
            total: 50,
            deliveryFee: 5,
            courier: "João",
            createdAt: "2026-11-22T21:00:00-03:00",
          },
        ],
        selectedCourier: "João",
        courierRates: { João: { dailyRate: 40, rateMode: "fee" } },
        fallbackCourierConfig: { dailyRate: 40, rateMode: "fee" },
      });
      expect(result.daysWorked).toBe(2);
      expect(result.dailyRate).toBe(80);
      expect(result.totalPayableToCourier).toBe(95);
    });
  });
});
