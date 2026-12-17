import {
  Bell,
  CheckCircle2,
  ClipboardPaste,
  DollarSign,
  LayoutGrid,
  List,
  Maximize2,
  Minimize2,
  Plus,
  Power,
  RotateCcw,
  Search,
  ShoppingBag,
  Truck,
  Volume2,
  VolumeX,
} from "lucide-react";
import { useStoreSettings, useToggleStoreAvailability } from "@/data/queries";
import type { OrderRecord } from "@/lib/orders";
import { requestPushNotificationPermission } from "@/lib/core/notifications";
import { checkStoreAvailability } from "@/lib/store/store-hours";
import type { ShowToastFn } from "@/components/admin/pedidos/shared";

interface PedidosCounts {
  recebido: number;
  preparando: number;
  pronto: number;
  em_entrega: number;
  entregue: number;
  cancelado: number;
  ativos: number;
}

interface PedidosHeaderProps {
  isKdsFullscreen: boolean;
  soundEnabled: boolean;
  onToggleSound: () => void;
  viewMode: "kanban" | "table";
  onChangeViewMode: (mode: "kanban" | "table") => void;
  hideCompletedColumn: boolean;
  onToggleCompletedColumn: () => void;
  onResetColumnWidths: () => void;
  onOpenCouriersModal: () => void;
  onOpenSettlementModal: () => void;
  onToggleKdsFullscreen: () => void;
  onOpenPasteModal: () => void;
  onOpenManualModal: () => void;
  searchQuery: string;
  onSearchQueryChange: (val: string) => void;
  filterType: "all" | "delivery" | "pickup";
  onFilterTypeChange: (type: "all" | "delivery" | "pickup") => void;
  orders: OrderRecord[];
  counts: PedidosCounts;
  showToast: ShowToastFn;
  realtimeConnected: boolean;
}

