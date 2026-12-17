import { memo } from "react";
import {
  ArrowRight,
  Clock,
  Edit2,
  Eye,
  MapPin,
  MessageCircle,
  Phone,
  Plus,
  Printer,
  ShoppingBag,
  Star,
  Truck,
  X,
} from "lucide-react";
import type { OrderRecord, OrderStatus } from "@/lib/orders";
import { getOrderSlaBadge, type ShowToastFn } from "./shared";

export interface OrderKanbanCardProps {
  order: OrderRecord;
  isCompletedCol: boolean;
  nextStatus: OrderStatus | null;
  nextLabel: string;
  couriers: string[];
  assignedCourier: string;
  isPostSaleSent: boolean;
  onAdvanceStatus: (order: OrderRecord, targetStatus: OrderStatus) => void;
  onSendPostSale: (order: OrderRecord) => void;
  onNotifyWhatsApp: (order: OrderRecord, targetStatus: OrderStatus) => void;
  onAssignCourier: (orderId: string, courier: string) => void;
  onOpenCouriersModal: () => void;
  onViewRawMessage: (rawMessage: string) => void;
  onEditOrder: (order: OrderRecord) => void;
  onPrintOrder: (order: OrderRecord) => void;
  onViewOrder: (order: OrderRecord) => void;
  onRequestCancel: (order: OrderRecord) => void;
  showToast: ShowToastFn;
}

