import { Link } from "@tanstack/react-router";
import { Eye, Search, ShoppingBag, Trash2, Truck } from "lucide-react";
import type { OrderRecord } from "@/lib/orders";
import { formatCurrencyBRL } from "@/components/admin/analytics/metrics";

interface OrderHistoryTableProps {
  tableOrders: OrderRecord[];
  periodDescription: string;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  onViewOrder: (order: OrderRecord) => void;
  onDeleteOrder: (order: OrderRecord) => void;
}

/** Searchable table of numbered orders for the selected period with view/delete actions. */
export function OrderHistoryTable({
  tableOrders,
  periodDescription,
  searchQuery,
  onSearchChange,
  onViewOrder,
  onDeleteOrder,
}: OrderHistoryTableProps) {
  return (
    <div className="bg-gray-950 rounded-xl border border-gray-800 overflow-hidden shadow-xl">
      <div className="p-5 border-b border-gray-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-lg font-bold text-white flex items-center gap-2">
            Histórico dos Pedidos Numerados
            <span className="text-xs font-normal text-gray-400">
              ({tableOrders.length} no período)
            </span>
          </h3>
          <p className="text-xs text-gray-400">
            Lista de pedidos para o período selecionado ({periodDescription}).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" size={16} />
            <input
              type="text"
              placeholder="Buscar nº, cliente, sabor..."
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              className="w-full bg-gray-900 border border-gray-800 rounded-lg pl-9 pr-3 py-1.5 text-xs text-white focus:outline-none focus:border-red-500"
            />
          </div>

          <Link
            to="/admin/pedidos"
            className="flex items-center gap-2 bg-red-600/20 hover:bg-red-600/30 text-red-400 border border-red-500/30 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors"
          >
            <ShoppingBag size={14} /> Monitor de Pedidos Ao Vivo
          </Link>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm text-gray-300">
          <thead className="bg-gray-900 text-gray-400 border-b border-gray-800 text-xs uppercase tracking-wider">
            <tr>
              <th className="px-5 py-3.5 font-semibold">Nº Pedido</th>
              <th className="px-5 py-3.5 font-semibold">Data & Hora</th>
              <th className="px-5 py-3.5 font-semibold">Cliente</th>
              <th className="px-5 py-3.5 font-semibold">Tipo</th>
              <th className="px-5 py-3.5 font-semibold">Itens</th>
              <th className="px-5 py-3.5 font-semibold">Total</th>
              <th className="px-5 py-3.5 font-semibold">Pagamento</th>
              <th className="px-5 py-3.5 font-semibold text-right">Ações</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-800/80">
            {tableOrders.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-6 py-8 text-center text-gray-500">
                  Nenhum pedido encontrado com os filtros selecionados.
                </td>
              </tr>
            ) : (
              tableOrders.map((order) => {
                const dateFormatted = new Date(order.createdAt).toLocaleDateString("pt-BR", {
                  day: "2-digit",
                  month: "2-digit",
                  hour: "2-digit",
                  minute: "2-digit",
                });

                return (
                  <tr key={order.id} className="hover:bg-gray-900/40 transition-colors">
                    <td className="px-5 py-3.5 font-bold text-red-400 whitespace-nowrap">
                      #{order.orderNumber}
                    </td>
                    <td className="px-5 py-3.5 text-xs text-gray-400 whitespace-nowrap">
                      {dateFormatted}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="font-medium text-white">
                        {order.customerName || "Cliente"}
                      </div>
                      {order.customerPhone && (
                        <div className="text-[11px] text-gray-400">{order.customerPhone}</div>
                      )}
                    </td>
                    <td className="px-5 py-3.5 whitespace-nowrap">
                      {order.deliveryType === "delivery" ? (
                        <span className="inline-flex items-center gap-1 text-xs text-amber-300">
                          <Truck size={12} /> Delivery
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs text-blue-300">
                          <ShoppingBag size={12} /> Balcão
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-xs max-w-xs truncate">
                      {order.items.map((i) => `${i.qty}x ${i.name}`).join(", ")}
                    </td>
                    <td className="px-5 py-3.5 font-semibold text-emerald-400 whitespace-nowrap">
                      R$ {formatCurrencyBRL(order.total)}
                    </td>
                    <td className="px-5 py-3.5 text-xs uppercase text-gray-300 whitespace-nowrap">
                      {order.paymentMethod}
                    </td>
                    <td className="px-5 py-3.5 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => onViewOrder(order)}
                          className="p-1.5 text-gray-400 hover:text-white transition-colors"
                          title="Ver Detalhes"
                        >
                          <Eye size={16} />
                        </button>
                        <button
                          onClick={() => onDeleteOrder(order)}
                          className="p-1.5 text-gray-400 hover:text-red-400 transition-colors"
                          title="Excluir"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
