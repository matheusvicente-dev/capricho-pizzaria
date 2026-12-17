import { afterEach, describe, expect, it, vi } from "vitest";
import {
  applyPromoDiscount,
  getActivePromoForProductToday,
  getStoreOps,
  type ProductDayPromo,
} from "@/lib/store/store-ops";
import { getStoredOrders } from "@/lib/orders";
import { parseWhatsAppOrderText } from "@/lib/orders/orders-whatsapp";
import { generatePixCopyPaste, getPixConfig, normalizePixKey } from "@/lib/commerce/pix";
import { DEFAULT_STORE_THEME, resolveStoreTheme } from "@/lib/store/store-theme";

function verifyCrc16Ccitt(payload: string): string {
  const withoutCrc = payload.slice(0, -4);
  let crc = 0xffff;
  for (let i = 0; i < withoutCrc.length; i++) {
    crc ^= withoutCrc.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) {
      if ((crc & 0x8000) !== 0) {
        crc = ((crc << 1) ^ 0x1021) & 0xffff;
      } else {
        crc = (crc << 1) & 0xffff;
      }
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

describe("store-ops promos", () => {
  it("applyPromoDiscount handles null/undefined and rounds to 2 decimals", () => {
    expect(applyPromoDiscount(null, 20)).toBeNull();
    expect(applyPromoDiscount(undefined, 20)).toBeNull();
    expect(applyPromoDiscount(69.9, 15)).toBe(59.42);
    expect(applyPromoDiscount(80, 25)).toBe(60);
  });

  it("getActivePromoForProductToday matches productId and weekday", () => {
    const dayPromos: Record<string, ProductDayPromo> = {
      "42": { productId: 42, days: [2, 4], discountPercent: 20, label: "Terça & Quinta" },
      "99": { productId: "99", days: [5], discountPercent: 0 },
    };

    expect(getActivePromoForProductToday(42, dayPromos, 2)?.discountPercent).toBe(20);
    expect(getActivePromoForProductToday("42", dayPromos, 4)?.label).toBe("Terça & Quinta");
    expect(getActivePromoForProductToday(42, dayPromos, 3)).toBeNull();
    expect(getActivePromoForProductToday("99", dayPromos, 5)).toBeNull();
    expect(getActivePromoForProductToday(null, dayPromos, 2)).toBeNull();
  });
});

describe("parseWhatsAppOrderText", () => {
  it("parses structured checkout WhatsApp messages with coupon, addons, and neighborhood fee", () => {
    const msg = [
      "*🍕 NOVO PEDIDO #1025*",
      "👤 *Cliente:* Maria Silva",
      "📱 *Telefone:* (12) 99123-4567",
      "",
      "*📋 MEU PEDIDO:*",
      "▫️ 1x Calabresa (Grande) — R$ 65,00",
      "    ➕ Adicionais: Catupiry",
      "    📝 Obs: Sem cebola",
      "▫️ 1x Coca-Cola 2L — R$ 15,00",
      "",
      "*🛵 ENTREGA:*",
      "📍 Rua das Flores, 120",
      "Bairro: Indaiá",
      "Referência: Portão azul",
      "",
      "*💵 PAGAMENTO:*",
      "🎟️ Cupom (CAPRICHO10): - R$ 8,00",
      "Taxa de entrega: R$ 6,00",
      "Forma escolhida: PIX",
    ].join("\n");

    const parsed = parseWhatsAppOrderText(msg, {
      neighborhoods: [{ name: "Indaiá", fee: 6 }],
    });

    expect(parsed.customerName).toBe("Maria Silva");
    expect(parsed.customerPhone).toBe("(12) 99123-4567");
    expect(parsed.deliveryType).toBe("delivery");
    expect(parsed.address).toBe("Rua das Flores, 120 (Ref: Portão azul)");
    expect(parsed.neighborhood).toBe("Indaiá");
    expect(parsed.deliveryFee).toBe(6);
    expect(parsed.couponCode).toBe("CAPRICHO10");
    expect(parsed.discount).toBe(8);
    expect(parsed.paymentMethod).toBe("pix");
    expect(parsed.items).toHaveLength(2);
    expect(parsed.items[0].adicionais).toEqual([{ name: "Catupiry", price: 0 }]);
    expect(parsed.items[0].obs).toBe("Sem cebola");
    expect(parsed.subtotal).toBe(80);
    expect(parsed.total).toBe(78);
  });

  it("parses natural language meia-a-meia pickup order with troco", () => {
    const raw =
      "[19:45, 24/11/2026] João Pedro: Quero uma pizza grande meia calabresa meia mussarela com borda de catupiry sem cebola, vou retirar no balcão, pago em dinheiro troco para 100";

    const parsed = parseWhatsAppOrderText(raw, {
      products: [
        { name: "Calabresa", category: "salgadas", broto: 40, grande: 60 },
        { name: "Mussarela", category: "salgadas", broto: 38, grande: 56 },
      ],
    });

    expect(parsed.customerName).toBe("João Pedro");
    expect(parsed.deliveryType).toBe("pickup");
    expect(parsed.deliveryFee).toBe(0);
    expect(parsed.paymentMethod).toBe("dinheiro");
    expect(parsed.changeFor).toBe("100");
    expect(parsed.items).toHaveLength(1);
    expect(parsed.items[0].category).toBe("meia-a-meia");
    expect(parsed.items[0].size).toBe("grande");
    // Max of (60, 56) + 12 (Borda Catupiry)
    expect(parsed.items[0].price).toBe(72);
    expect(parsed.items[0].adicionais).toEqual([{ name: "Borda Catupiry", price: 12 }]);
    expect(parsed.items[0].obs).toContain("sem cebola");
    expect(parsed.total).toBe(72);
  });
});

describe("PIX BR Code generator", () => {
  it("normalizes different PIX key formats", () => {
    expect(normalizePixKey("  Pix@Capricho.COM.BR ")).toBe("pix@capricho.com.br");
    expect(normalizePixKey("12997739886")).toBe("+5512997739886");
    expect(normalizePixKey("+55 (12) 99773-9886")).toBe("+5512997739886");
    expect(normalizePixKey("123e4567-e89b-12d3-a456-426614174000")).toBe(
      "123e4567-e89b-12d3-a456-426614174000",
    );
  });

  it("returns empty string for empty key and generates valid EMVCo payload with CRC16", () => {
    expect(generatePixCopyPaste({ pixKey: "   " })).toBe("");

    const payload = generatePixCopyPaste({
      pixKey: "12997739886",
      merchantName: "Capricho Pizzaria",
      merchantCity: "Caraguatatuba",
      amount: 85.9,
      txid: "PEDIDO1005",
    });

    expect(payload.startsWith("000201")).toBe(true);
    expect(payload).toContain("br.gov.bcb.pix");
    expect(payload).toContain("0114+5512997739886");
    expect(payload).toContain("5303986");
    expect(payload).toContain("540585.90");
    expect(payload).toContain("5802BR");
    expect(payload).toContain("5917CAPRICHO PIZZARIA");
    expect(payload).toContain("6013CARAGUATATUBA");
    expect(payload).toContain("0510PEDIDO1005");
    expect(payload.slice(-8, -4)).toBe("6304");
    expect(payload.slice(-4)).toBe(verifyCrc16Ccitt(payload));
  });
});

describe("production readiness defaults and cloud settings", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("reads PIX config and store theme from settings.site_media for customer devices", () => {
    const pix = getPixConfig({
      whatsapp_number: "12997739886",
      site_media: {
        pix: {
          pixKey: "contato@caprichoreal.com.br",
          merchantName: "PIZZARIA DO DONO",
          merchantCity: "CARAGUATATUBA",
        },
      },
    });
    expect(pix).toEqual({
      pixKey: "contato@caprichoreal.com.br",
      merchantName: "PIZZARIA DO DONO",
      merchantCity: "CARAGUATATUBA",
    });

    const theme = resolveStoreTheme({
      site_media: {
        theme: {
          bgBase: "#123456",
          name: "Tema Custom",
        },
      },
    });
    expect(theme.bgBase).toBe("#123456");
    expect(theme.name).toBe("Tema Custom");
    expect(resolveStoreTheme(null).bgBase).toBe(DEFAULT_STORE_THEME.bgBase);
  });

  it("starts with empty orders and empty couriers without injecting demo data", () => {
    const emptyMap = new Map<string, string>();
    vi.stubGlobal("window", {});
    vi.stubGlobal("localStorage", {
      getItem: (k: string) => emptyMap.get(k) ?? null,
      setItem: (k: string, v: string) => emptyMap.set(k, v),
      removeItem: (k: string) => emptyMap.delete(k),
    });

    expect(getStoredOrders()).toEqual([]);
    const ops = getStoreOps();
    expect(ops.couriers).toEqual([]);
    expect(ops.courierRates).toEqual({});
  });
});
