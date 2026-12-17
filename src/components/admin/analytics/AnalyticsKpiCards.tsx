import { Clock, DollarSign, ShoppingBag, TrendingUp } from "lucide-react";
import {
  formatCurrencyBRL,
  type AnalyticsStats,
  type PeriodFilterType,
} from "@/components/admin/analytics/metrics";

interface AnalyticsKpiCardsProps {
  stats: AnalyticsStats;
  periodFilter: PeriodFilterType;
  latestOrderNumber: number;
}

/** Displays the 4 headline KPI summary cards for orders, revenue, average ticket, and volume. */
export function AnalyticsKpiCards({
  stats,
  periodFilter,
  latestOrderNumber,
}: AnalyticsKpiCardsProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-7">
      {/* TOTAL DE PEDIDOS */}
      <div className="bg-gray-950 rounded-2xl border border-gray-800 hover:border-gray-700 p-5 shadow-sm transition-colors">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-gray-400">
            Total de Pedidos
          </span>
          <div className="p-2 rounded-xl bg-red-500/10 text-red-400">
            <ShoppingBag size={18} aria-hidden="true" />
          </div>
        </div>
        <p className="text-3xl font-bold text-white mt-3 tabular-nums">{stats.totalOrders}</p>
        <p className="text-xs text-gray-400 mt-1.5 flex items-center gap-1">
          <span className="text-emerald-400 font-semibold tabular-nums">#{latestOrderNumber}</span>{" "}
          último número gerado
        </p>
      </div>

      {/* FATURAMENTO TOTAL */}
      <div className="bg-gray-950 rounded-2xl border border-gray-800 hover:border-gray-700 p-5 shadow-sm transition-colors">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-gray-400">
            Faturamento
          </span>
          <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400">
            <DollarSign size={18} aria-hidden="true" />
          </div>
        </div>
        <p className="text-3xl font-bold text-white mt-3 tabular-nums">
          R$ {formatCurrencyBRL(stats.totalRevenue)}
        </p>
        <p className="text-xs text-gray-400 mt-1.5">Receita no período selecionado</p>
      </div>

      {/* TICKET MÉDIO */}
      <div className="bg-gray-950 rounded-2xl border border-gray-800 hover:border-gray-700 p-5 shadow-sm transition-colors">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-gray-400">
            Ticket Médio
          </span>
          <div className="p-2 rounded-xl bg-amber-500/10 text-amber-400">
            <TrendingUp size={18} aria-hidden="true" />
          </div>
        </div>
        <p className="text-3xl font-bold text-white mt-3 tabular-nums">
          R$ {formatCurrencyBRL(stats.avgTicket)}
        </p>
        <p className="text-xs text-gray-400 mt-1.5">Média por pedido concluído</p>
      </div>

      {/* ITENS VENDIDOS / PEDIDOS HOJE */}
      <div className="bg-gray-950 rounded-2xl border border-gray-800 hover:border-gray-700 p-5 shadow-sm transition-colors">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-gray-400">
            {periodFilter === "hoje" ? "Pedidos Hoje" : "Itens no Período"}
          </span>
          <div className="p-2 rounded-xl bg-sky-500/10 text-sky-400">
            <Clock size={18} aria-hidden="true" />
          </div>
        </div>
        <p className="text-3xl font-bold text-white mt-3 tabular-nums">
          {periodFilter === "hoje" ? stats.todayOrdersCount : stats.totalItemsSold}
        </p>
        <p className="text-xs text-sky-400 mt-1.5 font-medium tabular-nums">
          {periodFilter === "hoje"
            ? `R$ ${formatCurrencyBRL(stats.todayRevenue)} faturados hoje`
            : `${stats.todayOrdersCount} pedidos hoje (R$ ${formatCurrencyBRL(stats.todayRevenue)})`}
        </p>
      </div>
    </div>
  );
}
