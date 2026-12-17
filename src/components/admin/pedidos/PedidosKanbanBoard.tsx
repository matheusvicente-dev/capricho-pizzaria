import type React from "react";
import { Minus, Plus, Settings, type LucideIcon } from "lucide-react";
import type { OrderRecord, OrderStatus } from "@/lib/orders";
import { OrderKanbanCard } from "@/components/admin/pedidos/OrderKanbanCard";
import type { ShowToastFn } from "@/components/admin/pedidos/shared";

export interface KanbanColumnDescriptor {
  id: OrderStatus;
  title: string;
  icon: LucideIcon;
  orders: OrderRecord[];
  config: {
    label: string;
    badge: string;
    border: string;
    bg: string;
    dot: string;
    text: string;
  };
  nextStatus: OrderStatus | null;
  nextLabel: string;
}

interface PedidosKanbanBoardProps {
  kanbanRowRef: React.RefObject<HTMLDivElement | null>;
  columnWidthMode: "custom" | "auto";
  columnWidths: Record<string, number>;
  kanbanColumns: KanbanColumnDescriptor[];
  couriers: string[];
  onToggleCompletedColumn: () => void;
  onStepColumnWidth: (id: string, delta: number) => void;
  onStartResizing: (id: string, side: "left" | "right", e: React.MouseEvent) => void;
  onAdvanceStatus: (order: OrderRecord, targetStatus: OrderStatus) => void;
  onSendPostSale: (order: OrderRecord) => void;
  onNotifyWhatsApp: (order: OrderRecord, targetStatus: OrderStatus) => void;
  onAssignCourier: (orderId: string, courierName: string) => void;
  onOpenCouriersModal: () => void;
  onViewRawMessage: (raw: string) => void;
  onEditOrder: (order: OrderRecord) => void;
  onPrintOrder: (order: OrderRecord) => void;
  onViewOrder: (order: OrderRecord) => void;
  onRequestCancel: (order: OrderRecord) => void;
  showToast: ShowToastFn;
}

