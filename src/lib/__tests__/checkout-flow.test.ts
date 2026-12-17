import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { buildCheckoutWhatsAppUrl } from "@/components/site/checkout/checkoutWhatsApp";
import type { Coupon, StoreSettings } from "@/data/queries";
import {
  clearCustomerProfile,
  CUSTOMER_PROFILE_STORAGE_KEY,
  hasSavedCustomerData,
  loadCustomerProfile,
  saveCustomerProfile,
} from "@/lib/commerce/customer-profile";
import { calculateCartTotals, calculateMeiaAMeiaPrice } from "@/lib/commerce/pricing";
import { validateAndCalculateCoupon } from "@/lib/store/store-hours";

function createMemoryStorage() {
  const store = new Map<string, string>();
  return {
    getItem: (key: string) => (store.has(key) ? store.get(key)! : null),
    setItem: (key: string, value: string) => {
      store.set(key, String(value));
    },
    removeItem: (key: string) => {
      store.delete(key);
    },
    clear: () => {
      store.clear();
    },
  };
}

function makeSettings(overrides: Partial<StoreSettings> = {}): StoreSettings {
  return {
    id: 1,
    is_open: true,
    whatsapp_number: "5512997739886",
    delivery_fee: 7,
    opening_hours: "Terça a Domingo das 18h às 23:30h",
    promo_banner_active: false,
    promo_banner_image_url: null,
    promo_banner_link: null,
    promo_popup_active: true,
    promo_popup_title: "Primeira Compra",
    promo_popup_discount: "10% OFF",
    promo_popup_code: "CAPRICHO10",
    promo_popup_description: null,
    combo_active: false,
    combo_title: null,
    combo_description: null,
    combo_price: null,
    combo_image_url: null,
    auto_hours_enabled: true,
    open_time: "18:00",
    close_time: "23:30",
    closed_days: [1],
    ...overrides,
  };
}

function makeCoupon(overrides: Partial<Coupon> = {}): Coupon {
  return {
    id: "cp_1",
    code: "SEXTA15",
    description: "Desconto de sexta",
    discount_type: "percent",
    discount_value: 15,
    min_order_value: 0,
    max_uses: null,
    uses_count: 0,
    expires_at: null,
    active: true,
    created_at: "2026-11-24T12:00:00.000Z",
    ...overrides,
  };
}

