import { Link, useNavigate } from "@tanstack/react-router";
import {
  BarChart3,
  Clock,
  ExternalLink,
  LogOut,
  Megaphone,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Pizza,
  Power,
  Settings,
  ShoppingBag,
  SlidersHorizontal,
  Sun,
  X,
} from "lucide-react";
import { useStoreSettings, useToggleStoreAvailability } from "@/data/queries";
import { useAdminSidebarCollapse } from "@/hooks/useAdminSidebarCollapse";
import { useAdminTheme } from "@/hooks/useAdminTheme";
import { supabase } from "@/lib/core/supabase";
import { useOrdersStore } from "@/lib/orders";
import { checkStoreAvailability, getAutoHoursConfig } from "@/lib/store/store-hours";

export interface AdminSidebarProps {
  active?: "pedidos" | "estatisticas" | "produtos" | "configuracoes" | "marketing";
  onCloseMobile?: () => void;
}

export function AdminSidebar({ active, onCloseMobile }: AdminSidebarProps) {
  const navigate = useNavigate();
  const { orders } = useOrdersStore();
  const { data: storeSettings } = useStoreSettings();
  const toggleStoreMutation = useToggleStoreAvailability();
  const { isCollapsed: desktopCollapsed, toggle } = useAdminSidebarCollapse();
  const { setTheme, isLight } = useAdminTheme();

  const isDrawer = Boolean(onCloseMobile);
  const isCollapsed = isDrawer ? false : desktopCollapsed;

  const activeOrdersCount = orders.filter(
    (o) =>
      o.status === "recebido" ||
      o.status === "preparando" ||
      o.status === "pronto" ||
      o.status === "em_entrega",
  ).length;

  const availability = checkStoreAvailability(storeSettings);
  const autoHoursEnabled = getAutoHoursConfig(storeSettings).enabled;
  const hasManualOverride = availability.manualOverride !== null;

  const handleToggleStore = () => {
    toggleStoreMutation.mutate({
      action: availability.isOpen ? "closed" : "open",
    });
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    onCloseMobile?.();
    navigate({ to: "/admin/login" });
  };

  const navLinkClass = (isActive: boolean) =>
    `flex items-center ${
      isCollapsed ? "justify-center px-2 py-2.5" : "justify-between px-3 py-2.5"
    } rounded-xl text-sm font-medium transition-colors relative cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500/70 ${
      isActive
        ? "bg-red-600/12 text-red-400 border border-red-500/25 shadow-xs"
        : "text-gray-400 hover:text-white hover:bg-gray-900 border border-transparent"
    }`;

  const groupLabelClass =
    "px-3 pb-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-gray-500";

  return (
    <aside
      aria-label="Navegação do painel administrativo"
      className={`bg-gray-950 border-r border-gray-800 flex flex-col shrink-0 ${
        isDrawer ? "h-full w-72 p-5" : "sticky top-0 h-screen self-start"
      } overflow-y-auto transition-[width,padding] duration-200 z-30 ${
        !isDrawer && (isCollapsed ? "w-20 p-3 items-center" : "w-64 p-5")
      }`}
    >
      {/* Brand & Botão de Recolher / Fechar Drawer */}
      <div
        className={`flex items-center mb-6 ${
          isCollapsed ? "justify-center flex-col gap-3" : "justify-between gap-2"
        }`}
      >
        <Link
          to="/admin/pedidos"
          onClick={onCloseMobile}
          className="flex items-center gap-2.5 min-w-0 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500/70"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-red-600/15 border border-red-500/30 text-red-500">
            <Pizza size={19} aria-hidden="true" />
          </span>
          {!isCollapsed && (
            <div className="min-w-0">
              <span translate="no" className="block text-sm font-bold text-white truncate">
                Capricho
              </span>
              <span className="block text-[11px] text-gray-400 truncate">Painel Admin</span>
            </div>
          )}
        </Link>

        {isDrawer ? (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Fechar menu lateral"
            className="p-2 text-gray-400 hover:text-white hover:bg-gray-900 rounded-lg transition-colors border border-gray-800 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500/70"
          >
            <X size={17} aria-hidden="true" />
          </button>
        ) : (
          <button
            type="button"
            onClick={toggle}
            aria-label={isCollapsed ? "Expandir barra lateral" : "Recolher barra lateral"}
            title={isCollapsed ? "Expandir barra lateral" : "Recolher barra lateral"}
            className="p-1.5 text-gray-400 hover:text-white hover:bg-gray-900 rounded-lg transition-colors border border-gray-800 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500/70"
          >
            {isCollapsed ? (
              <PanelLeftOpen size={17} aria-hidden="true" />
            ) : (
              <PanelLeftClose size={17} aria-hidden="true" />
            )}
          </button>
        )}
      </div>

      {/* Status da Loja, Controle Manual & Link para o Site */}
      {isCollapsed ? (
        <button
          type="button"
          onClick={handleToggleStore}
          disabled={!storeSettings || toggleStoreMutation.isPending}
          title={
            availability.isOpen
              ? "Loja Aberta — clique para fechar independente do horário"
              : "Loja Fechada — clique para abrir independente do horário"
          }
          aria-label={availability.isOpen ? "Fechar loja agora" : "Abrir loja agora"}
          className={`mb-4 flex h-10 w-10 items-center justify-center rounded-xl border transition-colors cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500/70 ${
            availability.isOpen
              ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500/25"
              : "border-red-500/40 bg-red-500/15 text-red-400 hover:bg-red-500/25"
          }`}
        >
          <Power size={17} aria-hidden="true" />
        </button>
      ) : (
        <div className="mb-5 rounded-xl border border-gray-800 bg-gray-900/60 p-3 space-y-2.5 text-xs">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span
                className={`h-2 w-2 rounded-full shrink-0 ${
                  availability.isOpen ? "bg-emerald-400" : "bg-red-400"
                }`}
                aria-hidden="true"
              />
              <span className="font-semibold text-gray-200 truncate">
                {availability.isOpen ? "Loja Aberta" : "Loja Fechada"}
              </span>
            </div>
            <a
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[11px] font-medium text-gray-400 hover:text-white transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500/70 rounded"
            >
              Ver site <ExternalLink size={11} aria-hidden="true" />
            </a>
          </div>

          <button
            type="button"
            onClick={handleToggleStore}
            disabled={!storeSettings || toggleStoreMutation.isPending}
            title="Abre ou fecha a loja imediatamente, ignorando o horário automático"
            className={`w-full flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-semibold border transition-colors cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500/70 ${
              availability.isOpen
                ? "border-red-500/35 bg-red-500/15 text-red-300 hover:bg-red-500/25"
                : "border-emerald-500/35 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25"
            }`}
          >
            <Power size={13} aria-hidden="true" />
            {toggleStoreMutation.isPending
              ? "Atualizando…"
              : availability.isOpen
                ? "Fechar Loja Agora"
                : "Abrir Loja Agora"}
          </button>

          {autoHoursEnabled && (
            <div className="flex items-center justify-between gap-1 text-[10px] text-gray-400 pt-0.5">
              <span className="inline-flex items-center gap-1 truncate">
                <Clock size={10} aria-hidden="true" />
                {hasManualOverride ? "Forçada manualmente" : "Horário automático"}
              </span>
              {hasManualOverride && (
                <button
                  type="button"
                  disabled={!storeSettings || toggleStoreMutation.isPending}
                  onClick={() => toggleStoreMutation.mutate({ action: "auto" })}
                  className="text-amber-400 hover:text-amber-300 font-semibold underline shrink-0 cursor-pointer disabled:opacity-50"
                >
                  Usar auto
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* Navigation */}
      <nav className="flex-1 space-y-5 w-full">
        <div>
          {!isCollapsed && <p className={groupLabelClass}>Operação</p>}
          <div className="space-y-1">
            <Link
              to="/admin/pedidos"
              onClick={onCloseMobile}
              aria-current={active === "pedidos" ? "page" : undefined}
              className={navLinkClass(active === "pedidos")}
              title={isCollapsed ? "Monitor de Pedidos" : undefined}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <ShoppingBag size={17} className="shrink-0" aria-hidden="true" />
                {!isCollapsed && <span className="truncate">Monitor de Pedidos</span>}
              </div>
              {activeOrdersCount > 0 && (
                <span
                  className={`${
                    isCollapsed
                      ? "absolute top-1 right-1 text-[9px] w-4 h-4 p-0 flex items-center justify-center"
                      : "text-[11px] px-2 py-0.5 tabular-nums"
                  } bg-red-600 text-white rounded-full font-bold`}
                >
                  {activeOrdersCount}
                </span>
              )}
            </Link>

            <Link
              to="/admin/estatisticas"
              onClick={onCloseMobile}
              aria-current={active === "estatisticas" ? "page" : undefined}
              className={navLinkClass(active === "estatisticas")}
              title={isCollapsed ? "Estatísticas & Caixa" : undefined}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <BarChart3 size={17} className="shrink-0" aria-hidden="true" />
                {!isCollapsed && <span className="truncate">Estatísticas & Caixa</span>}
              </div>
            </Link>
          </div>
        </div>

        <div>
          {!isCollapsed && <p className={groupLabelClass}>Cardápio & Vendas</p>}
          <div className="space-y-1">
            <Link
              to="/admin"
              onClick={onCloseMobile}
              aria-current={active === "produtos" ? "page" : undefined}
              className={navLinkClass(active === "produtos")}
              title={isCollapsed ? "Cardápio & Catálogo" : undefined}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <SlidersHorizontal size={17} className="shrink-0" aria-hidden="true" />
                {!isCollapsed && <span className="truncate">Cardápio & Catálogo</span>}
              </div>
            </Link>

            <Link
              to="/admin/marketing"
              onClick={onCloseMobile}
              aria-current={active === "marketing" ? "page" : undefined}
              className={navLinkClass(active === "marketing")}
              title={isCollapsed ? "Marketing & Clientes" : undefined}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <Megaphone size={17} className="shrink-0" aria-hidden="true" />
                {!isCollapsed && <span className="truncate">Marketing & Clientes</span>}
              </div>
            </Link>
          </div>
        </div>

        <div>
          {!isCollapsed && <p className={groupLabelClass}>Sistema</p>}
          <div className="space-y-1">
            <Link
              to="/admin/configuracoes"
              onClick={onCloseMobile}
              aria-current={active === "configuracoes" ? "page" : undefined}
              className={navLinkClass(active === "configuracoes")}
              title={isCollapsed ? "Configurações" : undefined}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <Settings size={17} className="shrink-0" aria-hidden="true" />
                {!isCollapsed && <span className="truncate">Configurações</span>}
              </div>
            </Link>
          </div>
        </div>
      </nav>

      {/* Rodapé: Tema & Sair */}
      <div className="mt-6 pt-4 border-t border-gray-800 space-y-2 w-full">
        {isCollapsed ? (
          <button
            type="button"
            onClick={() => setTheme(isLight ? "dark" : "light")}
            aria-label={isLight ? "Mudar para Tema Escuro" : "Mudar para Tema Claro"}
            title={isLight ? "Mudar para Tema Escuro" : "Mudar para Tema Claro"}
            className="flex items-center justify-center px-2 py-2.5 text-gray-400 hover:text-white hover:bg-gray-900 rounded-xl transition-colors w-full border border-gray-800 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500/70"
          >
            {isLight ? (
              <Sun size={17} className="text-amber-500" aria-hidden="true" />
            ) : (
              <Moon size={17} aria-hidden="true" />
            )}
          </button>
        ) : (
          <div
            role="group"
            aria-label="Tema do painel"
            className="grid grid-cols-2 gap-1 rounded-xl border border-gray-800 bg-gray-900/60 p-1"
          >
            <button
              type="button"
              onClick={() => setTheme("dark")}
              aria-pressed={!isLight}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500/70 ${
                !isLight ? "bg-red-600 text-white shadow-xs" : "text-gray-400 hover:text-white"
              }`}
            >
              <Moon size={13} aria-hidden="true" /> Escuro
            </button>
            <button
              type="button"
              onClick={() => setTheme("light")}
              aria-pressed={isLight}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500/70 ${
                isLight ? "bg-red-600 text-white shadow-xs" : "text-gray-400 hover:text-white"
              }`}
            >
              <Sun size={13} aria-hidden="true" /> Claro
            </button>
          </div>
        )}

        <button
          type="button"
          onClick={handleLogout}
          className={`flex items-center ${
            isCollapsed ? "justify-center px-2 py-2.5" : "gap-2.5 px-3 py-2.5"
          } text-sm font-medium text-gray-400 hover:text-white hover:bg-gray-900 rounded-xl transition-colors w-full cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500/70`}
          title={isCollapsed ? "Sair do Painel" : undefined}
        >
          <LogOut size={17} className="shrink-0" aria-hidden="true" />
          {!isCollapsed && <span>Sair</span>}
        </button>
      </div>
    </aside>
  );
}
