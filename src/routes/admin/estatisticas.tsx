import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Calendar, CalendarRange, Download, Filter, Printer, Truck } from "lucide-react";
import { AdminPageHeader, AdminShell } from "@/components/admin/layout/AdminShell";
import { MotoboySettlementModal } from "@/components/admin/finance/MotoboySettlementModal";
import { AnalyticsCharts } from "@/components/admin/analytics/AnalyticsCharts";
import { AnalyticsKpiCards } from "@/components/admin/analytics/AnalyticsKpiCards";
import { AnalyticsOrderModals } from "@/components/admin/analytics/AnalyticsOrderModals";
import { CashClosingModal } from "@/components/admin/analytics/CashClosingModal";
import { OrderHistoryTable } from "@/components/admin/analytics/OrderHistoryTable";
import { ProductRankingsPanel } from "@/components/admin/analytics/ProductRankingsPanel";
import { VipCustomersPanel } from "@/components/admin/analytics/VipCustomersPanel";
import {
  PERIOD_TABS,
  computeAnalyticsStats,
  computeBeverageRanking,
  computeChartCategoryData,
  computeChartDailyData,
  computeClosingSummary,
  computeComboPromoRanking,
  computePizzaRanking,
  computeVipCustomersRanking,
  filterOrdersByPeriod,
  filterTableOrders,
  formatPeriodDescription,
  getDefaultCustomDateRange,
  getPeriodStart,
  isSingleDayPeriod,
  type PeriodFilterType,
  type ProductTabType,
} from "@/components/admin/analytics/metrics";
import {
  exportOrdersToCSV,
  useOrdersHistory,
  useOrdersStore,
  type OrderRecord,
} from "@/lib/orders";
import { useStoreOps } from "@/lib/store/store-ops";

export const Route = createFileRoute("/admin/estatisticas")({
  component: AdminEstatisticasPage,
});

