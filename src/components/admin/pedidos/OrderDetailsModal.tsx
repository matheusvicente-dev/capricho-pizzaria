import { Edit2, MessageCircle, Printer, X } from "lucide-react";
import type { OrderRecord } from "@/lib/orders";
import { STATUS_CONFIG } from "./shared";

export interface OrderDetailsModalProps {
  order: OrderRecord | null;
  onClose: () => void;
  onEdit: (order: OrderRecord) => void;
  onPrint: (order: OrderRecord) => void;
}

export function OrderDetailsModal({ order, onClose, onEdit, onPrint }: OrderDetailsModalProps) {
  if (!order) return null;

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-gray-950 border border-gray-800 rounded-2xl w-full max-w-lg p-6 shadow-2xl">
        <div className="flex items-center justify-between pb-4 border-b border-gray-800 mb-4">
          <div className="flex items-center gap-2">
            <h3 className="font-extrabold text-white text-lg">Pedido #{order.orderNumber}</h3>
            <span
              className={`px-2 py-0.5 rounded-full text-xs font-bold border ${STATUS_CONFIG[order.status]?.badge}`}
            >
              {STATUS_CONFIG[order.status]?.label}
            </span>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-white">
            <X size={18} />
          </button>
        </div>

        <div className="space-y-3 text-xs">
          {/* MENSAGEM DO WHATSAPP SE EXISTIR */}
          {order.rawMessage && (
            <div className="bg-gray-900/90 p-3 rounded-xl border border-emerald-500/30">
              <div className="flex items-center justify-between mb-1">
                <span className="font-bold text-emerald-400 flex items-center gap-1">
                  <MessageCircle size={13} /> Texto Original Recebido no WhatsApp:
                </span>
              </div>
              <div className="bg-gray-950 p-2 rounded text-gray-300 font-mono whitespace-pre-wrap max-h-24 overflow-y-auto">
                {order.rawMessage}
              </div>
            </div>
          )}

          <div className="bg-gray-900/60 p-3 rounded-xl border border-gray-800/80">
            <p className="text-gray-400">
              Cliente: <strong className="text-white">{order.customerName || "Cliente"}</strong>
            </p>
            {order.customerPhone && (
              <p className="text-gray-400 mt-1">
                Telefone: <strong className="text-white">{order.customerPhone}</strong>
              </p>
            )}
            <p className="text-gray-400 mt-1">
              Tipo: <strong className="text-white uppercase">{order.deliveryType}</strong>
            </p>
            {order.address && (
              <p className="text-gray-400 mt-1">
                Endereço:{" "}
                <strong className="text-amber-300">
                  {order.address} ({order.neighborhood || ""})
                </strong>
              </p>
            )}
            <p className="text-gray-400 mt-1">
              Data:{" "}
              <span className="text-white">
                {new Date(order.createdAt).toLocaleString("pt-BR")}
              </span>
            </p>
          </div>

          <div className="bg-gray-900/60 p-3 rounded-xl border border-gray-800/80">
            <span className="text-gray-400 font-bold uppercase tracking-wider block mb-2">
              Itens Solicitados:
            </span>
            <div className="space-y-2">
              {order.items.map((it, idx) => (
                <div
                  key={idx}
                  className="flex justify-between border-b border-gray-800/60 pb-1.5 last:border-0 last:pb-0"
                >
                  <div>
                    <span className="font-bold text-white mr-1">{it.qty}x</span>
                    <span className="text-gray-200">{it.name}</span>
                    {it.size && it.size !== "unica" && (
                      <span className="text-gray-400 ml-1">({it.size})</span>
                    )}
                    {it.adicionais && it.adicionais.length > 0 && (
                      <p className="text-[10px] text-amber-400">
                        + {it.adicionais.map((a) => a.name).join(", ")}
                      </p>
                    )}
                    {it.obs && <p className="text-[10px] text-yellow-300/80">Obs: {it.obs}</p>}
                  </div>
                  <span className="font-semibold text-white">
                    R$ {(it.qty * it.price).toFixed(2).replace(".", ",")}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-gray-900/60 p-3 rounded-xl border border-gray-800/80 flex justify-between items-center text-sm">
            <div>
              <span className="text-gray-400 text-xs">Forma de Pagamento:</span>
              <p className="font-bold text-white uppercase">{order.paymentMethod}</p>
            </div>
            <div className="text-right">
              <span className="text-gray-400 text-xs">Total do Pedido:</span>
              <p className="font-extrabold text-emerald-400 text-lg">
                R$ {order.total.toFixed(2).replace(".", ",")}
              </p>
            </div>
          </div>
        </div>

        <div className="flex justify-between items-center gap-2 mt-5 pt-3 border-t border-gray-800">
          <button
            type="button"
            onClick={() => {
              onEdit(order);
              onClose();
            }}
            className="flex items-center gap-1.5 text-xs text-amber-300 hover:text-amber-200 bg-amber-500/10 px-3 py-2 rounded-lg border border-amber-500/30"
          >
            <Edit2 size={14} /> Editar Pedido
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onPrint(order);
                onClose();
              }}
              className="flex items-center gap-1.5 text-xs text-gray-300 hover:text-white bg-gray-900 px-3 py-2 rounded-lg border border-gray-800"
            >
              <Printer size={14} /> Imprimir Comanda
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-gray-800 text-white rounded-lg text-xs font-semibold hover:bg-gray-700"
            >
              Fechar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
