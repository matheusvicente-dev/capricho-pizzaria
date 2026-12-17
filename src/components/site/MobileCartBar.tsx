import { Link, useLocation } from "@tanstack/react-router";
import { ShoppingBag, ArrowRight } from "lucide-react";
import { useCart } from "@/lib/commerce/cart";
import { formatBRL } from "@/lib/core/format";

export function MobileCartBar() {
  const { count, total } = useCart();
  const { pathname } = useLocation();

  if (count === 0 || pathname === "/carrinho" || pathname.startsWith("/pedido/")) {
    return null;
  }

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-2 md:hidden pointer-events-none">
      <Link
        to="/carrinho"
        aria-label={`Ver carrinho com ${count} ${count === 1 ? "item" : "itens"}, total ${formatBRL(total)}`}
        className="pointer-events-auto mx-auto flex max-w-md items-center justify-between gap-3 rounded-2xl border border-[#fff8de]/30 bg-accent px-4 py-3 text-accent-foreground shadow-[0_12px_30px_rgba(0,0,0,0.45)] transition-transform duration-150 active:scale-[0.98]"
      >
        <div className="flex items-center gap-3 min-w-0">
          <span className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-black/15">
            <ShoppingBag size={18} aria-hidden="true" />
            <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#8c191c] px-1 text-[10px] font-bold text-[#fff8de] tabular-nums">
              {count}
            </span>
          </span>
          <div className="min-w-0 leading-tight">
            <span className="block text-sm font-extrabold">Ver carrinho</span>
            <span className="block text-[11px] font-medium opacity-80 tabular-nums">
              {count} {count === 1 ? "item adicionado" : "itens adicionados"}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0 font-display text-base font-extrabold tabular-nums">
          <span>{formatBRL(total)}</span>
          <ArrowRight size={16} aria-hidden="true" />
        </div>
      </Link>
    </div>
  );
}
