import { useEffect, useState, type ReactNode } from "react";
import { Menu, Pizza, Power } from "lucide-react";
import { useStoreSettings, useToggleStoreAvailability } from "@/data/queries";
import { useAdminTheme } from "@/hooks/useAdminTheme";
import { checkStoreAvailability } from "@/lib/store/store-hours";
import { AdminSidebar, type AdminSidebarProps } from "./AdminSidebar";

interface AdminShellProps {
  active: AdminSidebarProps["active"];
  hideSidebar?: boolean;
  children: ReactNode;
  className?: string;
}

export function AdminShell({
  active,
  hideSidebar = false,
  children,
  className = "",
}: AdminShellProps) {
  const { isLight } = useAdminTheme();
  const { data: storeSettings } = useStoreSettings();
  const toggleStoreMutation = useToggleStoreAvailability();
  const [mobileOpen, setMobileOpen] = useState(false);

  const availability = checkStoreAvailability(storeSettings);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen]);

  return (
    <div
      className={`admin-shell min-h-screen flex flex-col lg:flex-row text-gray-100 ${
        isLight ? "admin-light" : "admin-dark"
      } ${className}`}
    >
      <a
        href="#admin-main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[60] focus:rounded-lg focus:bg-red-600 focus:px-4 focus:py-2 focus:text-xs focus:font-semibold focus:text-white focus:shadow-lg"
      >
        Pular para o conteúdo
      </a>

      {/* Barra superior compacta para Mobile/Tablet */}
      {!hideSidebar && (
        <div className="lg:hidden sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-gray-800 bg-gray-950/90 px-4 py-3 backdrop-blur-md">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Abrir menu lateral"
              aria-expanded={mobileOpen}
              className="p-2 rounded-lg border border-gray-800 bg-gray-900 text-gray-200 hover:text-white transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500/70"
            >
              <Menu size={18} aria-hidden="true" />
            </button>
            <div className="flex items-center gap-2 min-w-0">
              <Pizza size={18} className="text-red-500 shrink-0" aria-hidden="true" />
              <span translate="no" className="text-sm font-bold text-white truncate">
                Capricho Admin
              </span>
            </div>
          </div>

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
                ? "Loja Aberta — toque para fechar independente do horário"
                : "Loja Fechada — toque para abrir independente do horário"
            }
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold shrink-0 transition-colors cursor-pointer disabled:opacity-50 ${
              availability.isOpen
                ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20"
                : "border-red-500/30 bg-red-500/10 text-red-400 hover:bg-red-500/20"
            }`}
          >
            <Power size={12} aria-hidden="true" />
            {availability.isOpen ? "Aberta" : "Fechada"}
          </button>
        </div>
      )}

      {/* Sidebar Desktop */}
      {!hideSidebar && (
        <div className="hidden lg:block shrink-0">
          <AdminSidebar active={active} />
        </div>
      )}

      {/* Drawer Mobile */}
      {!hideSidebar && mobileOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Menu administrativo"
          className="lg:hidden fixed inset-0 z-50 flex overscroll-contain"
        >
          <div
            className="fixed inset-0 bg-black/75 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full">
            <AdminSidebar active={active} onCloseMobile={() => setMobileOpen(false)} />
          </div>
        </div>
      )}

      <main id="admin-main" tabIndex={-1} className="flex-1 min-w-0 outline-none">
        {children}
      </main>
    </div>
  );
}

interface AdminPageHeaderProps {
  eyebrow?: string;
  title: string;
  badge?: ReactNode;
  description?: string;
  actions?: ReactNode;
}

export function AdminPageHeader({
  eyebrow,
  title,
  badge,
  description,
  actions,
}: AdminPageHeaderProps) {
  return (
    <header className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-gray-800 pb-5 mb-6">
      <div className="min-w-0">
        {eyebrow && (
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-red-400 mb-1">
            {eyebrow}
          </p>
        )}
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="text-2xl font-bold tracking-tight text-white text-balance">{title}</h1>
          {badge}
        </div>
        {description && (
          <p className="text-sm text-gray-400 mt-1 max-w-2xl leading-relaxed">{description}</p>
        )}
      </div>

      {actions && <div className="flex flex-wrap items-center gap-2.5 shrink-0">{actions}</div>}
    </header>
  );
}
