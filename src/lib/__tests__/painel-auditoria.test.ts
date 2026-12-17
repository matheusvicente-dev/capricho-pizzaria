// Testes negativos da auditoria do painel (26/11/2026): cada furo corrigido tem um teste que
// prova a recusa/o comportamento certo. As regras do banco têm teste de verdade em
// supabase/tests/place_order.sql (rodado no banco de treino).
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { toast } from "sonner";
import { cartLineId } from "@/lib/commerce/cart";
import { ensureWritten, NOT_SAVED_MESSAGE, supabase } from "@/lib/core/supabase";
import {
  createOrder,
  deleteOrder,
  getStoredOrders,
  mergeLiveWithHistory,
  purgeLegacyOrderCopy,
  saveOrders,
  updateOrder,
  updateOrderStatus,
  type OrderRecord,
} from "@/lib/orders";
import { repriceWhatsAppOrder } from "@/lib/orders/orders-whatsapp";
import { saveStoreOps } from "@/lib/store/store-ops";
import { buildCustomerProfiles, normalizePhoneKey } from "@/components/admin/marketing/crm";
import { getPeriodStart } from "@/components/admin/analytics/metrics";

function memoryStorage() {
  const store = new Map<string, string>();
  return {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, String(v)),
    removeItem: (k: string) => void store.delete(k),
    clear: () => store.clear(),
    get length() {
      return store.size;
    },
  };
}

/** Consulta falsa do supabase-js: qualquer encadeamento termina em `result`. */
function fakeQuery(result: { data: unknown; error: unknown }) {
  const calls: Record<string, unknown[]> = {};
  const chain: Record<string, unknown> = {};
  for (const m of [
    "update",
    "delete",
    "insert",
    "upsert",
    "select",
    "eq",
    "order",
    "limit",
    "single",
  ]) {
    chain[m] = vi.fn((...args: unknown[]) => {
      calls[m] = args;
      return chain;
    });
  }
  chain.then = (ok: (v: unknown) => unknown, fail: (e: unknown) => unknown) =>
    Promise.resolve(result).then(ok, fail);
  return { chain, calls };
}

const order = (over: Partial<OrderRecord> = {}): OrderRecord => ({
  id: "ord_" + "a".repeat(32),
  orderNumber: 1001,
  createdAt: "2026-11-26T21:00:00.000Z",
  customerName: "Ana",
  customerPhone: "(12) 99999-0000",
  deliveryType: "pickup",
  deliveryFee: 0,
  subtotal: 60,
  total: 60,
  paymentMethod: "pix",
  items: [{ id: "i", name: "Calabresa", category: "salgadas", size: "grande", qty: 1, price: 60 }],
  status: "recebido",
  ...over,
});

