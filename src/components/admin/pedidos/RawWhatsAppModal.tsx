import { Copy, MessageCircle, X } from "lucide-react";
import type { ShowToastFn } from "./shared";

export interface RawWhatsAppModalProps {
  rawMessage: string | null;
  onClose: () => void;
  showToast: ShowToastFn;
}

export function RawWhatsAppModal({ rawMessage, onClose, showToast }: RawWhatsAppModalProps) {
  if (!rawMessage) return null;

  return (
    <div className="fixed inset-0 bg-black/85 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-gray-950 border border-gray-800 rounded-2xl w-full max-w-lg p-6 shadow-2xl">
        <div className="flex items-center justify-between pb-4 border-b border-gray-800 mb-4">
          <div className="flex items-center gap-2 text-emerald-400 font-bold text-base">
            <MessageCircle size={18} /> Mensagem Original do WhatsApp
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-white">
            <X size={18} />
          </button>
        </div>

        <div className="bg-gray-900/90 p-4 rounded-xl border border-gray-800 text-xs font-mono text-gray-200 whitespace-pre-wrap max-h-96 overflow-y-auto leading-relaxed">
          {rawMessage}
        </div>

        <div className="flex justify-between items-center gap-3 mt-4 pt-3 border-t border-gray-800">
          <button
            type="button"
            onClick={() => {
              navigator.clipboard.writeText(rawMessage);
              showToast("Mensagem copiada!", "Texto copiado para a área de transferência.", "info");
            }}
            className="flex items-center gap-1.5 text-xs text-gray-300 hover:text-white bg-gray-900 px-3 py-1.5 rounded-lg border border-gray-800"
          >
            <Copy size={13} /> Copiar Texto
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 bg-gray-800 hover:bg-gray-700 text-white rounded-lg text-xs font-semibold"
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
}
