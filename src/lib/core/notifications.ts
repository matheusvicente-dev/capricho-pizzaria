// ============================================================================
// Sistema de Notificações Push Nativas + Automação WhatsApp via Webhook
// Compatível com Evolution API, Z-API, n8n, Make e Webhooks personalizados
// ============================================================================

import type { OrderRecord, OrderStatus } from "@/lib/orders";

export interface WhatsAppWebhookConfig {
  enabled: boolean;
  webhookUrl: string; // URL do Webhook (n8n, Make, Evolution API, Z-API)
  apiToken?: string; // Token/Apikey opcional no header
  autoSendOnStatusChange: boolean; // Dispara automaticamente ao avançar status na cozinha
}

export interface WebhookSettingsInput {
  webhook_enabled?: boolean | null;
  webhook_url?: string | null;
  webhook_token?: string | null;
  webhook_auto_status?: boolean | null;
}

const WEBHOOK_STORAGE_KEY = "capricho_whatsapp_webhook_v1";

export function getWebhookConfig(settings?: WebhookSettingsInput | null): WhatsAppWebhookConfig {
  if (settings && typeof settings.webhook_enabled === "boolean") {
    return {
      enabled: settings.webhook_enabled,
      webhookUrl: settings.webhook_url || "",
      apiToken: settings.webhook_token || "",
      autoSendOnStatusChange: Boolean(settings.webhook_auto_status ?? true),
    };
  }

  if (typeof window !== "undefined") {
    try {
      const raw = localStorage.getItem(WEBHOOK_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          enabled: Boolean(parsed.enabled),
          webhookUrl: parsed.webhookUrl || "",
          apiToken: parsed.apiToken || "",
          autoSendOnStatusChange: Boolean(parsed.autoSendOnStatusChange ?? true),
        };
      }
    } catch {
      // ignora
    }
  }

  return {
    enabled: false,
    webhookUrl: "",
    apiToken: "",
    autoSendOnStatusChange: true,
  };
}

export function saveWebhookConfig(config: WhatsAppWebhookConfig): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(WEBHOOK_STORAGE_KEY, JSON.stringify(config));
    window.dispatchEvent(new CustomEvent("capricho_webhook_updated"));
  } catch {
    // ignora
  }
}

// ============================================================================
// 1. Notificações Push Nativas (Desktop / Android / macOS)
// ============================================================================

export function isPushNotificationSupported(): boolean {
  return typeof window !== "undefined" && "Notification" in window;
}

export function getPushPermissionStatus(): NotificationPermission | "unsupported" {
  if (!isPushNotificationSupported()) return "unsupported";
  return Notification.permission;
}

export async function requestPushNotificationPermission(): Promise<boolean> {
  if (!isPushNotificationSupported()) return false;
  if (Notification.permission === "granted") return true;
  try {
    const result = await Notification.requestPermission();
    return result === "granted";
  } catch {
    return false;
  }
}

export function sendNativePushNotification(
  title: string,
  body: string,
  options?: { tag?: string; url?: string },
): void {
  if (!isPushNotificationSupported()) return;
  if (Notification.permission !== "granted") return;

  try {
    const notif = new Notification(title, {
      body,
      icon: "/favicon.png",
      badge: "/favicon.png",
      tag: options?.tag || `capricho-${Date.now()}`,
    });

    notif.onclick = () => {
      window.focus();
      if (options?.url) {
        window.location.href = options.url;
      }
      notif.close();
    };
  } catch (e) {
    console.warn("Aviso ao exibir Notificação Push:", e);
  }
}

// ============================================================================
// 2. Disparo Automatizado de Mensagens WhatsApp via Webhook
// ============================================================================

export interface WebhookDispatchPayload {
  event: "order.created" | "order.status_updated" | "webhook.test";
  timestamp: string;
  orderNumber: number;
  status: OrderStatus;
  customerName: string;
  customerPhone: string; // Formato DDI+DDD+Numero (ex: 5512997739886)
  message: string;
  trackingUrl: string;
  order: OrderRecord;
}

export async function triggerWhatsAppWebhook(
  order: OrderRecord,
  status: OrderStatus,
  formattedMessage: string,
  event: "order.created" | "order.status_updated" | "webhook.test" = "order.status_updated",
): Promise<{ sent: boolean; error?: string }> {
  const config = getWebhookConfig();
  if (!config.enabled || !config.webhookUrl.trim()) {
    return { sent: false, error: "Webhook não ativado" };
  }

  const cleanDigits = (order.customerPhone || "").replace(/\D/g, "");
  const formattedPhone = cleanDigits
    ? cleanDigits.startsWith("55")
      ? cleanDigits
      : `55${cleanDigits}`
    : "";

  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const trackingUrl = origin ? `${origin}/pedido/${order.id}` : "";

  const payload: WebhookDispatchPayload = {
    event,
    timestamp: new Date().toISOString(),
    orderNumber: order.orderNumber,
    status,
    customerName: order.customerName || "Cliente",
    customerPhone: formattedPhone,
    message: formattedMessage,
    trackingUrl,
    order,
  };

  // Compatibilidade simultânea: envia campos para n8n/Make E também number/text para Evolution API / Z-API
  const universalBody = {
    ...payload,
    number: formattedPhone,
    phone: formattedPhone,
    text: formattedMessage,
  };

  try {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };
    if (config.apiToken?.trim()) {
      headers["Authorization"] = `Bearer ${config.apiToken.trim()}`;
      headers["apikey"] = config.apiToken.trim();
    }

    const res = await fetch(config.webhookUrl.trim(), {
      method: "POST",
      headers,
      body: JSON.stringify(universalBody),
    });

    if (!res.ok) {
      return { sent: false, error: `HTTP ${res.status}` };
    }
    return { sent: true };
  } catch (e: unknown) {
    const errorMessage = e instanceof Error ? e.message : "Falha de rede no Webhook";
    return { sent: false, error: errorMessage };
  }
}