export const OrderKanbanCard = memo(function OrderKanbanCard({
  order,
  isCompletedCol,
  nextStatus,
  nextLabel,
  couriers,
  assignedCourier,
  isPostSaleSent,
  onAdvanceStatus,
  onSendPostSale,
  onNotifyWhatsApp,
  onAssignCourier,
  onOpenCouriersModal,
  onViewRawMessage,
  onEditOrder,
  onPrintOrder,
  onViewOrder,
  onRequestCancel,
  showToast,
}: OrderKanbanCardProps) {
  const sla = getOrderSlaBadge(order.createdAt, order.status);

  return (
    <div
      className={`rounded-xl p-4 border transition-all shadow-md ${
        isCompletedCol
          ? "bg-emerald-950/25 border-emerald-500/30 hover:border-emerald-500/50"
          : sla.isLate
            ? "bg-gray-900/90 border-rose-500/60 shadow-rose-950/20 ring-1 ring-rose-500/30 hover:border-gray-700"
            : order.status === "recebido"
              ? "bg-gray-900/90 border-amber-500/40 shadow-amber-950/10 ring-1 ring-amber-500/20 hover:border-gray-700"
              : "bg-gray-900/90 border-gray-800 hover:border-gray-700"
      }`}
    >
      {/* TOPO DO CARD: NÚMERO E TEMPO COM ALERTA SLA */}
      <div className="flex items-center justify-between gap-2 mb-2.5">
        <div className="flex items-center gap-2">
          <span className="font-extrabold text-base text-red-400">#{order.orderNumber}</span>
          {order.deliveryType === "delivery" ? (
            <span className="flex items-center gap-1 text-[11px] font-semibold text-amber-300 bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded">
              <Truck size={11} /> Delivery
            </span>
          ) : (
            <span className="flex items-center gap-1 text-[11px] font-semibold text-blue-300 bg-blue-500/10 border border-blue-500/20 px-2 py-0.5 rounded">
              <ShoppingBag size={11} /> Balcão
            </span>
          )}
        </div>
        <span
          className={`text-[10px] px-2 py-0.5 rounded-full border flex items-center gap-1 ${sla.badgeClass}`}
          title="Tempo decorrido desde a abertura do pedido (SLA)"
        >
          <Clock size={10} /> {sla.label}
        </span>
      </div>

      {/* DADOS DO CLIENTE */}
      <div className="mb-3">
        <div className="font-semibold text-white text-sm flex items-center justify-between">
          <span>{order.customerName || "Cliente"}</span>
          <span className="text-emerald-400 font-bold text-sm">
            R$ {order.total.toFixed(2).replace(".", ",")}
          </span>
        </div>
        {order.customerPhone && (
          <div className="text-xs text-gray-400 flex items-center gap-1 mt-0.5">
            <Phone size={11} className="text-gray-500" /> {order.customerPhone}
          </div>
        )}

        {/* ENDEREÇO CLARO E COMPLETO */}
        {order.deliveryType === "delivery" && order.address && (
          <div className="text-xs text-gray-300 mt-2 bg-gray-950/80 p-2.5 rounded-lg border border-gray-800">
            <div className="flex items-start gap-1.5">
              <MapPin size={13} className="text-amber-400 mt-0.5 shrink-0" />
              <div>
                <p className="font-medium text-amber-200 break-words">{order.address}</p>
                {order.neighborhood && (
                  <p className="text-[11px] text-gray-400 mt-0.5">Bairro: {order.neighborhood}</p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* BOTÃO PARA VER MENSAGEM ORIGINAL DO WHATSAPP SE EXISTIR */}
        {order.rawMessage && (
          <button
            onClick={() => onViewRawMessage(order.rawMessage!)}
            className="w-full mt-2 flex items-center justify-between text-[10px] bg-emerald-950/40 hover:bg-emerald-950/70 border border-emerald-500/30 text-emerald-300 px-2.5 py-1.5 rounded-lg transition-colors"
            title="Clique para ler a mensagem que o cliente enviou no WhatsApp"
          >
            <span className="flex items-center gap-1.5">
              <MessageCircle size={12} className="text-emerald-400" />
              Mensagem Original do WhatsApp
            </span>
            <span className="underline font-semibold">Ler texto completo</span>
          </button>
        )}
      </div>

      {/* ITENS DO PEDIDO */}
      <div className="bg-gray-950/80 rounded-lg p-2.5 border border-gray-800/80 mb-3 space-y-1.5 text-xs">
        {order.items.map((item, idx) => (
          <div key={idx} className="flex items-start justify-between gap-2">
            <div>
              <span className="font-bold text-white mr-1.5">{item.qty}x</span>
              <span className="text-gray-200 font-medium">{item.name}</span>
              {item.size && item.size !== "unica" && (
                <span className="text-[10px] text-gray-400 ml-1">({item.size})</span>
              )}
              {item.adicionais && item.adicionais.length > 0 && (
                <p className="text-[10px] text-amber-400 mt-0.5">
                  + {item.adicionais.map((a) => a.name).join(", ")}
                </p>
              )}
            </div>
            <span className="text-gray-400 font-medium shrink-0">
              R$ {(item.qty * item.price).toFixed(2).replace(".", ",")}
            </span>
          </div>
        ))}
        {order.notes && (
          <p className="text-[11px] text-yellow-300/90 pt-1 border-t border-gray-800/60 italic">
            Obs: {order.notes}
          </p>
        )}
      </div>

      {/* FORMA DE PAGAMENTO */}
      <div className="flex items-center justify-between text-[11px] text-gray-400 mb-2.5 px-1">
        <span>
          Pagamento: <strong className="text-white uppercase">{order.paymentMethod}</strong>
        </span>
        {order.changeFor && <span className="text-amber-300">Troco p/ R$ {order.changeFor}</span>}
      </div>

      {/* SELETOR DE MOTOBOY / ENTREGADOR (PARA PEDIDOS DELIVERY) */}
      {order.deliveryType === "delivery" && (
        <div
          className={`flex items-center justify-between gap-1.5 rounded-lg px-2.5 py-1.5 mb-3 text-[11px] border ${
            order.status === "pronto"
              ? "bg-cyan-950/40 border-cyan-500/40 ring-1 ring-cyan-500/20"
              : "bg-gray-950/90 border-gray-800"
          }`}
        >
          <span className="text-gray-300 flex items-center gap-1 shrink-0 font-medium">
            <Truck size={12} className="text-purple-400" /> Motoboy:
          </span>
          <div className="flex items-center gap-1 min-w-0 flex-1 justify-end">
            <select
              value={assignedCourier}
              onChange={(e) => {
                onAssignCourier(order.id, e.target.value);
                if (e.target.value) {
                  showToast(
                    `Motoboy vinculado ao pedido #${order.orderNumber}`,
                    `Entregador selecionado: ${e.target.value}`,
                    "info",
                  );
                }
              }}
              className="bg-gray-900 border border-gray-700 text-purple-200 rounded px-2 py-0.5 text-[11px] font-semibold focus:outline-none focus:border-purple-500 max-w-[140px] truncate cursor-pointer"
            >
              <option value="">Escolher motoboy...</option>
              {couriers.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={onOpenCouriersModal}
              className="p-1 bg-purple-500/15 hover:bg-purple-500/30 text-purple-300 border border-purple-500/30 rounded transition-colors shrink-0"
              title="Cadastrar ou configurar motoboys"
            >
              <Plus size={12} />
            </button>
          </div>
        </div>
      )}

      {/* BOTÕES DE AÇÃO DO CARD */}
      <div className="space-y-2 pt-2 border-t border-gray-800">
        {/* BOTÃO PRINCIPAL DE AVANÇAR ETAPA */}
        {nextStatus && (
          <button
            onClick={() => onAdvanceStatus(order, nextStatus)}
            className="w-full flex items-center justify-center gap-1.5 bg-red-600 hover:bg-red-700 text-white font-semibold py-2 px-3 rounded-lg text-xs transition-colors shadow-md"
          >
            <span>{nextLabel}</span>
            <ArrowRight size={14} />
          </button>
        )}

        {/* BOTÃO PÓS-VENDA & AVALIAÇÃO GOOGLE (EM PEDIDOS ENTREGUES/CONCLUÍDOS) */}
        {order.status === "entregue" && (
          <button
            type="button"
            onClick={() => onSendPostSale(order)}
            className={`w-full flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-lg text-xs font-semibold transition-all ${
              isPostSaleSent
                ? "bg-amber-500/10 text-amber-300 border border-amber-500/30 hover:bg-amber-500/20"
                : "bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-black shadow-md font-bold"
            }`}
            title="Enviar pesquisa de satisfação e pedido de avaliação 5 estrelas do Google no WhatsApp"
          >
            <Star
              size={13}
              className={isPostSaleSent ? "fill-amber-400 text-amber-400" : "fill-black text-black"}
            />
            <span>{isPostSaleSent ? "Pós-Venda Enviado ✓" : "⭐ Enviar Pós-Venda (Google)"}</span>
          </button>
        )}

        {/* AÇÕES SECUNDÁRIAS (EDITAR, WHATSAPP, IMPRIMIR, DETALHES) */}
        <div className="flex items-center gap-1.5">
          {/* BOTÃO EDITAR PEDIDO */}
          <button
            onClick={() => onEditOrder(order)}
            className="flex items-center justify-center gap-1 bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-500/30 py-1.5 px-2.5 rounded-lg text-[11px] font-medium transition-colors"
            title="Editar informações do pedido"
          >
            <Edit2 size={13} />
            <span>Editar</span>
          </button>

          {/* BOTÃO NOTIFICAR STATUS NO WHATSAPP (PRESENTE EM TODAS AS COLUNAS E PEDIDOS) */}
          <button
            onClick={() => onNotifyWhatsApp(order, order.status)}
            className="flex-1 flex items-center justify-center gap-1 bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/30 py-1.5 px-2 rounded-lg text-[11px] font-medium transition-colors"
            title="Notificar cliente no WhatsApp sobre o status deste pedido"
          >
            <MessageCircle size={13} /> Notificar
          </button>
          <button
            onClick={() => onPrintOrder(order)}
            className="flex items-center justify-center gap-1 bg-gray-800 hover:bg-gray-700 text-gray-200 border border-gray-700 py-1.5 px-2.5 rounded-lg text-[11px] font-medium transition-colors"
            title="Imprimir comanda de cozinha/motoboy"
          >
            <Printer size={13} />
          </button>
          <button
            onClick={() => onViewOrder(order)}
            className="flex items-center justify-center gap-1 bg-gray-800 hover:bg-gray-700 text-gray-200 border border-gray-700 py-1.5 px-2.5 rounded-lg text-[11px] font-medium transition-colors"
            title="Ver detalhes completos"
          >
            <Eye size={13} />
          </button>
          {order.status !== "cancelado" && (
            <button
              onClick={() => onRequestCancel(order)}
              className="flex items-center justify-center p-1.5 text-gray-500 hover:text-rose-400 transition-colors"
              title="Cancelar Pedido"
            >
              <X size={13} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
});
