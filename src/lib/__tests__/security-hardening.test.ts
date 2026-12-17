import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  generateSecureOrderId,
  isOpaqueOrderId,
  sanitizeCsvCell,
  SECURITY_CSP,
} from "@/lib/core/security";
import { buildCustomerProfiles } from "@/components/admin/marketing/crm";
import { buildCheckoutWhatsAppUrl } from "@/components/site/checkout/checkoutWhatsApp";
import { getStoredOrders, placePublicOrder, type OrderRecord } from "@/lib/orders";
import { supabase } from "@/lib/core/supabase";
import { fetchCouponByCode } from "@/data/queries";
import { addSecurityHeaders, handleWhatsAppWebhook } from "@/server";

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

describe("security hardening — negative & abuse tests", () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    vi.stubGlobal("window", {
      location: { origin: "https://caprichopizzaria.com.br" },
      dispatchEvent: vi.fn(),
    });
    vi.stubGlobal("localStorage", createMemoryStorage());
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    process.env = { ...originalEnv };
  });

  describe("WhatsApp webhook (fail-closed & abuse rejection)", () => {
    it("fails closed with 503 when WHATSAPP_WEBHOOK_SECRET is not configured", async () => {
      delete process.env.WHATSAPP_WEBHOOK_SECRET;
      delete process.env.SUPABASE_SERVICE_ROLE_KEY;

      const req = new Request("https://caprichopizzaria.com.br/api/webhook/whatsapp", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ text: "1x Calabresa Grande" }),
      });

      const res = await handleWhatsAppWebhook(req);
      expect(res.status).toBe(503);
    });

    it("rejects missing or invalid webhook secret with 401", async () => {
      process.env.WHATSAPP_WEBHOOK_SECRET = "segredo-super-forte-123";
      process.env.SUPABASE_SERVICE_ROLE_KEY = "fake-service-role-key";
      process.env.VITE_SUPABASE_URL = "https://example.supabase.co";

      const reqNoSecret = new Request("https://caprichopizzaria.com.br/api/webhook/whatsapp", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ text: "1x Calabresa Grande" }),
      });
      expect((await handleWhatsAppWebhook(reqNoSecret)).status).toBe(401);

      const reqWrongSecret = new Request("https://caprichopizzaria.com.br/api/webhook/whatsapp", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-webhook-secret": "segredo-errado",
        },
        body: JSON.stringify({ text: "1x Calabresa Grande" }),
      });
      expect((await handleWhatsAppWebhook(reqWrongSecret)).status).toBe(401);
    });

    it("rejects unsupported HTTP methods with 405", async () => {
      const req = new Request("https://caprichopizzaria.com.br/api/webhook/whatsapp", {
        method: "DELETE",
      });
      const res = await handleWhatsAppWebhook(req);
      expect(res.status).toBe(405);
    });

    it("rejects oversized webhook payloads (> 64 KB) with 413", async () => {
      process.env.WHATSAPP_WEBHOOK_SECRET = "segredo-super-forte-123";
      process.env.SUPABASE_SERVICE_ROLE_KEY = "fake-service-role-key";
      process.env.VITE_SUPABASE_URL = "https://example.supabase.co";

      const hugeBody = JSON.stringify({ text: "A".repeat(70_000) });
      const req = new Request("https://caprichopizzaria.com.br/api/webhook/whatsapp", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-webhook-secret": "segredo-super-forte-123",
        },
        body: hugeBody,
      });

      const res = await handleWhatsAppWebhook(req);
      expect(res.status).toBe(413);
    });

    it("ignores site-originated WhatsApp messages containing /pedido/ord_ to prevent duplicates", async () => {
      process.env.WHATSAPP_WEBHOOK_SECRET = "segredo-super-forte-123";
      process.env.SUPABASE_SERVICE_ROLE_KEY = "fake-service-role-key";
      process.env.VITE_SUPABASE_URL = "https://example.supabase.co";

      const req = new Request("https://caprichopizzaria.com.br/api/webhook/whatsapp", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-webhook-secret": "segredo-super-forte-123",
        },
        body: JSON.stringify({
          text: "NOVO PEDIDO #1010\nhttps://caprichopizzaria.com.br/pedido/ord_1234567890abcdef",
        }),
      });

      const res = await handleWhatsAppWebhook(req);
      expect(res.status).toBe(200);
      const body = (await res.json()) as { ignored?: boolean };
      expect(body.ignored).toBe(true);
    });
  });

  describe("Security headers & CSP parity", () => {
    it("enforces strict CSP (no unsafe-eval, no wildcard https script-src) and HSTS in server.ts", () => {
      const res = addSecurityHeaders(new Response("ok"));
      const csp = res.headers.get("Content-Security-Policy") || "";

      expect(csp).toBe(SECURITY_CSP);
      expect(csp).not.toContain("'unsafe-eval'");
      expect(csp).toContain("script-src 'self' 'unsafe-inline';");
      expect(csp).not.toMatch(/script-src[^;]*https:/);
      expect(csp).toContain("object-src 'none'");
      expect(csp).toContain("frame-ancestors 'self'");
      expect(csp).toContain("upgrade-insecure-requests");

      expect(res.headers.get("Strict-Transport-Security")).toContain("max-age=63072000");
      expect(res.headers.get("X-Content-Type-Options")).toBe("nosniff");
      expect(res.headers.get("X-Frame-Options")).toBe("SAMEORIGIN");
    });

    it("keeps public/_headers CSP synchronized with src/server.ts", () => {
      const headersFile = readFileSync(resolve(process.cwd(), "public/_headers"), "utf8");
      const cspLine = headersFile
        .split(/\r?\n/)
        .map((line) => line.trim())
        .find((line) => line.startsWith("Content-Security-Policy:"));

      expect(cspLine).toBe(`Content-Security-Policy: ${SECURITY_CSP}`);
      expect(headersFile).not.toContain("'unsafe-eval'");
    });
  });

  describe("placePublicOrder fail-closed behavior", () => {
    it("throws server error and never persists tampered/rejected order to localStorage", async () => {
      // só error.message é lido por placePublicOrder; o tipo completo da resposta não importa aqui
      vi.spyOn(supabase, "rpc").mockResolvedValueOnce({
        data: null,
        error: {
          message: 'O preço de "Calabresa" mudou. Remova o item e adicione de novo.',
          details: "",
          hint: "",
          code: "P0001",
          name: "PostgrestError",
        },
        count: null,
        status: 400,
        statusText: "Bad Request",
      } as never);

      await expect(
        placePublicOrder({
          customerName: "Atacante",
          customerPhone: "(12) 99999-0000",
          deliveryType: "pickup",
          deliveryFee: 0,
          subtotal: 0.01,
          total: 0.01,
          paymentMethod: "pix",
          items: [
            {
              id: "calabresa-grande",
              slug: "calabresa",
              name: "Calabresa",
              category: "salgadas",
              size: "grande",
              qty: 1,
              price: 0.01,
            },
          ],
        }),
      ).rejects.toThrow("O preço de");

      expect(getStoredOrders()).toEqual([]);
    });
  });

  describe("Opaque order IDs & Anti-IDOR", () => {
    it("generates cryptographically strong unique opaque IDs", () => {
      const ids = new Set(Array.from({ length: 50 }, () => generateSecureOrderId()));
      expect(ids.size).toBe(50);
      for (const id of ids) {
        expect(isOpaqueOrderId(id)).toBe(true);
        expect(id).toMatch(/^ord_[0-9a-f]{32}$/);
      }
    });

    it("rejects sequential order numbers in isOpaqueOrderId", () => {
      expect(isOpaqueOrderId("1001")).toBe(false);
      expect(isOpaqueOrderId("#1001")).toBe(false);
      expect(isOpaqueOrderId("ord_1")).toBe(false);
      expect(isOpaqueOrderId("ord_../admin")).toBe(false);
    });

    it("never puts sequential orderNumber in WhatsApp tracking URL", () => {
      const url = buildCheckoutWhatsAppUrl({
        orderNumber: 1055,
        orderId: "ord_abcdef1234567890abcdef1234567890",
        customerName: "João",
        customerPhone: "(12) 99111-2222",
        items: [
          {
            id: "1",
            slug: "calabresa",
            name: "Calabresa",
            size: "grande",
            price: 60,
            qty: 1,
          },
        ],
        deliveryType: "pickup",
        street: "",
        number: "",
        complement: "",
        reference: "",
        cep: "",
        subtotal: 60,
        discountAmount: 0,
        deliveryFee: 0,
        finalTotal: 60,
        paymentMethod: "pix",
        changeFor: "",
      });
      const text = new URL(url).searchParams.get("text") || "";
      expect(text).toContain("/pedido/ord_abcdef1234567890abcdef1234567890");
      expect(text).not.toContain("/pedido/1055");
    });
  });

  describe("CSV Formula Injection protection", () => {
    it("neutralizes dangerous spreadsheet formula prefixes and escapes quotes", () => {
      expect(sanitizeCsvCell(`=CMD|' /C calc'!A0`)).toBe(`"'=CMD|' /C calc'!A0"`);
      expect(sanitizeCsvCell("+1+1")).toBe(`"'+1+1"`);
      expect(sanitizeCsvCell("-10+20")).toBe(`"'-10+20"`);
      expect(sanitizeCsvCell("@SUM(A1:A2)")).toBe(`"'@SUM(A1:A2)"`);
      expect(sanitizeCsvCell('\t=HYPERLINK("http://evil")')).toBe(
        `"'\t=HYPERLINK(""http://evil"")"`,
      );
      expect(sanitizeCsvCell(`Maria "Chef" Silva`)).toBe(`"Maria ""Chef"" Silva"`);
      expect(sanitizeCsvCell("Rua A\nLinha B")).toBe(`"Rua A Linha B"`);
    });
  });

  describe("LGPD marketing opt-in integrity", () => {
    it("uses the latest order opt-in choice (revocation on newer order disables opt-in)", () => {
      const orders: OrderRecord[] = [
        {
          id: "ord_11111111111111111111111111111111",
          orderNumber: 1001,
          createdAt: "2026-11-20T20:00:00.000Z",
          customerName: "Carla",
          customerPhone: "(12) 98888-7777",
          deliveryType: "pickup",
          deliveryFee: 0,
          subtotal: 60,
          total: 60,
          paymentMethod: "pix",
          items: [{ id: "1", name: "Calabresa", category: "salgadas", qty: 1, price: 60 }],
          status: "entregue",
          marketingOptIn: true,
        },
        {
          id: "ord_22222222222222222222222222222222",
          orderNumber: 1002,
          createdAt: "2026-11-25T20:00:00.000Z",
          customerName: "Carla",
          customerPhone: "(12) 98888-7777",
          deliveryType: "pickup",
          deliveryFee: 0,
          subtotal: 60,
          total: 60,
          paymentMethod: "pix",
          items: [{ id: "1", name: "Calabresa", category: "salgadas", qty: 1, price: 60 }],
          status: "entregue",
          marketingOptIn: false,
        },
      ];

      const profiles = buildCustomerProfiles(orders);
      expect(profiles).toHaveLength(1);
      expect(profiles[0].marketingOptIn).toBe(false);
    });
  });

  describe("SQL baseline security invariants (static regression guard)", () => {
    const baseline = readFileSync(
      resolve(process.cwd(), "supabase/baseline/20261126_schema_completo.sql"),
      "utf8",
    );

    it("never allows authenticated-only RLS policies without is_admin()", () => {
      const policyLines = baseline
        .split(/\r?\n/)
        .filter((line) => line.startsWith("CREATE POLICY "));

      const authenticatedPolicies = policyLines.filter((line) => line.includes("TO authenticated"));
      expect(authenticatedPolicies.length).toBeGreaterThan(10);

      for (const line of authenticatedPolicies) {
        expect(line, `Policy sem is_admin(): ${line}`).toContain("public.is_admin()");
      }
    });

    it("prevents R$ 0.00 price bypass in product_floor_price (no coalesce(..., 0))", () => {
      const fnMatch = baseline.match(
        /CREATE OR REPLACE FUNCTION public\.product_floor_price[\s\S]*?\$\$;/,
      );
      expect(fnMatch).not.toBeNull();
      const fnBody = fnMatch![0];
      expect(fnBody).not.toMatch(/coalesce\s*\(\s*CASE\s+p_size/i);
      expect(fnBody).toContain("WHEN x.base IS NULL OR x.base <= 0 THEN NULL");
    });

    it("enforces addons.available = true and delivery_neighborhoods.active = true in place_order", () => {
      const fnMatch = baseline.match(/CREATE OR REPLACE FUNCTION public\.place_order[\s\S]*?\$\$;/);
      expect(fnMatch).not.toBeNull();
      const fnBody = fnMatch![0];
      expect(fnBody).toContain("a.available = true");
      expect(fnBody).toContain("nb.active = true");
      expect(fnBody).toContain("public.is_store_open_now(10)");
    });

    it("keeps public direct insert on orders and public direct select on order_tracking closed", () => {
      expect(baseline).not.toMatch(/ON public\.orders FOR INSERT TO (public|anon)/i);
      expect(baseline).not.toMatch(/ON public\.order_tracking FOR SELECT TO (public|anon)/i);
    });

    it("revokes anon execute on is_admin/get_next_order_number and keeps Storage bucket restricted", () => {
      expect(baseline).toContain("allowed_mime_types");
      expect(baseline).toContain("file_size_limit");
      expect(baseline).not.toMatch(
        /GRANT USAGE, SELECT ON SEQUENCE public\.orders_order_number_seq TO anon/i,
      );
      expect(baseline).not.toMatch(
        /GRANT EXECUTE ON FUNCTION[^;]*public\.is_admin\(\)[^;]*TO anon/i,
      );
    });
  });

  describe("cupons: visitante não lista a tabela", () => {
    it("consulta só o código exato, em maiúsculas, e ignora códigos curtos", async () => {
      const rpc = vi.spyOn(supabase, "rpc").mockResolvedValue({ data: [], error: null } as never);
      expect(await fetchCouponByCode("a")).toBeNull();
      expect(rpc).not.toHaveBeenCalled();
      await fetchCouponByCode("  volta10 ");
      expect(rpc).toHaveBeenCalledWith("find_coupon", { p_code: "VOLTA10" });
      rpc.mockRestore();
    });

    it("propaga erro da RPC em vez de tratar como cupom inexistente", async () => {
      const rpc = vi
        .spyOn(supabase, "rpc")
        .mockResolvedValue({ data: null, error: { message: "falhou" } } as never);
      await expect(fetchCouponByCode("VOLTA10")).rejects.toBeTruthy();
      rpc.mockRestore();
    });

    it("baseline não recria leitura pública da tabela coupons", () => {
      const sql = readFileSync(
        resolve(process.cwd(), "supabase/baseline/20261126_schema_completo.sql"),
        "utf8",
      );
      expect(sql).not.toMatch(/ON public\.coupons FOR SELECT TO (anon|public)/i);
      expect(sql).toMatch(/FUNCTION public\.find_coupon/);
    });
  });

  describe("cupons — rodada 2 (achados do Gemini)", () => {
    const baseline = () =>
      readFileSync(
        resolve(process.cwd(), "supabase/baseline/20261126_schema_completo.sql"),
        "utf8",
      );

    it("place_order com {erro} (cupom inexistente) falha e não salva o pedido local", async () => {
      const rpc = vi.spyOn(supabase, "rpc").mockResolvedValueOnce({
        data: [{ id: null, order_number: null, erro: "Cupom inválido ou expirado." }],
        error: null,
      } as never);
      const before = getStoredOrders().length;
      await expect(
        placePublicOrder({
          customerName: "T",
          customerPhone: "12999990000",
          deliveryType: "pickup",
          deliveryFee: 0,
          subtotal: 75,
          total: 75,
          couponCode: "CHUTE1",
          paymentMethod: "pix",
          items: [
            {
              id: "x",
              slug: "a-moda",
              name: "A Moda",
              category: "salgadas",
              size: "grande",
              qty: 1,
              price: 75,
            },
          ],
        }),
      ).rejects.toThrow("Cupom inválido ou expirado.");
      expect(getStoredOrders().length).toBe(before);
      rpc.mockRestore();
    });

    it("limites de tentativa usam trava por IP (sem corrida) e IP de fonte única", () => {
      const sql = baseline();
      expect(sql).toMatch(/pg_advisory_xact_lock\(hashtext\('coupon_lookup:'/);
      expect(sql).toMatch(/pg_advisory_xact_lock\(hashtext\('order:'/);
      expect(sql).not.toMatch(/split_part\(coalesce\(v_headers ->> 'x-forwarded-for'/);
      expect(sql).toMatch(/set_masklen\(ip::inet, 64\)/);
    });

    it("place_order grava a tentativa de cupom inexistente sem exceção", () => {
      expect(baseline()).toMatch(
        /INSERT INTO public\.coupon_lookup_limits \(ip_hash\) VALUES \(v_ip_hash\);\s+END IF;\s+id := NULL;/,
      );
    });

    it("contagem por telefone e tabela de limite fechadas para visitante", () => {
      const sql = baseline();
      expect(sql).not.toMatch(/GRANT EXECUTE ON FUNCTION[^;]*get_coupon_customer_uses[^;]*TO anon/);
      expect(sql).toMatch(/REVOKE ALL ON public\.coupon_lookup_limits FROM anon, authenticated;/);
      expect(sql).toMatch(
        /REVOKE ALL ON FUNCTION public\.client_ip_hash\(\) FROM PUBLIC, anon, authenticated;/,
      );
    });
  });
});
