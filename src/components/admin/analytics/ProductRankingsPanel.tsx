import type { ReactNode } from "react";
import { Sparkles } from "lucide-react";
import {
  formatCurrencyBRL,
  type BeverageRankingItem,
  type ComboPromoRankingItem,
  type PizzaRankingItem,
  type ProductTabType,
} from "@/components/admin/analytics/metrics";

interface ProductRankingsPanelProps {
  activeTab: ProductTabType;
  onTabChange: (tab: ProductTabType) => void;
  pizzaRanking: PizzaRankingItem[];
  comboPromoRanking: ComboPromoRankingItem[];
  beverageRanking: BeverageRankingItem[];
}

interface RankingProgressCardProps {
  rank: number;
  title: string;
  badgeClassName: string;
  barClassName: string;
  percent: number;
  qtyLabel: string;
  revenue: number;
  subtitle?: ReactNode;
  tag?: string;
}

function RankingProgressCard({
  rank,
  title,
  badgeClassName,
  barClassName,
  percent,
  qtyLabel,
  revenue,
  subtitle,
  tag,
}: RankingProgressCardProps) {
  return (
    <div className="bg-gray-900/60 rounded-xl p-4 border border-gray-800/80 hover:border-gray-700 transition-colors">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
        <div className="flex items-center gap-3">
          <span
            className={`flex items-center justify-center w-7 h-7 rounded-full text-xs font-bold shrink-0 ${badgeClassName}`}
          >
            #{rank}
          </span>
          <div>
            <div className="flex items-center gap-2">
              <h4 className="font-semibold text-white text-base">{title}</h4>
              {tag && (
                <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">
                  {tag}
                </span>
              )}
            </div>
            {subtitle && <p className="text-xs text-gray-400">{subtitle}</p>}
          </div>
        </div>

        <div className="flex items-center gap-6 self-end sm:self-auto">
          <div className="text-right">
            <span className="text-sm font-bold text-white">{qtyLabel}</span>
            <p className="text-xs text-emerald-400 font-semibold">
              R$ {formatCurrencyBRL(revenue)}
            </p>
          </div>
        </div>
      </div>

      <div className="w-full bg-gray-800 rounded-full h-2 overflow-hidden">
        <div
          className={`h-2 rounded-full transition-all duration-500 ${barClassName}`}
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}

/** Tabbed ranking panel for top-selling pizzas, combos/promotions, and beverages. */
export function ProductRankingsPanel({
  activeTab,
  onTabChange,
  pizzaRanking,
  comboPromoRanking,
  beverageRanking,
}: ProductRankingsPanelProps) {
  const pizzaMax = pizzaRanking[0]?.totalQty || 1;
  const comboMax = comboPromoRanking[0]?.totalQty || 1;
  const beverageMax = beverageRanking[0]?.totalQty || 1;

  return (
    <div className="bg-gray-950 rounded-xl border border-gray-800 p-6 shadow-lg mb-8">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-gray-800 pb-4 mb-6">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <Sparkles className="text-amber-400" size={18} /> Produtos Mais Pedidos
          </h2>
          <p className="text-xs text-gray-400">
            Veja detalhadamente quais pizzas, combos e promoções seus clientes mais pedem.
          </p>
        </div>

        <div className="flex gap-2">
          <button
            onClick={() => onTabChange("pizzas")}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              activeTab === "pizzas"
                ? "bg-red-600 text-white shadow-md"
                : "bg-gray-900 text-gray-400 hover:text-white"
            }`}
          >
            🍕 Pizzas ({pizzaRanking.length})
          </button>
          <button
            onClick={() => onTabChange("combos")}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              activeTab === "combos"
                ? "bg-amber-600 text-white shadow-md"
                : "bg-gray-900 text-gray-400 hover:text-white"
            }`}
          >
            🎁 Combos & Promoções ({comboPromoRanking.length})
          </button>
          <button
            onClick={() => onTabChange("bebidas")}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              activeTab === "bebidas"
                ? "bg-cyan-600 text-white shadow-md"
                : "bg-gray-900 text-gray-400 hover:text-white"
            }`}
          >
            🥤 Bebidas & Outros ({beverageRanking.length})
          </button>
        </div>
      </div>

      {activeTab === "pizzas" && (
        <div>
          {pizzaRanking.length === 0 ? (
            <p className="text-center py-8 text-sm text-gray-500">
              Nenhuma pizza registrada no período.
            </p>
          ) : (
            <div className="space-y-3">
              {pizzaRanking.map((pizza, idx) => (
                <RankingProgressCard
                  key={pizza.name}
                  rank={idx + 1}
                  title={pizza.name}
                  badgeClassName="bg-red-500/20 text-red-400"
                  barClassName="bg-gradient-to-r from-red-600 to-amber-500"
                  percent={Math.round((pizza.totalQty / pizzaMax) * 100)}
                  qtyLabel={`${pizza.totalQty} pedidas`}
                  revenue={pizza.totalRevenue}
                  subtitle={
                    <>
                      {pizza.qtyGrande > 0 && <span>{pizza.qtyGrande}x Grandes </span>}
                      {pizza.qtyGrande > 0 && pizza.qtyBroto > 0 && <span> • </span>}
                      {pizza.qtyBroto > 0 && <span>{pizza.qtyBroto}x Brotos</span>}
                    </>
                  }
                />
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === "combos" && (
        <div>
          {comboPromoRanking.length === 0 ? (
            <p className="text-center py-8 text-sm text-gray-500">
              Nenhum combo ou promoção registrada no período.
            </p>
          ) : (
            <div className="space-y-3">
              {comboPromoRanking.map((combo, idx) => (
                <RankingProgressCard
                  key={combo.name}
                  rank={idx + 1}
                  title={combo.name}
                  tag={combo.category}
                  badgeClassName="bg-amber-500/20 text-amber-400"
                  barClassName="bg-gradient-to-r from-amber-500 to-yellow-400"
                  percent={Math.round((combo.totalQty / comboMax) * 100)}
                  qtyLabel={`${combo.totalQty} saídas`}
                  revenue={combo.totalRevenue}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === "bebidas" && (
        <div>
          {beverageRanking.length === 0 ? (
            <p className="text-center py-8 text-sm text-gray-500">
              Nenhuma bebida ou outro item registrado no período.
            </p>
          ) : (
            <div className="space-y-3">
              {beverageRanking.map((bev, idx) => (
                <RankingProgressCard
                  key={bev.name}
                  rank={idx + 1}
                  title={bev.name}
                  badgeClassName="bg-cyan-500/20 text-cyan-400"
                  barClassName="bg-gradient-to-r from-cyan-500 to-blue-500"
                  percent={Math.round((bev.totalQty / beverageMax) * 100)}
                  qtyLabel={`${bev.totalQty} unidades`}
                  revenue={bev.totalRevenue}
                />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
