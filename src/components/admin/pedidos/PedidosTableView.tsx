import {
  ArrowRight,
  CheckCircle2,
  Edit2,
  Eye,
  MessageCircle,
  Phone,
  Printer,
  ShoppingBag,
  Star,
  Trash2,
  Truck,
} from "lucide-react";
import type { OrderRecord, OrderStatus } from "@/lib/orders";
import {
  formatElapsedTime,
  STATUS_CONFIG,
  type ConfirmActionConfig,
  type ShowToastFn,
} from "@/components/admin/pedidos/shared";

interface PedidosTableViewProps {
  orders: OrderRecord[];
  onAdvanceStatus: (order: OrderRecord, targetStatus: OrderStatus) => void;
  onSendPostSale: (order: OrderRecord) => void;
  onNotifyWhatsApp: (order: OrderRecord, targetStatus: OrderStatus) => void;
  onViewRawMessage: (raw: string) => void;
  onEditOrder: (order: OrderRecord) => void;
  onPrintOrder: (order: OrderRecord) => void;
  onViewOrder: (order: OrderRecord) => void;
  onRequestDeleteOrder: (config: ConfirmActionConfig) => void;
  onDeleteOrder: (orderId: string) => Promise<boolean>;
  onCloseConfirmModal: () => void;
  showToast: ShowToastFn;
}

