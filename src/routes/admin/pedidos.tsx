import { createFileRoute } from "@tanstack/react-router";
import { AlertCircle, CheckCircle2, Clock, Copy, Flame, Truck, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast as sonnerToast } from "sonner";
import { AdminShell } from "@/components/admin/layout/AdminShell";
import { MotoboySettlementModal } from "@/components/admin/finance/MotoboySettlementModal";
import { ConfirmActionModal } from "@/components/admin/pedidos/ConfirmActionModal";
import { CouriersConfigModal } from "@/components/admin/pedidos/CouriersConfigModal";
import { EditOrderModal } from "@/components/admin/pedidos/EditOrderModal";
import { ManualOrderModal } from "@/components/admin/pedidos/ManualOrderModal";
import { OrderDetailsModal } from "@/components/admin/pedidos/OrderDetailsModal";
import { PasteWhatsAppModal } from "@/components/admin/pedidos/PasteWhatsAppModal";
import { PedidosHeader } from "@/components/admin/pedidos/PedidosHeader";
import { PedidosKanbanBoard } from "@/components/admin/pedidos/PedidosKanbanBoard";
import { PedidosTableView } from "@/components/admin/pedidos/PedidosTableView";
import { RawWhatsAppModal } from "@/components/admin/pedidos/RawWhatsAppModal";
import { useKanbanLayout } from "@/components/admin/pedidos/useKanbanLayout";
import {
  STATUS_CONFIG,
  type ConfirmActionConfig,
  type MenuCatalogItem,
  type ShowToastFn,
} from "@/components/admin/pedidos/shared";
import { ThermalReceiptModal } from "@/components/admin/receipts/ThermalReceiptModal";
import { bebidas, doces, salgadas } from "@/data/pizzas";
import { type Neighborhood, useNeighborhoods, useProducts } from "@/data/queries";
import { getWebhookConfig, triggerWhatsAppWebhook } from "@/lib/core/notifications";
import {
  buildWhatsAppPostSaleMessage,
  formatStatusWhatsAppText,
  useOrdersStore,
  type OrderRecord,
  type OrderStatus,
} from "@/lib/orders";
import { useStoreOps } from "@/lib/store/store-ops";

export const Route = createFileRoute("/admin/pedidos")({
  component: AdminPedidosPage,
});