export function PedidosKanbanBoard({
  kanbanRowRef,
  columnWidthMode,
  columnWidths,
  kanbanColumns,
  couriers,
  onToggleCompletedColumn,
  onStepColumnWidth,
  onStartResizing,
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
}: PedidosKanbanBoardProps) {
  return (
    <div>
      <div
        ref={kanbanRowRef}
        className={
          columnWidthMode === "custom"
            ? "flex gap-4 items-start w-full overflow-hidden pb-6 select-text"
            : "grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-4 items-start select-text"
        }
      >
        {kanbanColumns.map((column) => {
          const Icon = column.icon;
          const colWidth = columnWidths[column.id] || 320;
          const isCompletedCol = column.id === "entregue";
          return (
            <div
              key={column.id}
              style={
                columnWidthMode === "custom"
                  ? {
                      flex: `${colWidth} 1 0%`,
                      minWidth: "180px",
                    }
                  : undefined
              }
              className={`relative rounded-2xl flex flex-col shadow-xl overflow-hidden group/col ${
                isCompletedCol
                  ? "ml-3 bg-emerald-950/20 border-2 border-emerald-500/40 ring-2 ring-emerald-500/15 shadow-emerald-950/40"
                  : "bg-gray-950/90 border border-gray-800/80"
              }`}
            >
              {isCompletedCol ? (
                <div className="bg-emerald-600/25 border-b border-emerald-500/30 px-3.5 py-1 text-[10px] font-extrabold uppercase tracking-widest text-emerald-300 flex items-center justify-between">
                  <span>✅ Histórico de Entregues</span>
                  <button
                    type="button"
                    onClick={onToggleCompletedColumn}
                    className="bg-emerald-500/20 hover:bg-emerald-500/40 px-2 py-0.5 rounded text-[9px] border border-emerald-400/40 text-emerald-200 transition-colors cursor-pointer"
                    title="Guardar esta coluna de Concluídos Hoje"
                  >
                    Guardar Coluna ✕
                  </button>
                </div>
              ) : (
                <div className="bg-gray-900/80 border-b border-gray-800/60 px-3.5 py-1 text-[10px] font-bold uppercase tracking-wider text-gray-400 flex items-center justify-between">
                  <span>🔥 Fila Ativa de Produção</span>
                  <span className="text-[9px] text-gray-500">Em Andamento</span>
                </div>
              )}

              <div
                className={`p-3.5 border-b flex items-center justify-between select-none ${
                  isCompletedCol
                    ? "border-emerald-500/30 bg-emerald-950/40"
                    : "border-gray-800/80 bg-gray-900/40"
                }`}
              >
                <div className="flex items-center gap-2 truncate">
                  <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${column.config.dot}`} />
                  <h3 className="font-bold text-white text-sm flex items-center gap-1.5 truncate">
                    <Icon size={16} className={`shrink-0 ${column.config.text}`} />
                    <span className="truncate">{column.title}</span>
                  </h3>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {columnWidthMode === "custom" && (
                    <div
                      className="flex items-center bg-gray-950 border border-gray-800 rounded-md px-1 py-0.5 text-[10px] text-gray-400 gap-0.5"
                      title="Ajustar largura desta coluna (-/+ 30px)"
                    >
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onStepColumnWidth(column.id, -30);
                        }}
                        className="px-1 hover:text-white transition-colors"
                        title="Diminuir largura"
                      >
                        <Minus size={10} />
                      </button>
                      <span className="font-mono text-[10px] text-gray-300 px-0.5">
                        {colWidth}px
                      </span>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onStepColumnWidth(column.id, 30);
                        }}
                        className="px-1 hover:text-white transition-colors"
                        title="Aumentar largura"
                      >
                        <Plus size={10} />
                      </button>
                    </div>
                  )}

                  <span
                    className={`px-2 py-0.5 rounded-full text-xs font-bold border ${column.config.badge}`}
                  >
                    {column.orders.length}
                  </span>
                </div>
              </div>

              <div className="p-3 flex-1 space-y-3">
                {column.id === "pronto" && (
                  <div className="bg-cyan-950/30 border border-cyan-500/30 rounded-xl p-2.5 flex items-center justify-between gap-2">
                    <div className="text-[11px] text-cyan-200 leading-tight">
                      <span className="font-bold block">🛵 Fila de Despacho</span>
                      <span className="text-cyan-300/80 text-[10px]">
                        {couriers.length} motoboy(s) cadastrado(s)
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={onOpenCouriersModal}
                      className="bg-cyan-600 hover:bg-cyan-500 text-white font-semibold px-2.5 py-1.5 rounded-lg text-[11px] flex items-center gap-1 shrink-0 transition-colors shadow"
                    >
                      <Settings size={12} /> Configurar Motoboys
                    </button>
                  </div>
                )}

                {column.orders.length === 0 ? (
                  <div className="py-12 text-center text-gray-500 text-xs">
                    {column.id === "pronto"
                      ? "Nenhum pedido pronto aguardando motoboy."
                      : "Nenhum pedido nesta etapa."}
                  </div>
                ) : (
                  column.orders.map((order) => (
                    <OrderKanbanCard
                      key={order.id}
                      order={order}
                      isCompletedCol={isCompletedCol}
                      nextStatus={column.nextStatus}
                      nextLabel={column.nextLabel}
                      couriers={couriers}
                      assignedCourier={order.courier || ""}
                      isPostSaleSent={Boolean(order.postSaleSentAt)}
                      onAdvanceStatus={onAdvanceStatus}
                      onSendPostSale={onSendPostSale}
                      onNotifyWhatsApp={onNotifyWhatsApp}
                      onAssignCourier={onAssignCourier}
                      onOpenCouriersModal={onOpenCouriersModal}
                      onViewRawMessage={onViewRawMessage}
                      onEditOrder={onEditOrder}
                      onPrintOrder={onPrintOrder}
                      onViewOrder={onViewOrder}
                      onRequestCancel={onRequestCancel}
                      showToast={showToast}
                    />
                  ))
                )}
              </div>

              {columnWidthMode === "custom" && (
                <div
                  onMouseDown={(e) => onStartResizing(column.id, "left", e)}
                  className="absolute left-0 top-0 bottom-0 w-3 cursor-col-resize z-20 flex items-center justify-center opacity-0 group-hover/col:opacity-100 hover:opacity-100 transition-opacity select-none group/handleL hover:bg-red-500/10"
                  title="Clique e arraste pela esquerda para redimensionar esta coluna"
                >
                  <div className="w-1 h-10 rounded-full bg-gray-600 group-hover/handleL:bg-red-500 group-hover/handleL:h-16 transition-all shadow-md" />
                </div>
              )}

              {columnWidthMode === "custom" && (
                <div
                  onMouseDown={(e) => onStartResizing(column.id, "right", e)}
                  className="absolute right-0 top-0 bottom-0 w-3 cursor-col-resize z-20 flex items-center justify-center opacity-0 group-hover/col:opacity-100 hover:opacity-100 transition-opacity select-none group/handleR hover:bg-red-500/10"
                  title="Clique e arraste pela direita para redimensionar esta coluna"
                >
                  <div className="w-1 h-10 rounded-full bg-gray-600 group-hover/handleR:bg-red-500 group-hover/handleR:h-16 transition-all shadow-md" />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
