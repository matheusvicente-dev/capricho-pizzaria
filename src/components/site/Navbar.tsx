import { Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Home, ShoppingCart, Clock } from "lucide-react";
import { getWhatsAppUrl } from "@/lib/core/brand";
import { useCart } from "@/lib/commerce/cart";
import { useStoreSettings } from "@/data/queries";
import { checkStoreAvailability } from "@/lib/store/store-hours";
import type { HolidayFlair } from "@/lib/store/store-theme";
import { toast } from "sonner";
import { BrandLogo } from "./BrandLogo";

const NAV_LINKS = [
  { to: "/", label: "Início", hash: undefined },
  { to: "/", label: "Cardápio", hash: "cardapio-completo" },
  { to: "/", label: "A Casa", hash: "nossa-casa" },
  { to: "/", label: "Avaliações", hash: "avaliacoes" },
] as const;

export function Navbar({ holidayFlair = "none" }: { holidayFlair?: HolidayFlair }) {
  const [scrolled, setScrolled] = useState(false);
  const { count } = useCart();
  const { data: settings } = useStoreSettings();
  const availability = useMemo(() => checkStoreAvailability(settings), [settings]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 30);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={`fixed top-0 inset-x-0 z-50 transition-[background-color,border-color] duration-300 ${
        scrolled
          ? "bg-background/95 backdrop-blur-xl border-b border-accent/20 shadow-[0_8px_24px_rgba(0,0,0,0.28)]"
          : "bg-gradient-to-b from-black/35 to-transparent"
      }`}
    >
      {/* Faixa Sazonal Comemorativa Automática integrada no topo fixo */}
      {holidayFlair === "natal" && (
        <div className="bg-gradient-to-r from-red-800 via-amber-600 to-green-800 text-white text-xs font-semibold py-1.5 px-4 text-center tracking-wider shadow-inner flex items-center justify-center gap-2">
          <span aria-hidden="true">🎄</span>
          <span>
            Boas Festas! A Capricho Pizzaria deseja um Natal repleto de sabor e momentos especiais.
          </span>
          <span aria-hidden="true">🎁</span>
        </div>
      )}
      {holidayFlair === "halloween" && (
        <div className="bg-gradient-to-r from-purple-950 via-orange-600 to-purple-950 text-white text-xs font-semibold py-1.5 px-4 text-center tracking-wider shadow-inner flex items-center justify-center gap-2">
          <span aria-hidden="true">🎃</span>
          <span>
            Noite do Terror na Capricho! Pizzas assustadoramente recheadas no forno a lenha.
          </span>
          <span aria-hidden="true">👻</span>
        </div>
      )}
      {holidayFlair === "pascoa" && (
        <div className="bg-gradient-to-r from-amber-950 via-amber-700 to-amber-950 text-white text-xs font-semibold py-1.5 px-4 text-center tracking-wider shadow-inner flex items-center justify-center gap-2">
          <span aria-hidden="true">🐰</span>
          <span>
            Páscoa Artesanal Capricho! Aproveite nossas irresistíveis pizzas doces de puro
            chocolate.
          </span>
          <span aria-hidden="true">🍫</span>
        </div>
      )}
      {holidayFlair === "ano_novo" && (
        <div className="bg-gradient-to-r from-black via-amber-500 to-black text-amber-100 text-xs font-bold py-1.5 px-4 text-center tracking-wider shadow-inner flex items-center justify-center gap-2">
          <span aria-hidden="true">✨</span>
          <span>
            Um Ano Novo Dourado e Próspero! Obrigado por estar conosco em mais um ciclo de delícias.
          </span>
          <span aria-hidden="true">🥂</span>
        </div>
      )}

      <div
        className={`mx-auto flex max-w-6xl items-center px-6 transition-[padding] duration-300 ${
          scrolled ? "py-2" : "py-4"
        }`}
      >
        <div className="flex flex-1 items-center gap-3 justify-start min-w-0">
          <Link
            to="/"
            className="flex items-center hover:opacity-90 transition-opacity shrink-0"
            aria-label="Capricho Pizzaria — Página Inicial"
          >
            <BrandLogo className="h-10 md:h-12 w-auto" />
          </Link>

          {/* Selo de Status (Aberta / Fechada) */}
          <span
            title={availability.reason}
            className={`hidden sm:inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold border shrink-0 ${
              availability.isOpen
                ? "bg-green-500/10 text-green-300 border-green-500/35"
                : "bg-red-500/10 text-red-300 border-red-500/35"
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                availability.isOpen ? "bg-green-400 animate-pulse" : "bg-red-400"
              }`}
              aria-hidden="true"
            />
            {availability.isOpen ? "Aberta agora" : "Fechada"}
          </span>
        </div>

        <nav
          aria-label="Navegação principal"
          className="hidden flex-none items-center gap-7 lg:flex"
        >
          {NAV_LINKS.map((l) => (
            <Link
              key={l.label}
              to={l.to}
              hash={l.hash}
              activeOptions={l.hash ? undefined : { exact: true }}
              className="group relative text-sm font-medium text-foreground/85 transition-colors hover:text-accent"
              activeProps={l.hash ? undefined : { className: "text-accent" }}
            >
              {l.label}
              <span className="absolute -bottom-1 left-0 h-px w-0 bg-accent transition-[width] duration-300 group-hover:w-full" />
            </Link>
          ))}
        </nav>

        <div className="flex flex-1 justify-end items-center gap-3">
          <Link
            to="/carrinho"
            aria-label={count > 0 ? `Carrinho com ${count} itens` : "Carrinho"}
            className="relative rounded-full border border-border/70 bg-black/15 p-2.5 text-foreground/90 transition-[border-color,color,transform] duration-200 hover:border-accent hover:text-accent active:scale-95"
          >
            <ShoppingCart size={18} aria-hidden="true" />
            {count > 0 && (
              <span
                aria-live="polite"
                className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1 text-[10px] font-bold text-accent-foreground tabular-nums shadow"
              >
                {count}
              </span>
            )}
          </Link>
          <a
            href={availability.isOpen ? getWhatsAppUrl(settings?.whatsapp_number) : "#"}
            onClick={(e) => {
              if (!availability.isOpen) {
                e.preventDefault();
                toast.error(availability.reason);
              }
            }}
            target={availability.isOpen ? "_blank" : undefined}
            rel="noopener noreferrer"
            className={`hidden rounded-full px-5 py-2.5 text-sm font-semibold shadow-md transition-transform duration-200 hover:scale-[1.03] active:scale-95 md:inline-flex items-center gap-1.5 ${
              availability.isOpen ? "bg-accent text-accent-foreground" : "bg-gray-700 text-gray-300"
            }`}
          >
            {!availability.isOpen && <Clock size={14} aria-hidden="true" />}
            {availability.isOpen ? "Peça Agora" : "Fechado"}
          </a>
          <Link
            to="/"
            onClick={() => {
              if (window.location.pathname === "/") {
                window.scrollTo({ top: 0, behavior: "smooth" });
              }
            }}
            className="relative rounded-full border border-border/70 bg-black/15 p-2.5 text-foreground/90 transition-[border-color,color,transform] duration-200 hover:border-accent hover:text-accent active:scale-95 md:hidden"
            aria-label="Voltar ao início"
          >
            <Home size={18} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </header>
  );
}