function AdminPedidosPage() {
  const { ops, updateTimeEstimates, addCourier, removeCourier } = useStoreOps();
  const [isMotoboySettlementOpen, setIsMotoboySettlementOpen] = useState(false);
  const [settlementCourier, setSettlementCourier] = useState<string | undefined>(undefined);

  const {
    orders,
    realtimeConnected,
    createOrder,
    updateOrder,
    updateOrderStatus,
    setOrderCourier,
    markOrderPostSaleSent,
    deleteOrder,
    playOrderAlertSound,
    buildWhatsAppStatusMessage,
    parseWhatsAppOrderText,
  } = useOrdersStore();

  const [toast, setToast] = useState<{
    type: "success" | "info" | "warning";
    title: string;
    message?: string;
  } | null>(null);

  const showToast = useCallback<ShowToastFn>((title, message, type = "success") => {
    setToast({ title, message, type });
    setTimeout(() => {
      setToast((prev) => (prev?.title === title ? null : prev));
    }, 4000);
  }, []);

  const marketingSettingsRef = useRef(ops.marketingSettings);

  useEffect(() => {
    marketingSettingsRef.current = ops.marketingSettings;
  }, [ops.marketingSettings]);

  const handleAssignCourier = useCallback(
    (orderId: string, courierName: string) => {
      void setOrderCourier(orderId, courierName);
    },
    [setOrderCourier],
  );

  const handleSendPostSale = useCallback(
    (order: OrderRecord) => {
      const url = buildWhatsAppPostSaleMessage(
        order,
        marketingSettingsRef.current?.postSaleTemplate,
        marketingSettingsRef.current?.googleReviewUrl,
      );
      void markOrderPostSaleSent(order.id);
      window.open(url, "_blank");
      showToast(
        "Pesquisa pós-venda aberta!",
        `Mensagem com avaliação do Google gerada para #${order.orderNumber}.`,
      );
    },
    [markOrderPostSaleSent, showToast],
  );

  const [viewMode, setViewMode] = useState<"kanban" | "table">("kanban");
  const [searchQuery, setSearchQuery] = useState("");
  const [filterType, setFilterType] = useState<"all" | "delivery" | "pickup">("all");
  const [soundEnabled, setSoundEnabled] = useState(true);

  const {
    columnWidthMode,
    columnWidths,
    hideCompletedColumn,
    toggleCompletedColumn,
    kanbanRowRef,
    startResizing,
    stepColumnWidth,
    resetColumnWidths,
    isKdsFullscreen,
    toggleKdsFullscreen,
  } = useKanbanLayout(viewMode, showToast);

  const [viewingOrder, setViewingOrder] = useState<OrderRecord | null>(null);
  const [editingOrder, setEditingOrder] = useState<OrderRecord | null>(null);
  const [printingOrder, setPrintingOrder] = useState<OrderRecord | null>(null);
  const [viewingRawMessage, setViewingRawMessage] = useState<string | null>(null);
  const [isManualModalOpen, setIsManualModalOpen] = useState(false);
  const [isPasteModalOpen, setIsPasteModalOpen] = useState(false);
  const [isCouriersModalOpen, setIsCouriersModalOpen] = useState(false);

  const { data: dbNeighborhoods } = useNeighborhoods();
  const { data: dbProducts } = useProducts();

  // Só bairros cadastrados (taxa de verdade); antes caía numa lista de exemplo com taxas inventadas
  const neighborhoodsList = useMemo(
    () => (dbNeighborhoods ?? []).filter((n) => n.active !== false),
    [dbNeighborhoods],
  );

  const menuCatalog = useMemo<MenuCatalogItem[]>(() => {
    const map = new Map<string, MenuCatalogItem>();
    // Cardápio do banco manda; o fixo do código (preços antigos) só se o banco não carregar
    const useStaticMenu = !dbProducts || dbProducts.length === 0;

    for (const p of useStaticMenu ? salgadas : []) {
      map.set(p.name.toLowerCase(), {
        id: `salgada_${p.slug}`,
        name: p.name,
        category: "salgadas",
        broto: p.broto,
        grande: p.grande,
        price: p.grande,
      });
    }

    for (const p of useStaticMenu ? doces : []) {
      map.set(p.name.toLowerCase(), {
        id: `doce_${p.slug}`,
        name: p.name,
        category: "doces",
        broto: p.broto,
        grande: p.grande,
        price: p.grande,
      });
    }

    for (const b of useStaticMenu ? bebidas : []) {
      map.set(b.name.toLowerCase(), {
        id: `bebida_${b.slug}`,
        name: b.name,
        category: "bebidas",
        broto: null,
        grande: null,
        price: b.price,
      });
    }

    if (dbProducts && dbProducts.length > 0) {
      for (const p of dbProducts) {
        map.set(p.name.toLowerCase(), {
          id: p.id,
          name: p.name,
          category: p.category || "salgadas",
          broto: p.broto,
          grande: p.grande,
          price: p.price ?? p.grande ?? p.broto ?? 0,
        });
      }
    }

    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name));
  }, [dbProducts]);

  const [confirmModal, setConfirmModal] = useState<ConfirmActionConfig>({
    isOpen: false,
    title: "",
    description: "",
    confirmText: "Confirmar",
    variant: "danger",
    onConfirm: () => {},
  });

  const prevOrdersCountRef = useRef(orders.length);
  useEffect(() => {
    if (prevOrdersCountRef.current < orders.length && prevOrdersCountRef.current > 0) {
      if (soundEnabled) {
        playOrderAlertSound();
      }
    }
    prevOrdersCountRef.current = orders.length;
  }, [orders.length, soundEnabled, playOrderAlertSound]);

  // "Concluídos Hoje" é só de hoje; a lista do painel traz os 500 pedidos mais recentes
  const deliveredToday = useMemo(() => {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    return (o: OrderRecord) =>
      o.status === "entregue" && Date.parse(o.createdAt) >= startOfToday.getTime();
  }, []);

  const counts = useMemo(
    () => ({
      recebido: orders.filter((o) => o.status === "recebido").length,
      preparando: orders.filter((o) => o.status === "preparando").length,
      pronto: orders.filter((o) => o.status === "pronto").length,
      em_entrega: orders.filter((o) => o.status === "em_entrega").length,
      entregue: orders.filter(deliveredToday).length,
      cancelado: orders.filter((o) => o.status === "cancelado").length,
      ativos: orders.filter(
        (o) =>
          o.status === "recebido" ||
          o.status === "preparando" ||
          o.status === "pronto" ||
          o.status === "em_entrega",
      ).length,
    }),
    [orders, deliveredToday],
  );

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      if (filterType !== "all" && o.deliveryType !== filterType) return false;
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      const num =
        `#${o.orderNumber}`.toLowerCase().includes(q) || String(o.orderNumber).includes(q);
      const name = (o.customerName || "").toLowerCase().includes(q);
      const phone = (o.customerPhone || "").toLowerCase().includes(q);
      const items = o.items.some((i) => i.name.toLowerCase().includes(q));
      const neighborhood = (o.neighborhood || "").toLowerCase().includes(q);
      const addr = (o.address || "").toLowerCase().includes(q);
      return num || name || phone || items || neighborhood || addr;
    });
  }, [orders, filterType, searchQuery]);

  const kanbanColumns = useMemo(() => {
    const allCols = [
      {
        id: "recebido" as OrderStatus,
        title: "Novos Recebidos",
        icon: AlertCircle,
        orders: filteredOrders.filter((o) => o.status === "recebido"),
        config: STATUS_CONFIG.recebido,
        nextStatus: "preparando" as OrderStatus,
        nextLabel: "Iniciar Preparo 🍕",
      },
      {
        id: "preparando" as OrderStatus,
        title: "Em Preparo",
        icon: Clock,
        orders: filteredOrders.filter((o) => o.status === "preparando"),
        config: STATUS_CONFIG.preparando,
        nextStatus: "pronto" as OrderStatus,
        nextLabel: "Pedido Pronto (Ag. Motoboy) 🍕",
      },
      {
        id: "pronto" as OrderStatus,
        title: "Prontos (Ag. Motoboy)",
        icon: Flame,
        orders: filteredOrders.filter((o) => o.status === "pronto"),
        config: STATUS_CONFIG.pronto,
        nextStatus: "em_entrega" as OrderStatus,
        nextLabel: "Despachar c/ Motoboy 🛵",
      },
      {
        id: "em_entrega" as OrderStatus,
        title: "Saiu para Entrega",
        icon: Truck,
        orders: filteredOrders.filter((o) => o.status === "em_entrega"),
        config: STATUS_CONFIG.em_entrega,
        nextStatus: "entregue" as OrderStatus,
        nextLabel: "Confirmar Entrega ✅",
      },
      {
        id: "entregue" as OrderStatus,
        title: "Concluídos Hoje",
        icon: CheckCircle2,
        orders: filteredOrders.filter(deliveredToday),
        config: STATUS_CONFIG.entregue,
        nextStatus: null,
        nextLabel: "",
      },
    ];
    return hideCompletedColumn ? allCols.filter((c) => c.id !== "entregue") : allCols;
  }, [filteredOrders, hideCompletedColumn, deliveredToday]);

  const handleAdvanceStatus = useCallback(
    async (order: OrderRecord, targetStatus: OrderStatus) => {
      const updatedOrder: OrderRecord = { ...order, status: targetStatus };
      updateOrderStatus(order.id, targetStatus);
      if (soundEnabled) {
        playOrderAlertSound();
      }

      const whConfig = getWebhookConfig();
      if (
        whConfig.enabled &&
        whConfig.autoSendOnStatusChange &&
        whConfig.webhookUrl &&
        order.customerPhone
      ) {
        const msgText = formatStatusWhatsAppText(updatedOrder, targetStatus);
        const res = await triggerWhatsAppWebhook(updatedOrder, targetStatus, msgText);
        if (res.sent) {
          showToast(
            `Status atualizado & WhatsApp enviado!`,
            `Mensagem automática enviada via Webhook para ${order.customerName || order.customerPhone}.`,
            "success",
          );
          return;
        }
      }

      if (targetStatus === "preparando" || targetStatus === "recebido" || order.customerPhone) {
        const url = buildWhatsAppStatusMessage(updatedOrder, targetStatus);
        window.open(url, "_blank");
        showToast(
          `Status atualizado para ${STATUS_CONFIG[targetStatus]?.label || targetStatus}!`,
          "Mensagem automática aberta no WhatsApp para notificar o cliente.",
          "success",
        );
      }
    },
    [buildWhatsAppStatusMessage, playOrderAlertSound, showToast, soundEnabled, updateOrderStatus],
  );

  // `popup`: aba aberta no clique, antes de esperar o banco (tablet/celular bloqueiam depois)
  const handleNotifyWhatsApp = useCallback(
    async (order: OrderRecord, targetStatus: OrderStatus, popup?: Window | null) => {
      const whConfig = getWebhookConfig();
      if (whConfig.enabled && whConfig.webhookUrl && order.customerPhone) {
        const msgText = formatStatusWhatsAppText(order, targetStatus);
        const res = await triggerWhatsAppWebhook(order, targetStatus, msgText);
        if (res.sent) {
          popup?.close();
          showToast(
            "WhatsApp enviado via Webhook!",
            `Cliente ${order.customerName || ""} notificado automaticamente.`,
            "success",
          );
          return;
        }
      }
      const url = buildWhatsAppStatusMessage(order, targetStatus);
      if (popup && !popup.closed) popup.location.href = url;
      else window.open(url, "_blank");
    },
    [buildWhatsAppStatusMessage, showToast],
  );

  const handleOpenCouriersModal = useCallback(() => {
    setIsCouriersModalOpen(true);
  }, []);

  const handleRequestCancelOrder = useCallback(
    (order: OrderRecord) => {
      setConfirmModal({
        isOpen: true,
        title: `Cancelar o pedido #${order.orderNumber}?`,
        description: `O pedido do cliente ${order.customerName || "Cliente"} será cancelado. Você poderá consultá-lo na coluna de pedidos cancelados.`,
        confirmText: "Sim, Cancelar Pedido",
        variant: "danger",
        onConfirm: () => {
          setConfirmModal((prev) => ({ ...prev, isOpen: false }));
          void updateOrderStatus(order.id, "cancelado").then((ok) => {
            if (!ok) return;
            showToast(
              `Pedido #${order.orderNumber} cancelado`,
              "O status foi atualizado para cancelado.",
              "warning",
            );
          });
        },
      });
    },
    [showToast, updateOrderStatus],
  );

  // Pedido lançado no painel: só diz "criado" depois que o banco gravou e deu o número
  const handleCreateOrder = useCallback(
    async (draft: Omit<OrderRecord, "id" | "orderNumber" | "createdAt">): Promise<boolean> => {
      const popup = draft.customerPhone ? window.open("", "_blank") : null;
      try {
        const created = await createOrder(draft);
        if (soundEnabled) playOrderAlertSound();
        showToast(
          `Pedido #${created.orderNumber} criado com sucesso!`,
          "Disparando confirmação automática de recebimento no WhatsApp…",
          "success",
        );
        void handleNotifyWhatsApp(created, created.status, popup);
        return true;
      } catch (e) {
        popup?.close();
        sonnerToast.error(
          `Pedido NÃO foi criado: ${e instanceof Error ? e.message : "erro desconhecido"}`,
          { duration: 10000 },
        );
        return false;
      }
    },
    [createOrder, handleNotifyWhatsApp, playOrderAlertSound, showToast, soundEnabled],
  );

  const handleSaveEditedOrder = useCallback(
    async (updated: OrderRecord) => {
      if (!(await updateOrder(updated, editingOrder ?? undefined))) return;
      setEditingOrder(null);
      showToast(
        `Pedido #${updated.orderNumber} atualizado com sucesso!`,
        "Todas as alterações foram salvas com sucesso.",
        "success",
      );
    },
    [editingOrder, showToast, updateOrder],
  );

  return (
    <AdminShell active="pedidos" hideSidebar={isKdsFullscreen}>
      <div className="flex flex-col min-h-screen">
        <PedidosHeader
          isKdsFullscreen={isKdsFullscreen}
          soundEnabled={soundEnabled}
          onToggleSound={() => {
            const next = !soundEnabled;
            setSoundEnabled(next);
            if (next) playOrderAlertSound();
          }}
          viewMode={viewMode}
          onChangeViewMode={setViewMode}
          hideCompletedColumn={hideCompletedColumn}
          onToggleCompletedColumn={toggleCompletedColumn}
          onResetColumnWidths={resetColumnWidths}
          onOpenCouriersModal={handleOpenCouriersModal}
          onOpenSettlementModal={() => {
            setSettlementCourier(undefined);
            setIsMotoboySettlementOpen(true);
          }}
          onToggleKdsFullscreen={toggleKdsFullscreen}
          onOpenPasteModal={() => setIsPasteModalOpen(true)}
          onOpenManualModal={() => setIsManualModalOpen(true)}
          searchQuery={searchQuery}
          onSearchQueryChange={setSearchQuery}
          filterType={filterType}
          onFilterTypeChange={setFilterType}
          orders={orders}
          counts={counts}
          showToast={showToast}
          realtimeConnected={realtimeConnected}
        />

        <div className="flex-1 p-6 bg-gray-900/60">
          {viewMode === "kanban" ? (
            <PedidosKanbanBoard
              kanbanRowRef={kanbanRowRef}
              columnWidthMode={columnWidthMode}
              columnWidths={columnWidths}
              kanbanColumns={kanbanColumns}
              couriers={ops.couriers}
              onToggleCompletedColumn={toggleCompletedColumn}
              onStepColumnWidth={stepColumnWidth}
              onStartResizing={startResizing}
              onAdvanceStatus={handleAdvanceStatus}
              onSendPostSale={handleSendPostSale}
              onNotifyWhatsApp={handleNotifyWhatsApp}
              onAssignCourier={handleAssignCourier}
              onOpenCouriersModal={handleOpenCouriersModal}
              onViewRawMessage={setViewingRawMessage}
              onEditOrder={setEditingOrder}
              onPrintOrder={setPrintingOrder}
              onViewOrder={setViewingOrder}
              onRequestCancel={handleRequestCancelOrder}
              showToast={showToast}
            />
          ) : (
            <PedidosTableView
              orders={filteredOrders}
              onAdvanceStatus={handleAdvanceStatus}
              onSendPostSale={handleSendPostSale}
              onNotifyWhatsApp={handleNotifyWhatsApp}
              onViewRawMessage={setViewingRawMessage}
              onEditOrder={setEditingOrder}
              onPrintOrder={setPrintingOrder}
              onViewOrder={setViewingOrder}
              onRequestDeleteOrder={setConfirmModal}
              onDeleteOrder={deleteOrder}
              onCloseConfirmModal={() => setConfirmModal((prev) => ({ ...prev, isOpen: false }))}
              showToast={showToast}
            />
          )}
        </div>
      </div>

      <PasteWhatsAppModal
        isOpen={isPasteModalOpen}
        onClose={() => setIsPasteModalOpen(false)}
        menuCatalog={menuCatalog}
        neighborhoodsList={neighborhoodsList}
        parseWhatsAppOrderText={parseWhatsAppOrderText}
        onConfirmOrder={handleCreateOrder}
        showToast={showToast}
      />

      <EditOrderModal
        order={editingOrder}
        onClose={() => setEditingOrder(null)}
        onSave={handleSaveEditedOrder}
        menuCatalog={menuCatalog}
        neighborhoodsList={neighborhoodsList}
        showToast={showToast}
      />

      <RawWhatsAppModal
        rawMessage={viewingRawMessage}
        onClose={() => setViewingRawMessage(null)}
        showToast={showToast}
      />

      <ManualOrderModal
        isOpen={isManualModalOpen}
        onClose={() => setIsManualModalOpen(false)}
        onCreateOrder={handleCreateOrder}
        menuCatalog={menuCatalog}
        neighborhoodsList={neighborhoodsList}
        showToast={showToast}
      />

      <OrderDetailsModal
        order={viewingOrder}
        onClose={() => setViewingOrder(null)}
        onEdit={setEditingOrder}
        onPrint={setPrintingOrder}
      />

      <ThermalReceiptModal order={printingOrder} onClose={() => setPrintingOrder(null)} />

      {toast && (
        <div className="fixed top-6 right-6 z-[99999] flex items-center gap-3.5 bg-gray-950/95 border border-emerald-500/50 text-white px-5 py-3.5 rounded-2xl shadow-2xl shadow-emerald-950/60 backdrop-blur-xl animate-in slide-in-from-top-4 fade-in duration-300 max-w-md">
          <div
            className={`p-2.5 rounded-xl ${
              toast.type === "info"
                ? "bg-blue-500/20 text-blue-400 border border-blue-500/30"
                : toast.type === "warning"
                  ? "bg-amber-500/20 text-amber-400 border border-amber-500/30"
                  : "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
            } shrink-0`}
          >
            {toast.type === "info" ? (
              <Copy size={20} />
            ) : toast.type === "warning" ? (
              <AlertCircle size={20} />
            ) : (
              <CheckCircle2 size={20} />
            )}
          </div>
          <div className="flex-1 min-w-0 pr-1">
            <h4 className="text-xs font-bold text-white leading-snug">{toast.title}</h4>
            {toast.message && (
              <p className="text-[11px] text-gray-400 mt-0.5 leading-normal">{toast.message}</p>
            )}
          </div>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="p-1.5 text-gray-400 hover:text-white rounded-lg hover:bg-gray-900 transition-colors shrink-0"
            title="Fechar notificação"
          >
            <X size={16} />
          </button>
        </div>
      )}

      <ConfirmActionModal
        config={confirmModal}
        onClose={() => setConfirmModal((prev) => ({ ...prev, isOpen: false }))}
      />

      <CouriersConfigModal
        isOpen={isCouriersModalOpen}
        onClose={() => setIsCouriersModalOpen(false)}
        couriers={ops.couriers}
        orders={orders}
        deliveryTimeEstimate={ops.deliveryTimeEstimate}
        pickupTimeEstimate={ops.pickupTimeEstimate}
        onUpdateTimeEstimates={updateTimeEstimates}
        onAddCourier={addCourier}
        onRemoveCourier={removeCourier}
        onOpenSettlement={(courier) => {
          setSettlementCourier(courier);
          setIsMotoboySettlementOpen(true);
        }}
        showToast={showToast}
      />

      <MotoboySettlementModal
        isOpen={isMotoboySettlementOpen}
        onClose={() => setIsMotoboySettlementOpen(false)}
        initialCourier={settlementCourier}
      />
    </AdminShell>
  );
}
