import "./lib/errors/error-capture";

import { consumeLastCapturedError } from "./lib/errors/error-capture";
import { renderErrorPage } from "./lib/errors/error-page";
import { parseWhatsAppOrderText, mapOrderToSupabaseRow, type OrderRecord } from "./lib/orders";
import { repriceWhatsAppOrder, type WhatsAppPriceCatalog } from "./lib/orders/orders-whatsapp";
import { SECURITY_CSP } from "./lib/core/security";
import { createHash, randomUUID, timingSafeEqual } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

const MAX_WEBHOOK_BODY_BYTES = 64 * 1024;

interface WhatsAppWebhookBody {
  text?: string | { message?: string };
  message?: string;
  body?: string;
  phone?: string;
  senderPhone?: string;
  senderName?: string;
  customerName?: string;
  data?: {
    pushName?: string;
    key?: { remoteJid?: string };
    message?: {
      conversation?: string;
      extendedTextMessage?: { text?: string };
    };
  };
}

export async function handleWhatsAppWebhook(request: Request): Promise<Response> {
  if (request.method === "GET") {
    return new Response(
      JSON.stringify({
        ok: true,
        service: "Pizzaria Capricho — WhatsApp Automated Webhook",
        status: "online",
        supportedProviders: ["Evolution API", "Z-API", "n8n", "Make", "Custom JSON"],
      }),
      { status: 200, headers: { "content-type": "application/json; charset=utf-8" } },
    );
  }

  if (request.method !== "POST") {
    return new Response(JSON.stringify({ ok: false, error: "Method Not Allowed" }), {
      status: 405,
      headers: { "content-type": "application/json; charset=utf-8" },
    });
  }

  // Sem segredo configurado na Vercel o webhook fica desligado (ninguém cria pedido por aqui).
  const secret = process.env.WHATSAPP_WEBHOOK_SECRET;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const supabaseUrl = process.env.VITE_SUPABASE_URL;
  if (!secret || !serviceKey || !supabaseUrl) {
    return new Response(JSON.stringify({ ok: false, error: "Webhook desativado." }), {
      status: 503,
      headers: { "content-type": "application/json; charset=utf-8" },
    });
  }
  // Segredo só no cabeçalho: na URL (?token=) ele fica gravado em logs de acesso
  const provided = request.headers.get("x-webhook-secret") || "";
  const digest = (v: string) => createHash("sha256").update(v).digest();
  if (!timingSafeEqual(digest(provided), digest(secret))) {
    return new Response(JSON.stringify({ ok: false, error: "Não autorizado." }), {
      status: 401,
      headers: { "content-type": "application/json; charset=utf-8" },
    });
  }
  // Chave de serviço só existe no servidor; a integração já provou quem é com o segredo.
  const supabase = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false } });

  try {
    const contentLengthHeader = request.headers.get("content-length");
    if (contentLengthHeader && Number(contentLengthHeader) > MAX_WEBHOOK_BODY_BYTES) {
      return new Response(JSON.stringify({ ok: false, error: "Payload muito grande." }), {
        status: 413,
        headers: { "content-type": "application/json; charset=utf-8" },
      });
    }
    const rawBody = await request.text();
    if (Buffer.byteLength(rawBody, "utf8") > MAX_WEBHOOK_BODY_BYTES) {
      return new Response(JSON.stringify({ ok: false, error: "Payload muito grande." }), {
        status: 413,
        headers: { "content-type": "application/json; charset=utf-8" },
      });
    }
    const body = JSON.parse(rawBody) as WhatsAppWebhookBody;

    // Extrai texto de múltiplos formatos (Evolution API, Z-API, n8n, genérico)
    const rawText: string =
      (typeof body?.text === "object" ? body.text?.message : body?.text) ||
      body?.message ||
      body?.data?.message?.conversation ||
      body?.data?.message?.extendedTextMessage?.text ||
      body?.body ||
      "";

    if (!rawText || typeof rawText !== "string" || rawText.trim().length < 5) {
      return new Response(
        JSON.stringify({ ok: false, ignored: true, reason: "Mensagem vazia ou muito curta." }),
        { status: 200, headers: { "content-type": "application/json; charset=utf-8" } },
      );
    }

    // Pedido feito pelo site já está gravado; a mensagem no WhatsApp é só a cópia dele.
    if (rawText.includes("/pedido/ord_")) {
      return new Response(
        JSON.stringify({ ok: true, ignored: true, reason: "Pedido do site já registrado." }),
        { status: 200, headers: { "content-type": "application/json; charset=utf-8" } },
      );
    }

    const asText = (v: unknown) => (typeof v === "string" ? v : "");
    const jid = asText(body?.data?.key?.remoteJid);
    // grupo (@g.us) não é o telefone de quem pediu
    const senderPhone = (
      asText(body?.phone) ||
      asText(body?.senderPhone) ||
      (jid.endsWith("@s.whatsapp.net") ? jid.replace("@s.whatsapp.net", "") : "")
    ).trim();

    const senderName: string = body?.senderName || body?.customerName || body?.data?.pushName || "";

    // Cardápio do banco: preços, bordas, adicionais e bairros de verdade (não os da mensagem)
    const [products, crusts, addons, neighborhoods, ops] = await Promise.all([
      supabase.from("products").select("id, name, category, broto, grande, price"),
      supabase.from("crusts").select("name, broto, grande"),
      supabase.from("addons").select("name, price, available"),
      supabase.from("delivery_neighborhoods").select("name, fee, active"),
      supabase
        .from("store_ops_public")
        .select("paused_product_ids, day_promos")
        .eq("id", 1)
        .maybeSingle(),
    ]);
    const catalogError =
      products.error || crusts.error || addons.error || neighborhoods.error || ops.error;
    if (catalogError) {
      return new Response(JSON.stringify({ ok: false, error: "Cardápio indisponível." }), {
        status: 503,
        headers: { "content-type": "application/json; charset=utf-8" },
      });
    }

    const parsed = parseWhatsAppOrderText(rawText, {
      products: products.data ?? [],
      neighborhoods: (neighborhoods.data ?? []).filter((n) => n.active !== false),
    });
    // Sem item reconhecido o leitor devolve uma "Calabresa" de exemplo: isso não é pedido
    const recognized = parsed?.items.filter((i) => !i.obs?.startsWith("Revisar sabores"));
    if (!parsed || !recognized || recognized.length === 0) {
      return new Response(
        JSON.stringify({
          ok: false,
          ignored: true,
          reason: "Nenhum item do cardápio identificado na mensagem.",
        }),
        { status: 200, headers: { "content-type": "application/json; charset=utf-8" } },
      );
    }

    const priced = repriceWhatsAppOrder(
      {
        items: recognized,
        deliveryType: parsed.deliveryType,
        neighborhood: parsed.neighborhood,
        address: parsed.address,
      },
      {
        pausedProductIds: ((ops.data?.paused_product_ids as unknown[] | null) ?? []).map(String),
        dayPromos: (ops.data?.day_promos ?? {}) as WhatsAppPriceCatalog["dayPromos"],
        // dia da semana em São Paulo (o banco usa o mesmo fuso para a promoção do dia)
        dow: new Date(
          new Date().toLocaleString("en-US", { timeZone: "America/Sao_Paulo" }),
        ).getDay(),
        products: products.data ?? [],
        crusts: crusts.data ?? [],
        addons: addons.data ?? [],
        neighborhoods: neighborhoods.data ?? [],
      },
    );
    const warnings = [
      "⚠️ CONFERIR PREÇOS — pedido criado pelo robô do WhatsApp; valores recalculados pelo cardápio",
      priced.unverified.length > 0 ? `não conferido: ${priced.unverified.join(", ")}` : "",
      parsed.couponCode ? `cliente citou o cupom ${parsed.couponCode} (não aplicado)` : "",
      senderPhone ? "" : "telefone tirado do texto da mensagem (confirme com o cliente)",
    ].filter(Boolean);

    const newOrder: OrderRecord = {
      id: `ord_${randomUUID().replace(/-/g, "")}`,
      orderNumber: 0, // o banco dá o número
      createdAt: new Date().toISOString(),
      customerName:
        parsed.customerName !== "Cliente WhatsApp"
          ? parsed.customerName
          : senderName || "Cliente WhatsApp",
      // o número de quem mandou vem do provedor; o escrito no texto pode ser de outra pessoa
      customerPhone: senderPhone || parsed.customerPhone || undefined,
      deliveryType: parsed.deliveryType,
      address: parsed.address || undefined,
      neighborhood: parsed.neighborhood || undefined,
      deliveryFee: priced.deliveryFee,
      subtotal: priced.subtotal,
      total: priced.total,
      paymentMethod: parsed.paymentMethod,
      changeFor: parsed.changeFor || undefined,
      items: priced.items,
      status: "recebido",
      notes: warnings.join(" · ").slice(0, 1000),
      rawMessage: rawText.trim(),
    };

    const row: Partial<ReturnType<typeof mapOrderToSupabaseRow>> = mapOrderToSupabaseRow(newOrder);
    delete row.order_number;
    delete row.created_at;
    const { data: saved, error } = await supabase
      .from("orders")
      .insert(row)
      .select("order_number")
      .single();
    if (error || !saved) {
      return new Response(
        JSON.stringify({ ok: false, error: error?.message || "Falha ao gravar." }),
        {
          status: 500,
          headers: { "content-type": "application/json; charset=utf-8" },
        },
      );
    }

    return new Response(
      JSON.stringify({
        ok: true,
        orderId: newOrder.id,
        orderNumber: saved.order_number,
        total: newOrder.total,
        itemsCount: newOrder.items.length,
        needsReview: true,
      }),
      { status: 200, headers: { "content-type": "application/json; charset=utf-8" } },
    );
  } catch (err: unknown) {
    const errorMessage = err instanceof Error ? err.message : "Erro ao processar webhook";
    return new Response(JSON.stringify({ ok: false, error: errorMessage }), {
      status: 400,
      headers: { "content-type": "application/json; charset=utf-8" },
    });
  }
}