export function PedidosHeader({
  isKdsFullscreen,
  soundEnabled,
  onToggleSound,
  viewMode,
  onChangeViewMode,
  hideCompletedColumn,
  onToggleCompletedColumn,
  onResetColumnWidths,
  onOpenCouriersModal,
  onOpenSettlementModal,
  onToggleKdsFullscreen,
  onOpenPasteModal,
  onOpenManualModal,
  searchQuery,
  onSearchQueryChange,
  filterType,
  onFilterTypeChange,
  orders,
  counts,
  showToast,
  realtimeConnected,
}: PedidosHeaderProps) {
  const { data: storeSettings } = useStoreSettings();
  const toggleStoreMutation = useToggleStoreAvailability();
  const availability = checkStoreAvailability(storeSettings);

  return (
    <header
      className={`bg-gray-950/80 border-b border-gray-800 ${
        isKdsFullscreen ? "px-5 py-3" : "p-5 sm:p-6"
      } backdrop-blur-md`}
    >
      <div className="flex flex-col 2xl:flex-row justify-between items-start 2xl:items-center gap-4">
        <div className="shrink-0 max-w-full">
          <div className="flex items-center gap-3">
            <h1 className="text-xl sm:text-2xl font-bold text-white flex items-center gap-2.5 whitespace-nowrap text-balance">
              <ShoppingBag className="text-red-500 shrink-0" size={24} aria-hidden="true" />
              <span>Monitor de Pedidos</span>
            </h1>
            <span
              className={`flex items-center gap-1.5 text-xs px-2.5 py-0.5 rounded-full font-semibold shrink-0 whitespace-nowrap border ${
                realtimeConnected
                  ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/30"
                  : "bg-amber-500/10 text-amber-400 border-amber-500/30"
              }`}
              title={
                realtimeConnected
                  ? "Pedidos novos chegam sozinhos"
                  : "Sem conexão ao vivo: tentando reconectar (a lista é buscada de novo ao voltar)"
              }
            >
              <span
                className={`w-2 h-2 rounded-full ${realtimeConnected ? "bg-emerald-400 animate-ping" : "bg-amber-400"}`}
                aria-hidden="true"
              />
              {realtimeConnected ? "Ao Vivo" : "Reconectando…"}
            </span>
          </div>
          <p className="text-xs sm:text-sm text-gray-400 mt-1 max-w-2xl leading-relaxed">
            Acompanhamento em tempo real dos pedidos recebidos no site e WhatsApp com controle de
            produção e entrega.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 2xl:justify-end">
          <button
            type="button"
            disabled={!storeSettings || toggleStoreMutation.isPending}
            onClick={() =>
              toggleStoreMutation.mutate({
                action: availability.isOpen ? "closed" : "open",
              })
            }
            title={
              availability.isOpen
                ? "Loja Aberta — clique para fechar imediatamente, independente do horário"
                : "Loja Fechada — clique para abrir imediatamente, independente do horário"
            }
            className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border transition-colors shrink-0 whitespace-nowrap cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500/70 ${
              availability.isOpen
                ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/25"
                : "bg-red-500/15 border-red-500/40 text-red-300 hover:bg-red-500/25"
            }`}
          >
            <Power size={14} aria-hidden="true" />
            {availability.isOpen ? "Loja Aberta (Fechar)" : "Loja Fechada (Abrir)"}
          </button>

          <button
            type="button"
            onClick={async () => {
              const ok = await requestPushNotificationPermission();
              if (ok) {
                showToast(
                  "Notificações Push Ativadas!",
                  "Você receberá alertas nativos no computador/celular a cada novo pedido.",
                  "success",
                );
              }
            }}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border bg-gray-900 hover:bg-gray-800 border-gray-800 text-sky-300 transition-colors shrink-0 whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500/70"
            title="Ativar notificações Push nativas na área de trabalho"
          >
            <Bell size={15} aria-hidden="true" /> Push
          </button>

          <button
            type="button"
            onClick={onToggleSound}
            className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold border transition-colors shrink-0 whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500/70 ${
              soundEnabled
                ? "bg-amber-500/15 border-amber-500/40 text-amber-300 hover:bg-amber-500/25"
                : "bg-gray-900 border-gray-800 text-gray-400 hover:text-gray-200"
            }`}
            title={
              soundEnabled
                ? "Alarme sonoro ativado (toca ao receber pedido)"
                : "Alarme sonoro desativado"
            }
          >
            {soundEnabled ? (
              <Volume2 size={15} aria-hidden="true" />
            ) : (
              <VolumeX size={15} aria-hidden="true" />
            )}
            {soundEnabled ? "Som Ativo" : "Mudo"}
          </button>

          <button
            type="button"
            onClick={onOpenPasteModal}
            className="flex items-center gap-2 bg-gray-900 hover:bg-gray-800 text-emerald-300 border border-emerald-500/30 px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors shrink-0 whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500/70"
            title="Importar e revisar mensagem copiada do WhatsApp"
          >
            <ClipboardPaste size={15} aria-hidden="true" /> Colar do WhatsApp
          </button>

          <button
            type="button"
            onClick={onOpenManualModal}
            className="flex items-center gap-2 bg-red-600 hover:bg-red-700 text-white px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors shadow-sm shrink-0 whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500/70"
          >
            <Plus size={15} aria-hidden="true" /> Novo Pedido (PDV)
          </button>

          <div className="flex items-center bg-gray-900 border border-gray-800 rounded-xl p-0.5 shrink-0">
            <button
              type="button"
              onClick={() => onChangeViewMode("kanban")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500/70 ${
                viewMode === "kanban"
                  ? "bg-gray-800 text-white shadow-xs"
                  : "text-gray-400 hover:text-white"
              }`}
              title="Visão Kanban (Colunas de Produção)"
            >
              <LayoutGrid size={14} aria-hidden="true" /> Quadro
            </button>
            <button
              type="button"
              onClick={() => onChangeViewMode("table")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500/70 ${
                viewMode === "table"
                  ? "bg-gray-800 text-white shadow-xs"
                  : "text-gray-400 hover:text-white"
              }`}
              title="Visão Tabela Operacional"
            >
              <List size={14} aria-hidden="true" /> Lista
            </button>
          </div>

          {viewMode === "kanban" && (
            <>
              <button
                type="button"
                onClick={onResetColumnWidths}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium bg-gray-900 hover:bg-gray-800 text-gray-300 hover:text-white border border-gray-800 transition-colors cursor-pointer shrink-0 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500/70"
                title="Restaurar tamanho padrão de todas as colunas"
              >
                <RotateCcw size={14} className="text-amber-400" aria-hidden="true" />
                Tamanho Padrão
              </button>

              <button
                type="button"
                onClick={onToggleCompletedColumn}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer shrink-0 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500/70 ${
                  hideCompletedColumn
                    ? "bg-gray-900 hover:bg-gray-800 text-emerald-400 border-emerald-500/30"
                    : "bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border-emerald-500/40"
                }`}
                title={
                  hideCompletedColumn
                    ? "Mostrar a coluna de Concluídos Hoje no quadro"
                    : "Guardar (ocultar) a coluna de Concluídos Hoje para dar mais espaço às colunas de produção"
                }
              >
                <CheckCircle2 size={14} className="text-emerald-400" aria-hidden="true" />
                {hideCompletedColumn
                  ? `Mostrar Concluídos (${counts.entregue})`
                  : `Guardar Concluídos (${counts.entregue})`}
              </button>
            </>
          )}

          <button
            type="button"
            onClick={onOpenCouriersModal}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-gray-900 hover:bg-gray-800 text-amber-300 border border-gray-800 transition-colors cursor-pointer shrink-0 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500/70"
            title="Gerenciar Motoboys, Taxas de Entrega e Tempo Estimado na Loja"
          >
            <Truck size={14} className="text-amber-400" aria-hidden="true" />
            Motoboys & Tempo
          </button>

          <button
            type="button"
            onClick={onOpenSettlementModal}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-gray-900 hover:bg-gray-800 text-emerald-300 border border-gray-800 transition-colors cursor-pointer shrink-0 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500/70"
            title="Fechamento de Caixa, Diárias e Acerto de Contas com Motoboys"
          >
            <DollarSign size={14} className="text-emerald-400" aria-hidden="true" />
            Fechamento Motoboys
          </button>

          <button
            type="button"
            onClick={onToggleKdsFullscreen}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer shrink-0 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500/70 ${
              isKdsFullscreen
                ? "bg-red-600 text-white border-red-500 shadow-sm"
                : "bg-gray-900 hover:bg-gray-800 text-gray-300 hover:text-white border-gray-800"
            }`}
            title="Modo Tela Cheia para TV ou Tablet da Cozinha (KDS)"
          >
            {isKdsFullscreen ? (
              <Minimize2 size={14} aria-hidden="true" />
            ) : (
              <Maximize2 size={14} aria-hidden="true" />
            )}
            {isKdsFullscreen ? "Sair KDS" : "Tela Cheia (KDS)"}
          </button>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-gray-800/80">
        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-72">
            <Search
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500"
              size={15}
              aria-hidden="true"
            />
            <input
              type="text"
              aria-label="Buscar pedido"
              placeholder="Buscar por nº, cliente, telefone, sabor ou endereço…"
              value={searchQuery}
              onChange={(e) => onSearchQueryChange(e.target.value)}
              className="w-full bg-gray-900 border border-gray-800 rounded-xl pl-9 pr-3 py-1.5 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-red-500"
            />
          </div>

          <div className="flex items-center bg-gray-900 border border-gray-800 rounded-xl p-0.5 text-xs tabular-nums">
            <button
              type="button"
              onClick={() => onFilterTypeChange("all")}
              className={`px-3 py-1 rounded-lg transition-colors cursor-pointer ${
                filterType === "all"
                  ? "bg-gray-800 text-white font-medium"
                  : "text-gray-400 hover:text-white"
              }`}
            >
              Todos ({orders.length})
            </button>
            <button
              type="button"
              onClick={() => onFilterTypeChange("delivery")}
              className={`px-3 py-1 rounded-lg transition-colors flex items-center gap-1 cursor-pointer ${
                filterType === "delivery"
                  ? "bg-gray-800 text-amber-300 font-medium"
                  : "text-gray-400 hover:text-white"
              }`}
            >
              <Truck size={13} aria-hidden="true" /> Delivery (
              {orders.filter((o) => o.deliveryType === "delivery").length})
            </button>
            <button
              type="button"
              onClick={() => onFilterTypeChange("pickup")}
              className={`px-3 py-1 rounded-lg transition-colors flex items-center gap-1 cursor-pointer ${
                filterType === "pickup"
                  ? "bg-gray-800 text-blue-300 font-medium"
                  : "text-gray-400 hover:text-white"
              }`}
            >
              <ShoppingBag size={13} aria-hidden="true" /> Balcão (
              {orders.filter((o) => o.deliveryType === "pickup").length})
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 text-xs tabular-nums">
          <div className="flex items-center gap-1.5 text-amber-400 bg-amber-950/30 border border-amber-500/20 px-2.5 py-1 rounded-lg">
            <span className="w-2 h-2 rounded-full bg-amber-400" aria-hidden="true" />
            <span className="font-semibold">{counts.recebido}</span> Recebidos
          </div>
          <div className="flex items-center gap-1.5 text-blue-400 bg-blue-950/30 border border-blue-500/20 px-2.5 py-1 rounded-lg">
            <span className="w-2 h-2 rounded-full bg-blue-400" aria-hidden="true" />
            <span className="font-semibold">{counts.preparando}</span> Em Preparo
          </div>
          <div className="flex items-center gap-1.5 text-cyan-300 bg-cyan-950/30 border border-cyan-500/20 px-2.5 py-1 rounded-lg">
            <span className="w-2 h-2 rounded-full bg-cyan-400" aria-hidden="true" />
            <span className="font-semibold">{counts.pronto}</span> Prontos (Ag. Motoboy)
          </div>
          <div className="flex items-center gap-1.5 text-orange-300 bg-orange-950/30 border border-orange-500/20 px-2.5 py-1 rounded-lg">
            <span className="w-2 h-2 rounded-full bg-orange-400" aria-hidden="true" />
            <span className="font-semibold">{counts.em_entrega}</span> Em Entrega
          </div>
        </div>
      </div>
    </header>
  );
}
