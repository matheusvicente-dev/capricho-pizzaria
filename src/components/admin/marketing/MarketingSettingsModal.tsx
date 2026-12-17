import { AlertTriangle, Settings, Star, X } from "lucide-react";
import { isDefaultGoogleReviewUrl, type MarketingSettings } from "@/lib/store/store-ops";

interface MarketingSettingsModalProps {
  configForm: MarketingSettings;
  onUpdateConfigForm: (patch: Partial<MarketingSettings>) => void;
  onClose: () => void;
  onSave: () => void;
}

export function MarketingSettingsModal({
  configForm,
  onUpdateConfigForm,
  onClose,
  onSave,
}: MarketingSettingsModalProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
      <div className="bg-gray-950 border border-gray-800 rounded-2xl w-full max-w-xl p-6 shadow-2xl space-y-5">
        <div className="flex items-center justify-between border-b border-gray-800 pb-3">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Settings size={18} className="text-amber-400" /> Configurações de Marketing &
              Pós-Venda
            </h3>
            <p className="text-xs text-gray-400">
              Defina o link oficial de avaliação da pizzaria no Google para as mensagens de
              pós-venda.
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

        <div className="space-y-4 text-xs">
          {/* LINK DO GOOGLE REVIEWS */}
          <div>
            <label className="block font-semibold text-gray-300 mb-1 flex items-center gap-1.5">
              <Star size={14} className="text-yellow-400" /> Link de Avaliação no Google (Google
              Maps / Meu Negócio)
            </label>
            <input
              type="url"
              value={configForm.googleReviewUrl}
              onChange={(e) => onUpdateConfigForm({ googleReviewUrl: e.target.value })}
              placeholder="https://g.page/r/... ou link de avaliação do Google"
              className="w-full bg-gray-900 border border-gray-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-500"
            />
            {isDefaultGoogleReviewUrl(configForm.googleReviewUrl) && (
              <div
                role="alert"
                className="mt-2 flex items-start gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-[11px] text-amber-300"
              >
                <AlertTriangle size={14} className="mt-0.5 shrink-0 text-amber-400" />
                <span>
                  {!configForm.googleReviewUrl?.trim()
                    ? "Link do Google Reviews vazio. Informe a URL oficial do seu Perfil da Empresa no Google."
                    : "Link de exemplo detectado (cid=capricho-pizzaria). Substitua pela URL real do seu Google Meu Negócio."}
                </span>
              </div>
            )}
            <span className="text-[11px] text-gray-500 mt-1 block">
              Esse link será enviado aos clientes no pós-venda para que avaliem com 5 estrelas.
            </span>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 pt-3 border-t border-gray-800">
          <button
            type="button"
            onClick={onClose}
            className="bg-gray-900 hover:bg-gray-800 text-gray-400 hover:text-white px-4 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={onSave}
            className="bg-amber-600 hover:bg-amber-500 text-white font-bold px-5 py-2 rounded-xl text-xs transition-colors shadow-md cursor-pointer"
          >
            Salvar Configurações
          </button>
        </div>
      </div>
    </div>
  );
}
