import { Link } from "@tanstack/react-router";
import { AlertTriangle, ExternalLink, Megaphone, Star } from "lucide-react";
import { isDefaultGoogleReviewUrl, type MarketingSettings } from "@/lib/store/store-ops";

interface MarketingSettingsSectionProps {
  marketingForm: MarketingSettings;
  onUpdateMarketing: (patch: Partial<MarketingSettings>) => void;
}

export function MarketingSettingsSection({
  marketingForm,
  onUpdateMarketing,
}: MarketingSettingsSectionProps) {
  return (
    <div className="bg-gray-950 border border-gray-800 rounded-2xl p-6 shadow-xl space-y-6">
      <div className="border-b border-gray-800 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <Megaphone className="text-amber-400" size={20} /> Pós-Venda, Google Reviews & Campanhas
          </h2>
          <p className="text-xs text-gray-400 mt-0.5">
            Configure seu link de avaliação 5 estrelas do Google para as mensagens de pós-venda e
            CRM.
          </p>
        </div>
        <Link
          to="/admin/marketing"
          className="inline-flex items-center gap-1.5 bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/30 px-3.5 py-2 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer"
        >
          <span>Abrir Central de Clientes (CRM)</span>
          <ExternalLink size={13} />
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-5">
        {/* LINK DO GOOGLE REVIEWS */}
        <div>
          <label className="block text-xs font-semibold text-gray-300 mb-1 flex items-center gap-1.5">
            <Star size={14} className="text-yellow-400" /> Link de Avaliação no Google (Google Meu
            Negócio / Maps)
          </label>
          <input
            type="url"
            value={marketingForm.googleReviewUrl}
            onChange={(e) => onUpdateMarketing({ googleReviewUrl: e.target.value })}
            placeholder="https://g.page/r/... ou link do Google Maps"
            className="w-full bg-gray-900 border border-gray-800 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-amber-500"
          />
          {isDefaultGoogleReviewUrl(marketingForm.googleReviewUrl) && (
            <div
              role="alert"
              className="mt-2 flex items-start gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-[11px] text-amber-300"
            >
              <AlertTriangle size={14} className="mt-0.5 shrink-0 text-amber-400" />
              <span>
                {!marketingForm.googleReviewUrl?.trim()
                  ? "Link do Google Reviews não configurado. Informe a URL oficial do Perfil da Empresa no Google para ativar os pedidos de avaliação."
                  : "Você ainda está usando o link de exemplo (cid=capricho-pizzaria). Substitua pela URL real do seu Perfil da Empresa no Google."}
              </span>
            </div>
          )}
          <span className="text-[11px] text-gray-500 mt-1 block">
            Esse link é enviado no botão "⭐ Pós-Venda" dos pedidos entregues e nas campanhas de
            satisfação.
          </span>
        </div>
      </div>
    </div>
  );
}
