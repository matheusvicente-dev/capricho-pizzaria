import { Copy, MessageCircle, Search } from "lucide-react";
import { toast } from "sonner";
import type { CampaignType, CrmMetrics, CustomerProfile, SegmentFilter, SortByOption } from "./crm";

interface CustomersCrmTableProps {
  customers: CustomerProfile[];
  metrics: CrmMetrics;
  segmentFilter: SegmentFilter;
  onSegmentFilterChange: (segment: SegmentFilter) => void;
  searchQuery: string;
  onSearchQueryChange: (query: string) => void;
  sortBy: SortByOption;
  onSortByChange: (sortBy: SortByOption) => void;
  onOpenWhatsAppModal: (customer: CustomerProfile, defaultType: CampaignType) => void;
}

export function CustomersCrmTable({
  customers,
  metrics,
  segmentFilter,
  onSegmentFilterChange,
  searchQuery,
  onSearchQueryChange,
  sortBy,
  onSortByChange,
  onOpenWhatsAppModal,
}: CustomersCrmTableProps) {
  return (
    <div className="bg-gray-950 border border-gray-800 rounded-2xl p-4 sm:p-5 space-y-4">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        {/* ABAS DE SEGMENTO */}
        <div className="flex flex-wrap items-center gap-1.5 p-1 bg-gray-900 rounded-xl no-scrollbar">
          <button
            type="button"
            onClick={() => onSegmentFilterChange("all")}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              segmentFilter === "all" ? "bg-red-600 text-white" : "text-gray-400 hover:text-white"
            }`}
          >
            Todos ({metrics.total})
          </button>
          <button
            type="button"
            onClick={() => onSegmentFilterChange("vip")}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              segmentFilter === "vip"
                ? "bg-amber-600 text-white"
                : "text-amber-400/80 hover:text-amber-300"
            }`}
          >
            👑 VIPs ({metrics.vips})
          </button>
          <button
            type="button"
            onClick={() => onSegmentFilterChange("active")}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              segmentFilter === "active"
                ? "bg-emerald-600 text-white"
                : "text-emerald-400/80 hover:text-emerald-300"
            }`}
          >
            🟢 Ativos ({metrics.active})
          </button>
          <button
            type="button"
            onClick={() => onSegmentFilterChange("at_risk")}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              segmentFilter === "at_risk"
                ? "bg-yellow-600 text-white"
                : "text-yellow-400/80 hover:text-yellow-300"
            }`}
          >
            🟡 Em Risco ({metrics.atRisk})
          </button>
          <button
            type="button"
            onClick={() => onSegmentFilterChange("inactive")}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              segmentFilter === "inactive"
                ? "bg-rose-600 text-white"
                : "text-rose-400/80 hover:text-rose-300"
            }`}
          >
            🔴 Inativos ({metrics.inactive})
          </button>
        </div>

        {/* BUSCA E ORDENAÇÃO */}
        <div className="flex items-center gap-2">
          <div className="relative flex-1 sm:w-64">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchQueryChange(e.target.value)}
              placeholder="Buscar nome, telefone, sabor..."
              className="w-full bg-gray-900 border border-gray-800 rounded-xl pl-9 pr-3 py-1.5 text-xs text-white focus:outline-none focus:border-red-500"
            />
          </div>

          <select
            value={sortBy}
            onChange={(e) => onSortByChange(e.target.value as SortByOption)}
            className="bg-gray-900 border border-gray-800 rounded-xl px-2.5 py-1.5 text-xs text-gray-300 focus:outline-none focus:border-red-500"
          >
            <option value="recent">Mais Recentes</option>
            <option value="inactive_days">Mais Dias Sem Pedir</option>
            <option value="orders">Mais Pedidos</option>
            <option value="spent">Maior Gasto (LTV)</option>
          </select>
        </div>
      </div>

      {/* TABELA DE CLIENTES */}
      {customers.length === 0 ? (
        <div className="text-center py-12 text-gray-500 text-xs">
          Nenhum cliente encontrado para os filtros selecionados.
        </div>
      ) : (
        <div className="overflow-x-auto border border-gray-800/80 rounded-xl">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-gray-900/90 text-gray-400 border-b border-gray-800">
                <th className="py-3 px-3.5">Cliente</th>
                <th className="py-3 px-3">Segmento</th>
                <th className="py-3 px-3 text-center">Pedidos</th>
                <th className="py-3 px-3 text-right">Total Gasto</th>
                <th className="py-3 px-3">Último Pedido</th>
                <th className="py-3 px-3">Sabores Favoritos</th>
                <th className="py-3 px-3 text-right">Ação Rápida</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-800/60">
              {customers.map((customer) => {
                const days = customer.daysSinceLastOrder;
                const daysLabel = days === 0 ? "Hoje" : days === 1 ? "Ontem" : `Há ${days} dias`;

                return (
                  <tr key={customer.key} className="hover:bg-gray-900/50 transition-colors">
                    {/* NOME & TELEFONE */}
                    <td className="py-3 px-3.5">
                      <span className="font-bold text-white block text-sm">{customer.name}</span>
                      <span className="text-[11px] text-gray-400 font-mono flex items-center gap-1">
                        {customer.phone || "Sem telefone"}
                        {customer.phone && (
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard.writeText(customer.phone);
                              toast.success("Telefone copiado!");
                            }}
                            className="text-gray-500 hover:text-white p-0.5"
                            title="Copiar telefone"
                          >
                            <Copy size={11} />
                          </button>
                        )}
                      </span>
                    </td>

                    {/* SEGMENTO BADGE */}
                    <td className="py-3 px-3">
                      {customer.segment === "vip" && (
                        <span className="bg-amber-500/20 text-amber-300 border border-amber-500/30 px-2 py-0.5 rounded-full font-bold text-[10px] inline-flex items-center gap-1">
                          👑 VIP
                        </span>
                      )}
                      {customer.segment === "active" && (
                        <span className="bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-2 py-0.5 rounded-full font-bold text-[10px] inline-flex items-center gap-1">
                          🟢 Ativo
                        </span>
                      )}
                      {customer.segment === "at_risk" && (
                        <span className="bg-yellow-500/20 text-yellow-300 border border-yellow-500/30 px-2 py-0.5 rounded-full font-bold text-[10px] inline-flex items-center gap-1">
                          🟡 Em Risco
                        </span>
                      )}
                      {customer.segment === "inactive" && (
                        <span className="bg-rose-500/20 text-rose-300 border border-rose-500/30 px-2 py-0.5 rounded-full font-bold text-[10px] inline-flex items-center gap-1">
                          🔴 Inativo
                        </span>
                      )}
                    </td>

                    {/* PEDIDOS */}
                    <td className="py-3 px-3 text-center">
                      <span className="font-black text-white text-xs">{customer.ordersCount}x</span>
                    </td>

                    {/* TOTAL GASTO */}
                    <td className="py-3 px-3 text-right">
                      <span className="font-bold text-emerald-400 block">
                        R$ {customer.totalSpent.toFixed(2).replace(".", ",")}
                      </span>
                      <span className="text-[10px] text-gray-500">
                        Méd: R$ {customer.averageTicket.toFixed(2).replace(".", ",")}
                      </span>
                    </td>

                    {/* ÚLTIMO PEDIDO */}
                    <td className="py-3 px-3">
                      <span
                        className={`font-semibold block ${
                          days > 30
                            ? "text-rose-400"
                            : days > 15
                              ? "text-yellow-400"
                              : "text-emerald-400"
                        }`}
                      >
                        {daysLabel}
                      </span>
                      <span className="text-[10px] text-gray-500">
                        {new Date(customer.lastOrderDate).toLocaleDateString("pt-BR")}
                      </span>
                    </td>

                    {/* SABORES FAVORITOS */}
                    <td className="py-3 px-3 max-w-[200px] truncate">
                      {customer.favoriteFlavors.length > 0 ? (
                        <span className="text-gray-300" title={customer.favoriteFlavors.join(", ")}>
                          {customer.favoriteFlavors.join(", ")}
                        </span>
                      ) : (
                        <span className="text-gray-500 italic">Vários</span>
                      )}
                    </td>

                    {/* AÇÃO RÁPIDA WHATSAPP */}
                    <td className="py-3 px-3 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          const defaultType: CampaignType =
                            customer.segment === "inactive" || customer.segment === "at_risk"
                              ? "recovery"
                              : customer.segment === "vip"
                                ? "vip"
                                : "satisfaction";
                          onOpenWhatsAppModal(customer, defaultType);
                        }}
                        className="inline-flex items-center gap-1.5 bg-emerald-600/20 hover:bg-emerald-600 text-emerald-300 hover:text-white border border-emerald-500/30 px-3 py-1.5 rounded-lg font-bold text-[11px] transition-all cursor-pointer shadow-sm"
                      >
                        <MessageCircle size={13} />
                        Disparar WhatsApp
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