beforeEach(() => {
  vi.stubGlobal("window", { dispatchEvent: vi.fn(), location: { origin: "https://x.test" } });
  vi.stubGlobal("localStorage", memoryStorage());
  saveOrders([]);
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("achado 2 — carrinho não junta pizza com e sem borda", () => {
  it("borda diferente vira outra linha (e outro preço)", () => {
    const base = { slug: "calabresa", size: "grande" as const, price: 60 };
    const semBorda = cartLineId({ ...base, name: "Calabresa" });
    const comBorda = cartLineId({ ...base, name: "Calabresa (Borda de Catupiry)", price: 82 });
    expect(semBorda).not.toBe(comBorda);
    expect(cartLineId({ ...base, name: "Calabresa" })).toBe(semBorda); // idênticos agrupam
  });
});

describe("achado 3 — pedidos não ficam guardados no navegador", () => {
  it("salvar pedidos não grava nada no localStorage", () => {
    saveOrders([order()]);
    expect(localStorage.length).toBe(0);
    expect(getStoredOrders()).toHaveLength(1);
  });

  it("apaga a cópia antiga (nome, telefone, endereço) deixada por versões anteriores", () => {
    localStorage.setItem("capricho_orders_data_v1", JSON.stringify([order()]));
    purgeLegacyOrderCopy();
    expect(localStorage.getItem("capricho_orders_data_v1")).toBeNull();
  });

  it("relatório junta histórico do banco sem ressuscitar pedido excluído", () => {
    const live = [order({ id: "novo", createdAt: "2026-11-26T22:00:00Z" })];
    const history = [
      order({ id: "excluido", createdAt: "2026-11-26T22:30:00Z" }), // mais novo que o mais velho ao vivo
      order({ id: "antigo", createdAt: "2026-10-01T22:00:00Z" }),
    ];
    const ids = mergeLiveWithHistory(live, history, null).map((o) => o.id);
    expect(ids).toEqual(["novo", "antigo"]);
    const since = Date.parse("2026-11-01T00:00:00Z");
    expect(mergeLiveWithHistory(live, history, since).map((o) => o.id)).toEqual(["novo"]);
  });

  it("'Mês anterior' começa no dia 1 do mês passado (busca no banco, não nos 500 últimos)", () => {
    const start = getPeriodStart("mes_anterior", "", new Date(2026, 10, 26));
    expect(start?.getFullYear()).toBe(2026);
    expect(start?.getMonth()).toBe(9);
    expect(start?.getDate()).toBe(1);
    expect(getPeriodStart("todos", "")).toBeNull();
  });
});

describe("achados 4 e 5 + novo — gravação que o banco não fez aparece como erro", () => {
  it("update barrado pelas regras de acesso (0 linhas, sem erro) não passa como sucesso", async () => {
    await expect(ensureWritten(Promise.resolve({ data: [], error: null }))).rejects.toThrow(
      NOT_SAVED_MESSAGE,
    );
    await expect(
      ensureWritten(Promise.resolve({ data: null, error: { message: "rls", code: "42501" } })),
    ).rejects.toThrow(NOT_SAVED_MESSAGE);
    await expect(
      ensureWritten(Promise.resolve({ data: [{ id: 1 }], error: null })),
    ).resolves.toBeUndefined();
  });

  it("mudar status sem permissão mostra erro e devolve false", async () => {
    saveOrders([order()]);
    const { chain } = fakeQuery({ data: [], error: null });
    vi.spyOn(supabase, "from").mockReturnValue(chain as never);
    const err = vi.spyOn(toast, "error").mockImplementation(() => "");
    await expect(updateOrderStatus(order().id, "em_entrega")).resolves.toBe(false);
    expect(err).toHaveBeenCalledWith(
      expect.stringContaining("Status não foi salvo"),
      expect.anything(),
    );
  });

  it("excluir sem permissão não some em silêncio", async () => {
    saveOrders([order()]);
    const { chain } = fakeQuery({ data: [], error: null });
    vi.spyOn(supabase, "from").mockReturnValue(chain as never);
    vi.spyOn(toast, "error").mockImplementation(() => "");
    await expect(deleteOrder(order().id)).resolves.toBe(false);
  });

  it("editar manda só o que mudou e usa update (não upsert: pedido excluído não volta)", async () => {
    const original = order();
    saveOrders([original]);
    const { chain, calls } = fakeQuery({ data: [{ id: original.id }], error: null });
    vi.spyOn(supabase, "from").mockReturnValue(chain as never);
    await expect(updateOrder({ ...original, customerName: "Ana Paula" }, original)).resolves.toBe(
      true,
    );
    expect(calls.update?.[0]).toEqual({ customer_name: "Ana Paula" }); // status/motoboy intactos
    expect(calls.upsert).toBeUndefined();
  });

  it("pedido do painel: número vem do banco e erro não vira 'sucesso'", async () => {
    const { chain, calls } = fakeQuery({
      data: { ...{ id: "ord_x", order_number: 1050, created_at: "2026-11-26T22:00:00Z" } },
      error: null,
    });
    vi.spyOn(supabase, "from").mockReturnValue(chain as never);
    const { id: _i, orderNumber: _n, createdAt: _c, ...draft } = order();
    const created = await createOrder(draft);
    expect(created.orderNumber).toBe(1050);
    const sent = calls.insert?.[0] as Record<string, unknown>;
    expect(sent).not.toHaveProperty("order_number");
    expect(sent).not.toHaveProperty("created_at");

    saveOrders([]);
    const failing = fakeQuery({ data: null, error: { message: "sem permissão" } });
    vi.spyOn(supabase, "from").mockReturnValue(failing.chain as never);
    await expect(createOrder(draft)).rejects.toThrow("sem permissão");
    expect(getStoredOrders()).toHaveLength(0); // não fica pedido "fantasma" só neste aparelho
  });
});

describe("achado 11 + novo — estado da loja grava só o que mudou", () => {
  it("pausar produto não regrava tempo de entrega nem promoções de outro aparelho", async () => {
    const { chain, calls } = fakeQuery({ data: [{ id: 1 }], error: null });
    vi.spyOn(supabase, "from").mockReturnValue(chain as never);
    saveStoreOps({ pausedProductIds: ["p1"] });
    await vi.waitFor(() => expect(calls.upsert).toBeDefined());
    const row = calls.upsert?.[0] as Record<string, unknown>;
    expect(Object.keys(row).sort()).toEqual(["id", "paused_product_ids", "updated_at"]);
  });

  it("sem permissão mostra erro (antes, sem sessão, nem tentava e a tela dizia pausado)", async () => {
    const { chain } = fakeQuery({ data: [], error: null });
    vi.spyOn(supabase, "from").mockReturnValue(chain as never);
    const err = vi.spyOn(toast, "error").mockImplementation(() => "");
    saveStoreOps({ pausedProductIds: ["p1"] });
    await vi.waitFor(() => expect(err).toHaveBeenCalled());
  });
});

describe("novo — Marketing (LGPD)", () => {
  it("mesmo telefone com e sem +55 é um cliente só, e vale o 'não aceito' mais recente", () => {
    const customers = buildCustomerProfiles([
      order({
        id: "1",
        customerPhone: "+55 (12) 99999-0000",
        marketingOptIn: true,
        createdAt: "2026-11-01T22:00:00Z",
      }),
      order({
        id: "2",
        customerPhone: "12999990000",
        marketingOptIn: false,
        createdAt: "2026-11-20T22:00:00Z",
      }),
    ]);
    expect(customers).toHaveLength(1);
    expect(customers[0].marketingOptIn).toBe(false);
    expect(normalizePhoneKey("5512999990000")).toBe("12999990000");
  });

  it("pedido anonimizado (sem telefone) não vira cliente de campanha", () => {
    const customers = buildCustomerProfiles([
      order({ id: "1", customerName: "Cliente anonimizado", customerPhone: undefined }),
      order({ id: "2", customerName: "Cliente anonimizado", customerPhone: undefined }),
    ]);
    expect(customers).toHaveLength(0);
  });
});

describe("achado 8 — robô do WhatsApp não aceita preço da mensagem", () => {
  const catalog = {
    products: [
      { name: "Calabresa", broto: 36, grande: 60, price: null },
      { name: "Portuguesa", broto: 40, grande: 70, price: null },
    ],
    crusts: [{ name: "Borda de Catupiry", broto: 15, grande: 22 }],
    addons: [{ name: "Bacon", price: 10, available: true }],
    neighborhoods: [{ name: "Centro", fee: 7, active: true }],
  };

  it("troca 'R$ 1,00' pelo preço do cardápio (sabor + borda + adicional + taxa)", () => {
    const r = repriceWhatsAppOrder(
      {
        deliveryType: "delivery",
        neighborhood: "centro",
        items: [
          {
            id: "a",
            name: "Calabresa (Borda de Catupiry)",
            category: "salgadas",
            size: "grande",
            qty: 2,
            price: 1,
            adicionais: [{ name: "Bacon", price: 0 }],
          },
          {
            id: "b",
            name: "Meia Calabresa / Meia Portuguesa",
            category: "meia-a-meia",
            size: "grande",
            qty: 1,
            price: 1,
          },
        ],
      },
      catalog,
    );
    expect(r.items[0].price).toBe(92); // 60 + 22 + 10
    expect(r.items[1].price).toBe(70); // meia: o sabor mais caro
    expect(r.deliveryFee).toBe(7);
    expect(r.total).toBe(2 * 92 + 70 + 7);
    expect(r.unverified).toEqual([]);
  });

  it("sabor ou bairro fora do cadastro fica marcado para conferir", () => {
    const r = repriceWhatsAppOrder(
      {
        deliveryType: "delivery",
        neighborhood: "Bairro Falso",
        items: [
          {
            id: "a",
            name: "Pizza Inventada",
            category: "salgadas",
            size: "grande",
            qty: 1,
            price: 1,
          },
        ],
      },
      catalog,
    );
    expect(r.unverified).toHaveLength(2);
    expect(r.deliveryFee).toBe(0);
  });
});

describe("achado 15 — código morto e regras no baseline", () => {
  const baseline = readFileSync(
    resolve(process.cwd(), "supabase/baseline/20261126_schema_completo.sql"),
    "utf8",
  );
  it("número do pedido único e vindo do banco; funções sem uso removidas", () => {
    expect(baseline).toMatch(/CREATE UNIQUE INDEX idx_orders_order_number/);
    expect(baseline).toMatch(
      /order_number integer DEFAULT nextval\('public\.orders_order_number_seq'/,
    );
    expect(baseline).not.toMatch(/get_next_order_number|get_coupon_customer_uses/);
  });
  it("preço do item tem que bater com o cardápio (nem menos nem mais)", () => {
    expect(baseline).toMatch(/IF abs\(v_price - \(v_floor \+ v_extra\)\) > 0\.01 THEN/);
  });
  it("cancelar ou excluir pedido devolve o uso do cupom ao limite total", () => {
    expect(baseline).toMatch(/UPDATE public\.coupons SET uses_count = uses_count - 1/);
    expect(baseline).toMatch(/trg_coupon_release_on_delete BEFORE DELETE ON public\.orders/);
  });
  it("site_media é juntado no banco (dois aparelhos não se desfazem)", () => {
    expect(baseline).toMatch(/NEW\.site_media := OLD\.site_media \|\| NEW\.site_media/);
  });
});

describe("achado 8 — segredo do robô só no cabeçalho", () => {
  it("segredo certo na URL (?token=) é recusado: URL fica gravada em logs", async () => {
    const env = { ...process.env };
    process.env.WHATSAPP_WEBHOOK_SECRET = "segredo-de-teste";
    process.env.SUPABASE_SERVICE_ROLE_KEY = "chave-falsa";
    process.env.VITE_SUPABASE_URL = "https://exemplo.invalid";
    const { handleWhatsAppWebhook } = await import("@/server");
    const res = await handleWhatsAppWebhook(
      new Request("https://x.test/api/webhook/whatsapp?token=segredo-de-teste", {
        method: "POST",
        body: JSON.stringify({ text: "1x Calabresa Grande" }),
      }),
    );
    expect(res.status).toBe(401);
    process.env = env;
  });
});

describe("revisão cruzada nº 2 — telefone com zero na frente não vira outro cliente", () => {
  it("normaliza igual ao banco (zeros de discagem e +55 saem)", async () => {
    const { normalizeBrPhone, isValidBrPhone } = await import("@/lib/core/format");
    for (const tel of [
      "(12) 98123-4567",
      "012 98123-4567",
      "0012981234567",
      "+55 012 98123-4567",
    ]) {
      expect(normalizeBrPhone(tel)).toBe("12981234567");
    }
    expect(isValidBrPhone("(12) 98123-4567")).toBe(true);
    expect(isValidBrPhone("12 98123-45670")).toBe(false); // 12 dígitos: não é telefone do Brasil
    expect(isValidBrPhone("0 98123-4567")).toBe(false); // sem DDD
  });
});

describe("revisão cruzada nº 2 — visitante só lê (privilégio mínimo)", () => {
  it("baseline não dá INSERT/UPDATE/DELETE nem TRUNCATE ao visitante", () => {
    const sql = readFileSync(
      resolve(process.cwd(), "supabase/baseline/20261126_schema_completo.sql"),
      "utf8",
    );
    expect(sql).not.toMatch(/GRANT [^;]*(INSERT|UPDATE|DELETE)[^;]*TO anon[,;]/);
    expect(sql).toMatch(
      /REVOKE TRUNCATE, REFERENCES, TRIGGER ON ALL TABLES IN SCHEMA public FROM anon, authenticated;/,
    );
    expect(sql).toMatch(
      /REVOKE ALL ON SEQUENCE public\.orders_order_number_seq FROM anon, authenticated;/,
    );
    expect(sql).toMatch(/SET DEFAULT public\.next_order_number\(\)/);
  });
});

describe("revisão cruzada nº 2 (Gemini) — acerto e fechamento de caixa", () => {
  it("sem entrega no período não paga diária", async () => {
    const { calculateMotoboySettlement } = await import("@/lib/commerce/pricing");
    const r = calculateMotoboySettlement({
      orders: [],
      selectedCourier: "João",
      courierRates: {},
      fallbackCourierConfig: { dailyRate: 40, rateMode: "fee" },
    });
    expect(r.daysWorked).toBe(0);
    expect(r.totalPayableToCourier).toBe(0);
  });

  it("fechamento inclui motoboy removido e usa a regra de repasse dele", async () => {
    const { computeClosingSummary } = await import("@/components/admin/analytics/metrics");
    const s = computeClosingSummary(
      [order({ courier: "Carlos (Ex)", deliveryType: "delivery", deliveryFee: 15 })],
      60,
      ["João"],
      { "Carlos (Ex)": { rateMode: "fixed", perTripRate: 7 } },
    );
    expect(s.courierStats.find((c) => c.name === "Carlos (Ex)")?.fees).toBe(7);
  });
});

describe("revisão cruzada nº 2 (Gemini) — pedido manual com combo/bebida", () => {
  it("produto sem broto/grande usa tamanho único e o preço dele (não R$ 60 fixo)", async () => {
    const { catalogPrice } = await import("@/components/admin/pedidos/shared");
    expect(
      catalogPrice({
        id: "c",
        name: "Combo",
        category: "combos",
        broto: null,
        grande: null,
        price: 67,
      }),
    ).toEqual({ size: "unica", price: 67 });
    expect(
      catalogPrice(
        { id: "p", name: "Calabresa", category: "salgadas", broto: 36, grande: 60, price: 60 },
        "broto",
      ),
    ).toEqual({ size: "broto", price: 36 });
  });

  it("histórico não perde pedido com o mesmo horário da emenda e some com o excluído", () => {
    const t = "2026-11-26T22:00:00.000Z";
    const live = [order({ id: "a", createdAt: t })];
    const history = [order({ id: "a", createdAt: t }), order({ id: "b", createdAt: t })];
    expect(mergeLiveWithHistory(live, history, null).map((o) => o.id)).toEqual(["a", "b"]);
  });
});

describe("revisão cruzada nº 2 (Gemini) — robô do WhatsApp", () => {
  const catalog = {
    products: [
      { id: "1", name: "Calabresa", broto: 36, grande: 60, price: null },
      { id: "2", name: "Fanta Laranja 2L", broto: null, grande: null, price: 14 },
      { id: "3", name: "Portuguesa", broto: 40, grande: 70, price: null },
    ],
    pausedProductIds: ["3"],
    crusts: [{ name: "Borda de Catupiry", broto: 15, grande: 22 }],
    addons: [{ name: "Bacon", price: 10, available: true }],
    neighborhoods: [{ name: "Massaguaçu", fee: 15, active: true }],
  };
  const item = (name: string, size = "grande") => ({
    id: name,
    name,
    category: "salgadas",
    size,
    qty: 1,
    price: 1,
  });

  it("bebida/combo lido como 'grande' usa o preço único (não fica R$ 1,00)", () => {
    const r = repriceWhatsAppOrder(
      { deliveryType: "pickup", items: [item("Fanta Laranja 2L")] },
      catalog,
    );
    expect(r.items[0].price).toBe(14);
  });

  it("'(Bacon)' no nome é cobrado; texto desconhecido entre parênteses vai para conferência", () => {
    const r = repriceWhatsAppOrder(
      { deliveryType: "pickup", items: [item("Calabresa (Bacon)"), item("Calabresa (Ouro)")] },
      catalog,
    );
    expect(r.items[0].price).toBe(70);
    expect(r.unverified).toEqual(["Calabresa (Ouro)"]);
  });

  it("'Borda de ' vazio não vira a primeira borda do cardápio", () => {
    const r = repriceWhatsAppOrder(
      {
        deliveryType: "pickup",
        items: [{ ...item("Calabresa"), adicionais: [{ name: "Borda de ", price: 0 }] }],
      },
      catalog,
    );
    expect(r.unverified).toHaveLength(1);
  });

  it("retirada com endereço na mensagem e produto pausado ficam marcados para conferir", () => {
    const r = repriceWhatsAppOrder(
      {
        deliveryType: "pickup",
        address: "Rua A, 1",
        neighborhood: "Massaguaçu",
        items: [item("Portuguesa")],
      },
      catalog,
    );
    expect(r.unverified).toHaveLength(2);
  });
});

describe("revisão cruzada nº 2 (Gemini) — item malformado não derruba o painel", () => {
  it("'adicionais' em texto e nome que não é texto viram valores seguros", async () => {
    const { mapSupabaseRowToOrder } = await import("@/lib/orders");
    const o = mapSupabaseRowToOrder({
      id: "ord_x",
      items: [
        { name: { html: "<b>x</b>" }, qty: "2", price: "60", adicionais: "Bacon extra grátis" },
        "lixo",
      ],
    });
    expect(o.items[0].adicionais).toBeUndefined();
    expect(typeof o.items[0].name).toBe("string");
    expect(o.items[0].qty).toBe(2);
    expect(o.items[1].name).toBe("Item");
  });
});

describe("revisão cruzada nº 2, conferência (Gemini) — correções das correções", () => {
  it("nome de item que não é texto nem número não derruba o painel; NaN vira 0", async () => {
    const { mapSupabaseRowToOrder } = await import("@/lib/orders");
    const o = mapSupabaseRowToOrder({
      id: "ord_crash",
      total: "abc",
      order_number: "abc",
      items: [{ name: { toString: null }, qty: "Infinity", price: "abc" }],
    });
    expect(o.items[0].name).toBe("Item");
    expect(o.items[0].qty).toBe(0);
    expect(o.items[0].price).toBe(0);
    expect(o.total).toBe(0);
    expect(o.orderNumber).toBe(1000);
  });

  it("robô: 'balcão' na observação com endereço no texto vira aviso de conferir", async () => {
    const { parseWhatsAppOrderText } = await import("@/lib/orders");
    const neighborhoods = [{ name: "Massaguaçu", fee: 15, active: true }];
    const parsed = parseWhatsAppOrderText(
      "1x Calabresa (Grande) — R$ 60,00\nEntregar na Rua das Flores, 50, Massaguaçu\nObs: NÃO quero retirada no balcao",
      { neighborhoods },
    );
    const r = repriceWhatsAppOrder(
      {
        items: parsed.items,
        deliveryType: parsed.deliveryType,
        neighborhood: parsed.neighborhood,
        address: parsed.address,
      },
      {
        products: [{ name: "Calabresa", broto: 36, grande: 60, price: null }],
        crusts: [],
        addons: [],
        neighborhoods,
      },
    );
    expect(r.unverified.some((u) => u.includes("retirada"))).toBe(true);
  });

  it("robô: borda em bebida não é cobrada e 'Borda de are' não casa Muçarela", () => {
    const catalog = {
      products: [
        { name: "Coca-Cola 2L", broto: null, grande: null, price: 16 },
        { name: "Calabresa", broto: 36, grande: 60, price: null },
      ],
      crusts: [{ name: "Borda de Muçarela", broto: 13, grande: 19 }],
      addons: [],
      neighborhoods: [],
    };
    const bebida = repriceWhatsAppOrder(
      {
        deliveryType: "pickup",
        items: [
          {
            id: "a",
            name: "Coca-Cola 2L (Borda de Muçarela)",
            category: "bebidas",
            size: "unica",
            qty: 1,
            price: 1,
          },
        ],
      },
      catalog,
    );
    expect(bebida.items[0].price).toBe(16);
    const are = repriceWhatsAppOrder(
      {
        deliveryType: "pickup",
        items: [
          {
            id: "b",
            name: "Calabresa",
            category: "salgadas",
            size: "grande",
            qty: 1,
            price: 1,
            adicionais: [{ name: "Borda de are", price: 0 }],
          },
        ],
      },
      catalog,
    );
    expect(are.items[0].price).toBe(60); // sabor cobrado; a "borda" desconhecida vai para conferência
    expect(are.unverified).toEqual(["Calabresa"]);
  });

  it("acerto: data inválida não vira dia de diária", async () => {
    const { calculateMotoboySettlement } = await import("@/lib/commerce/pricing");
    const r = calculateMotoboySettlement({
      orders: [
        {
          id: "a",
          total: 50,
          deliveryFee: 5,
          courier: "João",
          createdAt: "2026-11-20T22:00:00-03:00",
        },
        { id: "b", total: 50, deliveryFee: 5, courier: "João", createdAt: "data-invalida" },
      ],
      selectedCourier: "João",
      courierRates: {},
      fallbackCourierConfig: { dailyRate: 40, rateMode: "fee" },
    });
    expect(r.daysWorked).toBe(1);
  });
});

describe("pendências de 27/11 — acerto, robô e histórico", () => {
  it("'Todos os motoboys' soma a diária de cada um pelos dias em que entregou", async () => {
    const { calculateMotoboySettlement } = await import("@/lib/commerce/pricing");
    const r = calculateMotoboySettlement({
      orders: [
        {
          id: "1",
          total: 50,
          deliveryFee: 5,
          courier: "João",
          createdAt: "2026-11-20T22:00:00-03:00",
        },
        {
          id: "2",
          total: 50,
          deliveryFee: 5,
          courier: "João",
          createdAt: "2026-11-21T22:00:00-03:00",
        },
        {
          id: "3",
          total: 50,
          deliveryFee: 5,
          courier: "Carlos",
          createdAt: "2026-11-21T23:00:00-03:00",
        },
      ],
      selectedCourier: "Todos",
      courierRates: { João: { dailyRate: 50, rateMode: "fee" } }, // Carlos sem configuração: R$ 40
      fallbackCourierConfig: { dailyRate: 0, rateMode: "fee" },
    });
    expect(r.dailyRate).toBe(2 * 50 + 1 * 40);
  });

  it("robô aplica a promoção do dia como o banco", () => {
    const r = repriceWhatsAppOrder(
      {
        deliveryType: "pickup",
        items: [
          { id: "a", name: "Calabresa", category: "salgadas", size: "grande", qty: 1, price: 60 },
        ],
      },
      {
        products: [{ id: "p1", name: "Calabresa", broto: 36, grande: 60, price: null }],
        dayPromos: { p1: { days: [5], discountPercent: 10 } },
        dow: 5,
        crusts: [],
        addons: [],
        neighborhoods: [],
      },
    );
    expect(r.items[0].price).toBe(54);
  });

  it("pedido antigo alterado em outro aparelho aparece atualizado no histórico carregado", async () => {
    const { rememberRemoteOrderUpdate } = await import("@/lib/orders");
    const antigo = order({
      id: "ord_antigo",
      createdAt: "2026-10-01T22:00:00Z",
      status: "recebido",
    });
    rememberRemoteOrderUpdate({ ...antigo, status: "entregue", courier: "João" });
    const merged = mergeLiveWithHistory(
      [order({ id: "novo", createdAt: "2026-11-26T22:00:00Z" })],
      [antigo],
      null,
    );
    expect(merged.find((o) => o.id === "ord_antigo")).toMatchObject({
      status: "entregue",
      courier: "João",
    });
  });
});