function AdminEstatisticasPage() {
  const { ops } = useStoreOps();
  const { orders: liveOrders, deleteOrder } = useOrdersStore();

  const [periodFilter, setPeriodFilter] = useState<PeriodFilterType>("hoje");
  const [customStartDate, setCustomStartDate] = useState<string>(
    () => getDefaultCustomDateRange().start,
  );
  const [customEndDate, setCustomEndDate] = useState<string>(() => getDefaultCustomDateRange().end);

  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState<ProductTabType>("pizzas");

  const [isClosingModalOpen, setIsClosingModalOpen] = useState(false);
  const [isMotoboySettlementOpen, setIsMotoboySettlementOpen] = useState(false);
  const [viewingOrder, setViewingOrder] = useState<OrderRecord | null>(null);

  // Os pedidos do período vêm do banco (a tela de pedidos só carrega os 500 mais recentes)
  const periodStart = getPeriodStart(periodFilter, customStartDate);
  const { orders, loading: historyLoading } = useOrdersHistory(periodStart);

  const handleStartDateChange = (val: string) => {
    setCustomStartDate(val);
    if (customEndDate && val > customEndDate) {
      setCustomEndDate(val);
    }
  };

  const handleEndDateChange = (val: string) => {
    setCustomEndDate(val);
    if (customStartDate && val < customStartDate) {
      setCustomStartDate(val);
    }
  };

  const periodDescription = useMemo(
    () => formatPeriodDescription(periodFilter, customStartDate, customEndDate),
    [periodFilter, customStartDate, customEndDate],
  );

  const singleDay = useMemo(
    () => isSingleDayPeriod(periodFilter, customStartDate, customEndDate),
    [periodFilter, customStartDate, customEndDate],
  );

  const filteredByPeriod = useMemo(
    () => filterOrdersByPeriod(orders, periodFilter, customStartDate, customEndDate),
    [orders, periodFilter, customStartDate, customEndDate],
  );

  const stats = useMemo(
    () => computeAnalyticsStats(filteredByPeriod, liveOrders),
    [filteredByPeriod, liveOrders],
  );

  const pizzaRanking = useMemo(() => computePizzaRanking(filteredByPeriod), [filteredByPeriod]);

  const comboPromoRanking = useMemo(
    () => computeComboPromoRanking(filteredByPeriod),
    [filteredByPeriod],
  );

  const beverageRanking = useMemo(
    () => computeBeverageRanking(filteredByPeriod),
    [filteredByPeriod],
  );

  const closingSummary = useMemo(
    () =>
      computeClosingSummary(filteredByPeriod, stats.totalRevenue, ops.couriers, ops.courierRates),
    [filteredByPeriod, ops.couriers, ops.courierRates, stats.totalRevenue],
  );

  const vipCustomersRanking = useMemo(
    () => computeVipCustomersRanking(filteredByPeriod),
    [filteredByPeriod],
  );

  const chartDailyData = useMemo(
    () => computeChartDailyData(filteredByPeriod, periodFilter, customStartDate, customEndDate),
    [filteredByPeriod, periodFilter, customStartDate, customEndDate],
  );

  const chartCategoryData = useMemo(
    () => computeChartCategoryData(filteredByPeriod),
    [filteredByPeriod],
  );

  const tableOrders = useMemo(
    () => filterTableOrders(filteredByPeriod, searchQuery),
    [filteredByPeriod, searchQuery],
  );

  const handleDeleteOrder = (order: OrderRecord) => {
    if (confirm(`Deseja excluir o pedido #${order.orderNumber}?`)) {
      void deleteOrder(order.id);
    }
  };

  return (
    <AdminShell active="estatisticas">
      <div className="p-5 md:p-8 lg:p-10">
        <div className="max-w-7xl mx-auto">
          <AdminPageHeader
            eyebrow="Operação & Financeiro"
            title="Estatísticas & Caixa"
            badge={
              <span className="bg-red-500/15 text-red-400 border border-red-500/30 text-xs px-2.5 py-0.5 rounded-full font-semibold">
                Tempo Real
              </span>
            }
            description="Acompanhe vendas, produtos mais pedidos, fechamento de caixa e acerto de motoboys."
            actions={
              <>
                <button
                  type="button"
                  onClick={() => setIsClosingModalOpen(true)}
                  className="inline-flex items-center gap-2 bg-gray-950 hover:bg-gray-900 text-gray-200 border border-gray-800 px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500/70"
                  title="Gerar relatório de fechamento de caixa por forma de pagamento e motoboys"
                >
                  <Printer size={15} className="text-amber-400" aria-hidden="true" /> Fechamento de
                  Caixa
                </button>
                <button
                  type="button"
                  onClick={() => setIsMotoboySettlementOpen(true)}
                  className="inline-flex items-center gap-2 bg-gray-950 hover:bg-gray-900 text-gray-200 border border-gray-800 px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500/70"
                  title="Gerar fechamento de caixa, diárias e acerto de contas de motoboys"
                >
                  <Truck size={15} className="text-sky-400" aria-hidden="true" /> Motoboys
                </button>
                <button
                  type="button"
                  onClick={() => exportOrdersToCSV(filteredByPeriod)}
                  className="inline-flex items-center gap-2 bg-gray-950 hover:bg-gray-900 text-gray-200 border border-gray-800 px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500/70"
                  title="Baixar planilha CSV de pedidos"
                >
                  <Download size={15} aria-hidden="true" /> Exportar CSV
                </button>
              </>
            }
          />

          {/* FILTRO DE PERÍODO */}
          <div className="bg-gray-950 p-4 rounded-2xl border border-gray-800 mb-7 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-gray-800/80">
              <div className="flex flex-wrap items-center gap-2.5">
                <div className="flex items-center gap-1.5 text-gray-400">
                  <Filter size={15} className="text-red-400" aria-hidden="true" />
                  <span className="text-xs font-semibold uppercase tracking-wider text-gray-300">
                    Filtrar período:
                  </span>
                </div>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-red-500/10 text-red-400 border border-red-500/30">
                  <Calendar size={13} aria-hidden="true" /> {periodDescription}
                </span>
              </div>

              <div className="text-xs text-gray-400 flex items-center gap-2">
                <span>Auditoria do Período:</span>
                <span className="px-2 py-0.5 rounded bg-gray-900 border border-gray-800 text-white font-semibold tabular-nums">
                  {historyLoading
                    ? "carregando…"
                    : `${filteredByPeriod.length} ${filteredByPeriod.length === 1 ? "pedido" : "pedidos"}`}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 pt-3">
              {PERIOD_TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setPeriodFilter(tab.id)}
                  className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500/70 ${
                    periodFilter === tab.id
                      ? "bg-red-600 text-white shadow-sm"
                      : "bg-gray-900 text-gray-400 hover:text-white hover:bg-gray-800 border border-gray-800/80"
                  }`}
                >
                  {tab.id === "personalizado" && (
                    <CalendarRange
                      size={13}
                      aria-hidden="true"
                      className={periodFilter === tab.id ? "text-white" : "text-amber-400"}
                    />
                  )}
                  {tab.label}
                </button>
              ))}
            </div>

            {periodFilter === "personalizado" && (
              <div className="mt-4 pt-3.5 border-t border-gray-800/80 flex flex-wrap items-center gap-3 animate-fade-in">
                <div className="flex items-center gap-2">
                  <label
                    htmlFor="stats-custom-start"
                    className="text-xs font-semibold text-gray-300 flex items-center gap-1"
                  >
                    <Calendar size={13} aria-hidden="true" className="text-red-400" /> De:
                  </label>
                  <input
                    id="stats-custom-start"
                    type="date"
                    value={customStartDate}
                    onChange={(e) => handleStartDateChange(e.target.value)}
                    className="bg-gray-900 border border-gray-700 text-white rounded-lg px-2.5 py-1.5 text-xs focus-visible:ring-2 focus-visible:ring-red-500 focus:outline-none"
                  />
                </div>

                <div className="flex items-center gap-2">
                  <label
                    htmlFor="stats-custom-end"
                    className="text-xs font-semibold text-gray-300 flex items-center gap-1"
                  >
                    <Calendar size={13} aria-hidden="true" className="text-red-400" /> Até:
                  </label>
                  <input
                    id="stats-custom-end"
                    type="date"
                    value={customEndDate}
                    onChange={(e) => handleEndDateChange(e.target.value)}
                    className="bg-gray-900 border border-gray-700 text-white rounded-lg px-2.5 py-1.5 text-xs focus-visible:ring-2 focus-visible:ring-red-500 focus:outline-none"
                  />
                </div>
              </div>
            )}
          </div>

          <AnalyticsKpiCards
            stats={stats}
            periodFilter={periodFilter}
            latestOrderNumber={liveOrders.length > 0 ? liveOrders[0].orderNumber : 1001}
          />

          <AnalyticsCharts
            chartDailyData={chartDailyData}
            chartCategoryData={chartCategoryData}
            isSingleDay={singleDay}
          />

          <ProductRankingsPanel
            activeTab={activeTab}
            onTabChange={setActiveTab}
            pizzaRanking={pizzaRanking}
            comboPromoRanking={comboPromoRanking}
            beverageRanking={beverageRanking}
          />

          <VipCustomersPanel vipCustomersRanking={vipCustomersRanking} />

          <OrderHistoryTable
            tableOrders={tableOrders}
            periodDescription={periodDescription}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            onViewOrder={setViewingOrder}
            onDeleteOrder={handleDeleteOrder}
          />
        </div>
      </div>

      <AnalyticsOrderModals
        viewingOrder={viewingOrder}
        onCloseViewingOrder={() => setViewingOrder(null)}
      />

      <CashClosingModal
        isOpen={isClosingModalOpen}
        onClose={() => setIsClosingModalOpen(false)}
        periodDescription={periodDescription}
        closingSummary={closingSummary}
        totalRevenue={stats.totalRevenue}
        totalItemsSold={stats.totalItemsSold}
      />

      <MotoboySettlementModal
        isOpen={isMotoboySettlementOpen}
        onClose={() => setIsMotoboySettlementOpen(false)}
      />
    </AdminShell>
  );
}