export function PedidosTableView({
  orders,
  onAdvanceStatus,
  onSendPostSale,
  onNotifyWhatsApp,
  onViewRawMessage,
  onEditOrder,
  onPrintOrder,
  onViewOrder,
  onRequestDeleteOrder,
  onDeleteOrder,
  onCloseConfirmModal,
  showToast,
}: PedidosTableViewProps) {
  return (
    <div className="bg-gray-950 rounded-2xl border border-gray-800 overflow-hidden shadow-xl">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm text-gray-300">
          <thead className="bg-gray-900 text-gray-400 border-b border-gray-800 text-xs uppercase tracking-wider">
            <tr>
              <th className="px-5 py-3.5 font-semibold">Nº Pedido</th>
              <th className="px-5 py-3.5 font-semibold">Tempo</th>
              <th className="px-5 py-3.5 font-semibold">Cliente & Contato</th>
              <th className="px-5 py-3.5 font-semibold">Tipo & Endereço</th>
              <th className="px-5 py-3.5 font-semibold">Itens</th>
              <th className="px-5 py-3.5 font-semibold">Total</th>
              <th className="px-5 py-3.5 font-semibold">Status Atual</th>
              <th className="px-5 py-3.5 font-semibold">Avançar Status</th>
              <th className="px-5 py-3.5 font-semibold text-right">Ações</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-800/80">
            {orders.length === 0 ? (
              <tr>
                <td colSpan={9} className="px-6 py-12 text-center text-gray-500">
                  Nenhum pedido encontrado.
                </td>
              </tr>
            ) : (
              orders.map((order) => {
                const statusConfig = STATUS_CONFIG[order.status] || STATUS_CONFIG.recebido;
                return (
                  <tr key={order.id} className="hover:bg-gray-900/40 transition-colors">
                    <td className="px-5 py-4 font-bold text-red-400 text-base whitespace-nowrap">
                      #{order.orderNumber}
                    </td>
                    <td className="px-5 py-4 text-xs text-gray-400 whitespace-nowrap">
                      {formatElapsedTime(order.createdAt)}
                    </td>
                    <td className="px-5 py-4">
                      <div className="font-medium text-white">
                        {order.customerName || "Cliente"}
                      </div>
                      {order.customerPhone && (
                        <div className="text-xs text-gray-400 flex items-center gap-1 mt-0.5">
                          <Phone size={11} /> {order.customerPhone}
                        </div>
                      )}
                      {order.rawMessage && (
                        <button
                          onClick={() => onViewRawMessage(order.rawMessage!)}
                          className="text-[10px] text-emerald-400 hover:underline flex items-center gap-1 mt-1"
                        >
                          <MessageCircle size={10} /> Ver msg WhatsApp
                        </button>
                      )}
                    </td>
                    <td className="px-5 py-4">
                      {order.deliveryType === "delivery" ? (
                        <div>
                          <span className="inline-flex items-center gap-1 text-xs text-amber-300 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20 mb-1">
                            <Truck size={12} /> Delivery
                          </span>
                          {order.address && (
                            <p className="text-xs text-gray-300 max-w-xs">{order.address}</p>
                          )}
                          {order.neighborhood && (
                            <p className="text-[11px] text-gray-500">{order.neighborhood}</p>
                          )}
                        </div>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs text-blue-300 bg-blue-500/10 px-2 py-0.5 rounded border border-blue-500/20">
                          <ShoppingBag size={12} /> Balcão
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-4 text-xs max-w-xs text-gray-300">
                      {order.items.map((i) => `${i.qty}x ${i.name}`).join(", ")}
                    </td>
                    <td className="px-5 py-4 font-bold text-emerald-400 whitespace-nowrap">
                      R$ {order.total.toFixed(2).replace(".", ",")}
                    </td>
                    <td className="px-5 py-4 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full border ${statusConfig.badge}`}
                      >
                        <span className={`w-1.5 h-1.5 rounded-full ${statusConfig.dot}`} />
                        {statusConfig.label}
                      </span>
                    </td>
                    <td className="px-5 py-4 whitespace-nowrap">
                      {order.status === "recebido" && (
                        <button
                          onClick={() => onAdvanceStatus(order, "preparando")}
                          className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium px-2.5 py-1.5 rounded-lg transition-colors flex items-center gap-1"
                        >
                          Iniciar Preparo <ArrowRight size={12} />
                        </button>
                      )}
                      {order.status === "preparando" && (
                        <button
                          onClick={() => onAdvanceStatus(order, "pronto")}
                          className="bg-cyan-600 hover:bg-cyan-700 text-white text-xs font-medium px-2.5 py-1.5 rounded-lg transition-colors flex items-center gap-1"
                        >
                          Pedido Pronto <ArrowRight size={12} />
                        </button>
                      )}
                      {order.status === "pronto" && (
                        <button
                          onClick={() => onAdvanceStatus(order, "em_entrega")}
                          className="bg-purple-600 hover:bg-purple-700 text-white text-xs font-medium px-2.5 py-1.5 rounded-lg transition-colors flex items-center gap-1"
                        >
                          Despachar Motoboy <ArrowRight size={12} />
                        </button>
                      )}
                      {order.status === "em_entrega" && (
                        <button
                          onClick={() => onAdvanceStatus(order, "entregue")}
                          className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium px-2.5 py-1.5 rounded-lg transition-colors flex items-center gap-1"
                        >
                          Finalizar Pedido <CheckCircle2 size={12} />
                        </button>
                      )}
                      {order.status === "entregue" && (
                        <span className="text-xs text-gray-500 italic">Concluído</span>
                      )}
                      {order.status === "cancelado" && (
                        <span className="text-xs text-rose-400 italic">Cancelado</span>
                      )}
                    </td>
                    <td className="px-5 py-4 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => onEditOrder(order)}
                          className="p-1.5 text-amber-400 hover:bg-amber-500/10 rounded-lg transition-colors"
                          title="Editar Pedido"
                        >
                          <Edit2 size={16} />
                        </button>
                        {order.status === "entregue" && (
                          <button
                            onClick={() => onSendPostSale(order)}
                            className={`p-1.5 rounded-lg transition-colors ${
                              order.postSaleSentAt
                                ? "text-amber-400 bg-amber-500/10"
                                : "text-yellow-400 hover:bg-yellow-500/20"
                            }`}
                            title="Enviar pesquisa de satisfação e avaliação no Google pelo WhatsApp"
                          >
                            <Star
                              size={16}
                              className={order.postSaleSentAt ? "fill-amber-400" : ""}
                            />
                          </button>
                        )}
                        <button
                          onClick={() => onNotifyWhatsApp(order, order.status)}
                          className="p-1.5 text-emerald-400 hover:bg-emerald-500/10 rounded-lg transition-colors"
                          title="Notificar status no WhatsApp"
                        >
                          <MessageCircle size={16} />
                        </button>
                        <button
                          onClick={() => onPrintOrder(order)}
                          className="p-1.5 text-gray-400 hover:text-white hover:bg-gray-800 rounded-lg transition-colors"
                          title="Imprimir Comanda"
                        >
                          <Printer size={16} />
                        </button>
                        <button
                          onClick={() => onViewOrder(order)}
                          className="p-1.5 text-gray-400 hover:text-white hover:bg-gray-800 rounded-lg transition-colors"
                          title="Ver Detalhes"
                        >
                          <Eye size={16} />
                        </button>
                        <button
                          onClick={() => {
                            onRequestDeleteOrder({
                              isOpen: true,
                              title: `Deseja excluir o pedido #${order.orderNumber}?`,
                              description: `Esta ação removerá o pedido de ${order.customerName || "Cliente"} definitivamente do histórico do sistema.`,
                              confirmText: "Sim, Excluir Pedido",
                              variant: "danger",
                              onConfirm: () => {
                                onCloseConfirmModal();
                                void onDeleteOrder(order.id).then((ok) => {
                                  if (!ok) return;
                                  showToast(
                                    `Pedido #${order.orderNumber} excluído`,
                                    "O pedido foi removido com sucesso.",
                                    "info",
                                  );
                                });
                              },
                            });
                          }}
                          className="p-1.5 text-gray-400 hover:text-rose-400 hover:bg-gray-800 rounded-lg transition-colors"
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