type ServerEntry = {
  fetch: (request: Request, env: unknown, ctx: unknown) => Promise<Response> | Response;
};

let serverEntryPromise: Promise<ServerEntry> | undefined;

async function getServerEntry(): Promise<ServerEntry> {
  if (!serverEntryPromise) {
    serverEntryPromise = import("@tanstack/react-start/server-entry").then(
      (m) => (m.default ?? m) as ServerEntry,
    );
  }
  return serverEntryPromise;
}

// h3 swallows in-handler throws into a normal 500 Response with body
// {"unhandled":true,"message":"HTTPError"} — try/catch alone never fires for those.
async function normalizeCatastrophicSsrResponse(response: Response): Promise<Response> {
  if (response.status < 500) return response;
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) return response;

  const body = await response.clone().text();
  if (!isH3SwallowedErrorBody(body)) return response;

  console.error(consumeLastCapturedError() ?? new Error(`h3 swallowed SSR error: ${body}`));
  return new Response(renderErrorPage(), {
    status: 500,
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}

function isH3SwallowedErrorBody(body: string): boolean {
  try {
    const payload = JSON.parse(body) as { unhandled?: unknown; message?: unknown };
    return payload.unhandled === true && payload.message === "HTTPError";
  } catch {
    return false;
  }
}

export function addSecurityHeaders(response: Response): Response {
  const newHeaders = new Headers(response.headers);
  newHeaders.set("Strict-Transport-Security", "max-age=63072000; includeSubDomains");
  newHeaders.set("X-Content-Type-Options", "nosniff");
  newHeaders.set("X-Frame-Options", "SAMEORIGIN");
  newHeaders.set("Referrer-Policy", "strict-origin-when-cross-origin");
  newHeaders.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  newHeaders.set("Content-Security-Policy", SECURITY_CSP);
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers: newHeaders,
  });
}

export default {
  async fetch(request: Request, env: unknown, ctx: unknown) {
    try {
      const url = new URL(request.url);
      if (url.pathname === "/api/webhook/whatsapp" || url.pathname === "/api/webhook/whatsapp/") {
        const webhookResponse = await handleWhatsAppWebhook(request);
        return addSecurityHeaders(webhookResponse);
      }

      const handler = await getServerEntry();
      const response = await handler.fetch(request, env, ctx);
      const normalized = await normalizeCatastrophicSsrResponse(response);
      return addSecurityHeaders(normalized);
    } catch (error) {
      console.error(error);
      const errorResponse = new Response(renderErrorPage(), {
        status: 500,
        headers: { "content-type": "text/html; charset=utf-8" },
      });
      return addSecurityHeaders(errorResponse);
    }
  },
};
