import { Sparkles } from "lucide-react";
import { toast } from "sonner";
import type { CrmMetrics, SegmentFilter } from "./crm";

interface CampaignCardsGridProps {
  metrics: CrmMetrics;
  onSelectSegment: (segment: SegmentFilter) => void;
}

export function CampaignCardsGrid({ metrics, onSelectSegment }: CampaignCardsGridProps) {
  return (
    <div>
      <h2 className="text-xs font-bold text-gray-300 uppercase tracking-wider mb-3 flex items-center gap-2">
        <Sparkles size={15} className="text-amber-400" aria-hidden="true" /> Campanhas Rápidas de
        WhatsApp
      </h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {/* 1. RECUPERAÇÃO DE INATIVOS */}
        <div className="bg-gray-950 border border-gray-800 hover:border-rose-500/40 rounded-2xl p-4 flex flex-col justify-between transition-colors">
          <div>
            <span className="text-[10px] bg-rose-500/15 text-rose-300 border border-rose-500/30 px-2 py-0.5 rounded-full font-bold tabular-nums">
              {metrics.inactive} clientes elegíveis
            </span>
            <h3 className="text-base font-bold text-white mt-2 flex items-center gap-1.5">
              <span aria-hidden="true">🍕</span> Sentimos Sua Falta
            </h3>
            <p className="text-xs text-gray-400 mt-1 leading-relaxed">
              Envie uma mensagem carinhosa no WhatsApp para clientes que não pedem há mais de 30
              dias convidando para saborear suas pizzas favoritas novamente.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              onSelectSegment("inactive");
              toast.info("Filtrando clientes inativos na tabela abaixo!");
            }}
            className="mt-4 flex items-center justify-center gap-1.5 bg-rose-600/15 hover:bg-rose-600 text-rose-300 hover:text-white border border-rose-500/30 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500/70"
          >
            Ver Clientes Inativos &darr;
          </button>
        </div>

        {/* 2. PESQUISA GOOGLE REVIEWS */}
        <div className="bg-gray-950 border border-gray-800 hover:border-yellow-500/40 rounded-2xl p-4 flex flex-col justify-between transition-colors">
          <div>
            <span className="text-[10px] bg-yellow-500/15 text-yellow-300 border border-yellow-500/30 px-2 py-0.5 rounded-full font-bold">
              Pós-Venda Google
            </span>
            <h3 className="text-base font-bold text-white mt-2 flex items-center gap-1.5">
              <span aria-hidden="true">⭐</span> Avaliação 5 Estrelas
            </h3>
            <p className="text-xs text-gray-400 mt-1 leading-relaxed">
              Peça uma avaliação rápida no Google Maps para fortalecer a reputação da pizzaria.
              Aumenta sua visibilidade na busca local de Caraguatatuba.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              onSelectSegment("active");
              toast.info("Filtrando clientes ativos para envio de avaliação!");
            }}
            className="mt-4 flex items-center justify-center gap-1.5 bg-yellow-600/15 hover:bg-yellow-600 text-yellow-300 hover:text-white border border-yellow-500/30 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-yellow-500/70"
          >
            Enviar aos Ativos &darr;
          </button>
        </div>

        {/* 3. RECONHECIMENTO VIP */}
        <div className="bg-gray-950 border border-gray-800 hover:border-amber-500/40 rounded-2xl p-4 flex flex-col justify-between transition-colors">
          <div>
            <span className="text-[10px] bg-amber-500/15 text-amber-300 border border-amber-500/30 px-2 py-0.5 rounded-full font-bold tabular-nums">
              {metrics.vips} clientes VIPs
            </span>
            <h3 className="text-base font-bold text-white mt-2 flex items-center gap-1.5">
              <span aria-hidden="true">👑</span> Reconhecimento de Fidelidade
            </h3>
            <p className="text-xs text-gray-400 mt-1 leading-relaxed">
              Envie uma mensagem carinhosa de agradecimento aos seus clientes mais fiéis valorizando
              a preferência contínua, fortalecendo a relação sem necessidade de dar cupons.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              onSelectSegment("vip");
              toast.info("Filtrando clientes VIPs na tabela abaixo!");
            }}
            className="mt-4 flex items-center justify-center gap-1.5 bg-amber-600/15 hover:bg-amber-600 text-amber-300 hover:text-white border border-amber-500/30 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500/70"
          >
            Ver Clientes VIPs &darr;
          </button>
        </div>

        {/* 4. PROMOÇÃO FIM DE SEMANA */}
        <div className="bg-gray-950 border border-gray-800 hover:border-orange-500/40 rounded-2xl p-4 flex flex-col justify-between transition-colors">
          <div>
            <span className="text-[10px] bg-orange-500/15 text-orange-300 border border-orange-500/30 px-2 py-0.5 rounded-full font-bold">
              Fim de Semana
            </span>
            <h3 className="text-base font-bold text-white mt-2 flex items-center gap-1.5">
              <span aria-hidden="true">🔥</span> Pizza de Sexta & Sábado
            </h3>
            <p className="text-xs text-gray-400 mt-1 leading-relaxed">
              Lembre os clientes que o forno a lenha já está aceso! Dispare o cardápio ao vivo
              direto no WhatsApp para turbinar os pedidos da noite.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              onSelectSegment("at_risk");
              toast.info("Filtrando clientes em risco para reativar no fim de semana!");
            }}
            className="mt-4 flex items-center justify-center gap-1.5 bg-orange-600/15 hover:bg-orange-600 text-orange-300 hover:text-white border border-orange-500/30 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500/70"
          >
            Ver Clientes em Risco &darr;
          </button>
        </div>
      </div>
    </div>
  );
}