describe("checkout-flow end-to-end logic", () => {
  beforeEach(() => {
    const storage = createMemoryStorage();
    vi.stubGlobal("window", { location: { origin: "https://caprichopizzaria.com.br" } });
    vi.stubGlobal("localStorage", storage);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("calculates full pizza, meia-a-meia with crust and addons, delivery fee vs pickup", () => {
    const meia = calculateMeiaAMeiaPrice({
      flavor1Price: 54,
      flavor2Price: 68,
      crustPrice: 12,
      addonPrices: [8],
    });
    expect(meia.totalPrice).toBe(88);

    const deliveryTotals = calculateCartTotals({
      items: [
        { price: 50, qty: 2 },
        { price: meia.totalPrice, qty: 1 },
      ],
      deliveryType: "delivery",
      deliveryFee: 8.5,
      discountAmount: 18.8,
    });
    expect(deliveryTotals).toEqual({
      itemCount: 3,
      subtotal: 188,
      discountAmount: 18.8,
      discountedSubtotal: 169.2,
      deliveryFee: 8.5,
      finalTotal: 177.7,
    });

    const pickupTotals = calculateCartTotals({
      items: [{ price: meia.totalPrice, qty: 1 }],
      deliveryType: "pickup",
      deliveryFee: 8.5,
      discountAmount: 8.8,
    });
    expect(pickupTotals).toEqual({
      itemCount: 1,
      subtotal: 88,
      discountAmount: 8.8,
      discountedSubtotal: 79.2,
      deliveryFee: 0,
      finalTotal: 79.2,
    });
  });

  it("saves, loads, validates and clears saved customer profile in localStorage", () => {
    expect(loadCustomerProfile()).toBeNull();
    expect(hasSavedCustomerData(null)).toBe(false);

    saveCustomerProfile({
      deliveryType: "delivery",
      customerName: "Ana Paula",
      customerPhone: "(12) 99999-1111",
      cep: "11676-110",
      street: "Rua das Gaivotas",
      number: "98",
      complement: "Casa B",
      reference: "Perto da praça",
      neighborhoodId: "nb_1",
    });

    const loaded = loadCustomerProfile();
    expect(loaded).not.toBeNull();
    expect(loaded?.customerName).toBe("Ana Paula");
    expect(loaded?.street).toBe("Rua das Gaivotas");
    expect(hasSavedCustomerData(loaded)).toBe(true);

    clearCustomerProfile();
    expect(localStorage.getItem(CUSTOMER_PROFILE_STORAGE_KEY)).toBeNull();
    expect(loadCustomerProfile()).toBeNull();
  });

  it("validates multiple coupons (percent, fixed, cap, min_order_value, limits, expiration, inactive, fallbacks)", () => {
    const settings = makeSettings();
    const now = new Date("2026-11-24T20:00:00.000Z");
    const coupons: Coupon[] = [
      makeCoupon({ id: "1", code: "SEXTA15", discount_type: "percent", discount_value: 15 }),
      makeCoupon({
        id: "2",
        code: "VALE20",
        discount_type: "fixed",
        discount_value: 20,
        min_order_value: 60,
      }),
      makeCoupon({ id: "3", code: "ESGOTADO", max_uses: 5, uses_count: 5 }),
      makeCoupon({ id: "4", code: "EXPIRADO", expires_at: "2026-11-20T23:59:59.000Z" }),
      makeCoupon({ id: "5", code: "PAUSADO", active: false }),
      makeCoupon({ id: "6", code: "SUPER50", discount_type: "fixed", discount_value: 50 }),
    ];

    // Percent coupon
    const pct = validateAndCalculateCoupon("sexta15", 100, settings, coupons, now);
    expect(pct.valid).toBe(true);
    expect(pct.discountAmount).toBe(15);

    // Fixed coupon respecting min_order_value
    const minFail = validateAndCalculateCoupon("VALE20", 50, settings, coupons, now);
    expect(minFail.valid).toBe(false);
    expect(minFail.message).toContain("Pedido mínimo");

    const minOk = validateAndCalculateCoupon("VALE20", 80, settings, coupons, now);
    expect(minOk.valid).toBe(true);
    expect(minOk.discountAmount).toBe(20);

    // Fixed coupon capped at subtotal
    const capped = validateAndCalculateCoupon("SUPER50", 32, settings, coupons, now);
    expect(capped.valid).toBe(true);
    expect(capped.discountAmount).toBe(32);

    // Max uses reached
    const usedUp = validateAndCalculateCoupon("ESGOTADO", 100, settings, coupons, now);
    expect(usedUp.valid).toBe(false);
    expect(usedUp.message).toContain("limite máximo");

    // Expired
    const expired = validateAndCalculateCoupon("EXPIRADO", 100, settings, coupons, now);
    expect(expired.valid).toBe(false);
    expect(expired.message).toContain("expirou");

    // Inactive
    const inactive = validateAndCalculateCoupon("PAUSADO", 100, settings, coupons, now);
    expect(inactive.valid).toBe(false);
    expect(inactive.message).toContain("desativado");

    // Limited uses remaining (allows until max_uses is reached)
    const limitedCoupons: Coupon[] = [
      ...coupons,
      makeCoupon({ id: "7", code: "LIMITE3", max_uses: 3, uses_count: 2 }),
    ];
    const limitedOk = validateAndCalculateCoupon("LIMITE3", 100, settings, limitedCoupons, now);
    expect(limitedOk.valid).toBe(true);
    expect(limitedOk.discountAmount).toBe(15);

    // Fallback to active popup when absent from table, but no hardcoded VOLTA10 WhatsApp fallback
    const popupFallback = validateAndCalculateCoupon("CAPRICHO10", 100, settings, coupons, now);
    expect(popupFallback.valid).toBe(true);
    expect(popupFallback.discountAmount).toBe(10);

    const voltaFallback = validateAndCalculateCoupon("VOLTA10", 90, settings, coupons, now);
    expect(voltaFallback.valid).toBe(false);

    // Global coupons disable blocks registered coupons too
    const globallyDisabled = validateAndCalculateCoupon(
      "SEXTA15",
      100,
      makeSettings({ site_media: { couponsEnabled: false } }),
      coupons,
      now,
    );
    expect(globallyDisabled.valid).toBe(false);

    // Per-customer usage limit
    const perCustomerCoupons: Coupon[] = [
      ...coupons,
      makeCoupon({ id: "8", code: "UNICO1", max_uses_per_customer: 1 }),
      makeCoupon({ id: "9", code: "DUPLO2", max_uses_per_customer: 2 }),
    ];
    expect(
      validateAndCalculateCoupon("UNICO1", 100, settings, perCustomerCoupons, now, 0).valid,
    ).toBe(true);
    const unicoBlocked = validateAndCalculateCoupon(
      "UNICO1",
      100,
      settings,
      perCustomerCoupons,
      now,
      1,
    );
    expect(unicoBlocked.valid).toBe(false);
    expect(unicoBlocked.message).toContain("já utilizou este cupom");

    expect(
      validateAndCalculateCoupon("DUPLO2", 100, settings, perCustomerCoupons, now, 1).valid,
    ).toBe(true);
    const duploBlocked = validateAndCalculateCoupon(
      "DUPLO2",
      100,
      settings,
      perCustomerCoupons,
      now,
      2,
    );
    expect(duploBlocked.valid).toBe(false);
    expect(duploBlocked.message).toContain("limite de 2 usos");
  });

  it("builds WhatsApp checkout URL with items, coupon discount, delivery address/fee, change and tracking URL", () => {
    const deliveryUrl = buildCheckoutWhatsAppUrl({
      orderNumber: 1088,
      orderId: "ord_abc123",
      customerName: "Marcos Silva",
      customerPhone: "(12) 99773-9886",
      items: [
        {
          id: "pizza_calabresa_grande",
          slug: "calabresa",
          name: "Calabresa",
          category: "salgadas",
          size: "grande",
          qty: 1,
          price: 60,
          adicionais: [{ id: "addon_1", name: "Borda Catupiry", price: 10, available: true }],
          obs: "Bem assada",
        },
      ],
      deliveryType: "delivery",
      street: "Rua das Gaivotas",
      number: "98",
      complement: "Apto 4",
      neighborhoodName: "Gaivotas",
      reference: "Portão azul",
      cep: "11676-110",
      subtotal: 70,
      couponCode: "SEXTA15",
      discountAmount: 10.5,
      deliveryFee: 5,
      finalTotal: 64.5,
      paymentMethod: "dinheiro",
      changeFor: "100",
      whatsappNumber: "5512997739886",
    });

    const parsedDelivery = new URL(deliveryUrl);
    expect(parsedDelivery.searchParams.get("phone")).toBe("5512997739886");
    const msg = parsedDelivery.searchParams.get("text") || "";
    expect(msg).toContain("NOVO PEDIDO #1088");
    expect(msg).toContain("Marcos Silva");
    expect(msg).toContain("1x Calabresa (Grande)");
    expect(msg).toContain("Adicionais: Borda Catupiry");
    expect(msg).toContain("Obs: Bem assada");
    expect(msg).toContain("Rua das Gaivotas, 98 - Apto 4");
    expect(msg).toContain("Cupom (SEXTA15): - R$ 10,50");
    expect(msg).toContain("Taxa de entrega: R$ 5,00");
    expect(msg).toContain("*TOTAL: R$ 64,50*");
    expect(msg).toContain("Troco para R$ 100,00");
    expect(msg).toContain("https://caprichopizzaria.com.br/pedido/ord_abc123");

    const pickupUrl = buildCheckoutWhatsAppUrl({
      orderNumber: 1089,
      customerName: "",
      customerPhone: "(12) 99123-4567",
      items: [
        {
          id: "bebida_coca",
          slug: "coca-2l",
          name: "Coca-Cola 2L",
          category: "bebidas",
          size: "unica",
          qty: 2,
          price: 14,
        },
      ],
      deliveryType: "pickup",
      street: "",
      number: "",
      complement: "",
      reference: "",
      cep: "",
      subtotal: 28,
      discountAmount: 0,
      deliveryFee: 0,
      finalTotal: 28,
      paymentMethod: "pix",
      changeFor: "",
    });
    const pickupMsg = new URL(pickupUrl).searchParams.get("text") || "";
    expect(pickupMsg).toContain("RETIRADA NO BALCÃO");
    expect(pickupMsg).toContain("Forma escolhida: PIX");
    expect(pickupMsg).not.toContain("Taxa de entrega");
  });
});
