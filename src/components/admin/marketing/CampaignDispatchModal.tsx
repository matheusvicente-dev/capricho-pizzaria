import { Copy, MessageCircle, Send, X } from "lucide-react";
import { toast } from "sonner";
import type { MarketingSettings } from "@/lib/store/store-ops";
import { buildCampaignMessage, type CampaignType, type CustomerProfile } from "./crm";

interface CampaignDispatchModalProps {
  customer: CustomerProfile;
  campaignType: CampaignType;
  customMessageText: string;
  marketingSettings: MarketingSettings;
  onSelectTemplate: (type: CampaignType, nextText: string) => void;
  onCustomMessageChange: (text: string) => void;
  onClose: () => void;
  onSend: () => void;
}

export function CampaignDispatchModal({
  customer,
  campaignType,
  customMessageText,
  marketingSettings,
  onSelectTemplate,
  onCustomMessageChange,
  onClose,
  onSend,
}: CampaignDispatchModalProps) {
  const handlePickTemplate = (type: CampaignType) => {
    onSelectTemplate(type, buildCampaignMessage(customer, type, marketingSettings));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
      <div className="bg-gray-950 border border-gray-800 rounded-2xl w-full max-w-xl p-6 shadow-2xl space-y-4">
        <div className="flex items-center justify-between border-b border-gray-800 pb-3">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <MessageCircle size={18} className="text-emerald-400" /> Disparo de Mensagem no
              WhatsApp
            </h3>
            <p className="text-xs text-gray-400">
              Enviando para <strong>{customer.name}</strong> ({customer.phone || "Sem telefone"})
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-gray-400 hover:text-white p-1 rounded-lg"
          >
            <X size={18} />
          </button>
        </div>

        {/* SELETOR DE MODELO DE CAMPANHA */}
        <div>
          <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1.5">
            Escolha o Modelo de Mensagem:
          </label>
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => handlePickTemplate("recovery")}
              className={`p-2 rounded-xl text-xs font-bold border text-center transition-all cursor-pointer ${
                campaignType === "recovery"
                  ? "bg-rose-600 text-white border-rose-500 shadow-md"
                  : "bg-gray-900 text-gray-300 border-gray-800 hover:bg-gray-800"
              }`}
            >
              🍕 Sentimos Sua Falta
            </button>
            <button
              type="button"
              onClick={() => handlePickTemplate("vip")}
              className={`p-2 rounded-xl text-xs font-bold border text-center transition-all cursor-pointer ${
                campaignType === "vip"
                  ? "bg-amber-600 text-white border-amber-500 shadow-md"
                  : "bg-gray-900 text-gray-300 border-gray-800 hover:bg-gray-800"
              }`}
            >
              ❤️ Agradecimento VIP
            </button>
            <button
              type="button"
              onClick={() => handlePickTemplate("satisfaction")}
              className={`p-2 rounded-xl text-xs font-bold border text-center transition-all cursor-pointer ${
                campaignType === "satisfaction"
                  ? "bg-yellow-600 text-white border-yellow-500 shadow-md"
                  : "bg-gray-900 text-gray-300 border-gray-800 hover:bg-gray-800"
              }`}
            >
              ⭐ Avaliação Google
            </button>
          </div>
        </div>

        {/* CAIXA DE TEXTO DA MENSAGEM */}
        <div>
          <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1">
            Texto da Mensagem (Você pode editar antes de enviar):
          </label>
          <textarea
            rows={7}
            value={customMessageText}
            onChange={(e) => onCustomMessageChange(e.target.value)}
            className="w-full bg-gray-900 border border-gray-800 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-emerald-500 leading-relaxed font-sans"
          />
        </div>

        {/* AÇÕES */}
        <div className="flex items-center justify-between pt-2">
          <button
            type="button"
            onClick={() => {
              navigator.clipboard.writeText(customMessageText);
              toast.success("Mensagem copiada para a área de transferência!");
            }}
            className="flex items-center gap-1.5 bg-gray-900 hover:bg-gray-800 text-gray-300 border border-gray-800 px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
          >
            <Copy size={14} /> Copiar Texto
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="bg-gray-900 hover:bg-gray-800 text-gray-400 hover:text-white px-4 py-2 rounded-xl text-xs font-semibold transition-colors"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={onSend}
              className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-5 py-2 rounded-xl text-xs transition-all shadow-lg shadow-emerald-900/40 cursor-pointer"
            >
              <Send size={14} /> Abrir no WhatsApp
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
