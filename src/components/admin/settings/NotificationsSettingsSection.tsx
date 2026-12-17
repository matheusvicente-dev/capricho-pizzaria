import { Bell, Webhook } from "lucide-react";
import { toast } from "sonner";
import {
  getPushPermissionStatus,
  requestPushNotificationPermission,
  sendNativePushNotification,
  type WhatsAppWebhookConfig,
} from "@/lib/core/notifications";

interface NotificationsSettingsSectionProps {
  pushStatus: string;
  onPushStatusChange: (status: string) => void;
  webhookConfig: WhatsAppWebhookConfig;
  onUpdateWebhook: (patch: Partial<WhatsAppWebhookConfig>) => void;
}

export function NotificationsSettingsSection({
  pushStatus,
  onPushStatusChange,
  webhookConfig,
  onUpdateWebhook,
}: NotificationsSettingsSectionProps) {
  const handleEnablePush = async () => {
    const res = await requestPushNotificationPermission();
    onPushStatusChange(getPushPermissionStatus());
    if (res) {
      toast.success("Notificações Push ativadas com sucesso!");
      sendNativePushNotification(
        "🍕 Notificações Ativadas!",
        "Você receberá alertas sempre que novos pedidos chegarem.",
      );
    } else {
      toast.warning("Permissão não concedida. Habilite nas configurações do seu navegador.");
    }
  };

  return (
    <div className="p-6 bg-gray-950 rounded-2xl border border-gray-800 space-y-6">
      <div className="flex items-center gap-2.5 border-b border-gray-800 pb-3">
        <Bell className="text-blue-400" size={20} />
        <div>
          <h3 className="text-base font-bold text-white">
            Notificações Push & Webhook do WhatsApp
          </h3>
          <p className="text-xs text-gray-400">
            Configure alertas sonoros em segundo plano e disparo de status via webhook externo (n8n,
            Evolution, Z-API).
          </p>
        </div>
      </div>

      {/* Push Notifications */}
      <div className="p-4 bg-gray-900 rounded-xl border border-gray-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h4 className="text-sm font-bold text-white flex items-center gap-2">
            <Bell size={16} className="text-blue-400" /> Notificações Push do Navegador
          </h4>
          <p className="text-xs text-gray-400 mt-1">
            Receba avisos instantâneos mesmo com a aba da pizzaria minimizada.
          </p>
          <span className="text-[10px] font-mono mt-1.5 inline-block text-gray-400">
            Status atual:{" "}
            <strong className={pushStatus === "granted" ? "text-green-400" : "text-amber-400"}>
              {pushStatus === "granted"
                ? "Permitido ✅"
                : pushStatus === "denied"
                  ? "Bloqueado no navegador ❌"
                  : "Pendente de autorização ⚠️"}
            </strong>
          </span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleEnablePush}
            className="px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-colors cursor-pointer"
          >
            {pushStatus === "granted" ? "Testar Notificação" : "Ativar Notificações"}
          </button>
        </div>
      </div>

      {/* Webhook do WhatsApp */}
      <div className="p-4 bg-gray-900 rounded-xl border border-gray-800 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-green-500/10 text-green-400 border border-green-500/20">
              <Webhook size={18} />
            </div>
            <div>
              <h4 className="text-sm font-bold text-white">
                Disparo Automático via Webhook (n8n / Evolution / Z-API)
              </h4>
              <p className="text-xs text-gray-400">
                Envia atualizações de status diretamente ao WhatsApp do cliente conforme a produção
                avança.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onUpdateWebhook({ enabled: !webhookConfig.enabled })}
            className={`relative inline-flex h-7 w-12 items-center rounded-full transition-colors cursor-pointer ${
              webhookConfig.enabled ? "bg-green-500" : "bg-gray-700"
            }`}
          >
            <span
              className={`inline-block h-5 w-5 transform rounded-full bg-white transition-transform ${
                webhookConfig.enabled ? "translate-x-6" : "translate-x-1"
              }`}
            />
          </button>
        </div>

        {webhookConfig.enabled && (
          <div className="pt-4 border-t border-gray-800 space-y-3">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1.5">
                URL do Webhook de Saída
              </label>
              <input
                type="url"
                value={webhookConfig.webhookUrl}
                onChange={(e) => onUpdateWebhook({ webhookUrl: e.target.value })}
                placeholder="Ex: https://seu-n8n.com/webhook/capricho-whatsapp ou https://api.z-api.io/..."
                className="w-full bg-gray-950 border border-gray-800 rounded-lg px-3.5 py-2 text-white text-sm focus:outline-none focus:border-green-500 font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1.5">
                API Key / Bearer Token (Opcional)
              </label>
              <input
                type="password"
                value={webhookConfig.apiToken || ""}
                onChange={(e) => onUpdateWebhook({ apiToken: e.target.value })}
                placeholder="Token de autenticação da sua API"
                className="w-full bg-gray-950 border border-gray-800 rounded-lg px-3.5 py-2 text-white text-sm focus:outline-none focus:border-green-500 font-mono"
              />
            </div>
            <div className="flex items-end">
              <label className="flex items-center gap-2.5 cursor-pointer bg-gray-950 border border-gray-800 rounded-lg px-3.5 py-2.5 w-full">
                <input
                  type="checkbox"
                  checked={webhookConfig.autoSendOnStatusChange}
                  onChange={(e) => onUpdateWebhook({ autoSendOnStatusChange: e.target.checked })}
                  className="rounded border-gray-700 text-green-500 focus:ring-green-500"
                />
                <span className="text-xs text-gray-300 font-medium">
                  Disparar WhatsApp automaticamente ao avançar o status do pedido no Monitor
                </span>
              </label>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
