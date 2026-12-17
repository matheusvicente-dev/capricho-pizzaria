import { X } from "lucide-react";
import type { OrderRecord } from "@/lib/orders";
import { formatCurrencyBRL } from "@/components/admin/analytics/metrics";

interface AnalyticsOrderModalsProps {
  viewingOrder: OrderRecord | null;
  onCloseViewingOrder: () => void;
}

function OrderDetailsModal({ order, onClose }: { order: OrderRecord; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm animate-fade-in">
      <div className="bg-gray-900 border border-gray-800 rounded-2xl w-full max-w-lg p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-gray-800 pb-4 mb-4">
          <div>
            <span className="text-xs font-bold uppercase text-red-400 tracking-wider">
              Capricho Pizzaria
            </span>
            <h3 className="text-2xl font-bold text-white">Pedido #{order.orderNumber}</h3>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-white p-1">
            <X size={20} />
          </button>
        </div>

        <div className="space-y-4 text-sm text-gray-300">
          <div className="flex justify-between py-1 border-b border-gray-800/60">
            <span className="text-gray-400">Data e Hora:</span>
            <span className="text-white font-medium">
              {new Date(order.createdAt).toLocaleString("pt-BR")}
            </span>
          </div>

          <div className="flex justify-between py-1 border-b border-gray-800/60">
            <span className="text-gray-400">Cliente:</span>
            <span className="text-white font-medium">
              {order.customerName || "Cliente"}{" "}
              {order.customerPhone ? `(${order.customerPhone})` : ""}
            </span>
          </div>

          <div className="flex justify-between py-1 border-b border-gray-800/60">
            <span className="text-gray-400">Tipo de Entrega:</span>
            <span className="text-white font-medium capitalize">
              {order.deliveryType === "delivery" ? "Delivery" : "Retirada no Balcão"}
            </span>
          </div>

          {order.deliveryType === "delivery" && order.address && (
            <div className="py-1 border-b border-gray-800/60">
              <span className="text-gray-400 block text-xs mb-1">Endereço de Entrega:</span>
              <p className="text-white font-medium">
                {order.address} {order.neighborhood ? `- ${order.neighborhood}` : ""}
              </p>
            </div>
          )}

          <div>
            <span className="text-gray-400 block text-xs uppercase tracking-wider mb-2 font-semibold">
              Itens do Pedido:
            </span>
            <div className="bg-gray-950 rounded-xl p-3 divide-y divide-gray-800/80 border border-gray-800">
              {order.items.map((item, i) => (
                <div
                  key={i}
                  className="py-2 first:pt-0 last:pb-0 flex justify-between items-center text-xs"
                >
                  <div>
                    <span className="font-semibold text-white">
                      {item.qty}x {item.name}
                    </span>
                    {item.size && item.size !== "unica" && (
                      <span className="text-gray-400 capitalize"> ({item.size})</span>
                    )}
                    {item.adicionais && item.adicionais.length > 0 && (
                      <p className="text-[11px] text-amber-300">
                        + {item.adicionais.map((a) => a.name).join(", ")}
                      </p>
                    )}
                    {item.obs && (
                      <p className="text-[11px] text-gray-400 italic">Obs: {item.obs}</p>
                    )}
                  </div>
                  <span className="text-emerald-400 font-bold">
                    R$ {formatCurrencyBRL(item.qty * item.price)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-2 space-y-1">
            <div className="flex justify-between text-xs text-gray-400">
              <span>Subtotal:</span>
              <span>R$ {formatCurrencyBRL(order.subtotal)}</span>
            </div>
            {order.discount && order.discount > 0 ? (
              <div className="flex justify-between text-xs text-emerald-400">
                <span>Desconto{order.couponCode ? ` (${order.couponCode})` : ""}:</span>
                <span>- R$ {formatCurrencyBRL(order.discount)}</span>
              </div>
            ) : null}
            {order.deliveryType === "delivery" && (
              <div className="flex justify-between text-xs text-gray-400">
                <span>Taxa de Entrega:</span>
                <span>R$ {formatCurrencyBRL(order.deliveryFee)}</span>
              </div>
            )}
            <div className="flex justify-between text-base font-bold text-white pt-2 border-t border-gray-800">
              <span>Total:</span>
              <span className="text-emerald-400 font-display text-lg">
                R$ {formatCurrencyBRL(order.total)}
              </span>
            </div>
          </div>

          <div className="flex justify-between items-center text-xs pt-2">
            <span className="text-gray-400">Forma de Pagamento:</span>
            <span className="font-semibold uppercase text-white bg-gray-800 px-2 py-1 rounded">
              {order.paymentMethod} {order.changeFor ? `(Troco p/ R$ ${order.changeFor})` : ""}
            </span>
          </div>
        </div>

        <div className="mt-6 flex justify-end">
          <button
            onClick={onClose}
            className="bg-gray-800 hover:bg-gray-700 text-white px-5 py-2 rounded-lg text-sm font-semibold transition-colors"
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
}

/** Detalhe do pedido no histórico (lançar pedido fica na tela Pedidos, com conferência). */
export function AnalyticsOrderModals({
  viewingOrder,
  onCloseViewingOrder,
}: AnalyticsOrderModalsProps) {
  return viewingOrder ? (
    <OrderDetailsModal order={viewingOrder} onClose={onCloseViewingOrder} />
  ) : null;
}
