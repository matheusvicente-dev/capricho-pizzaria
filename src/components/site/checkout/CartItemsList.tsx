import { Link } from "@tanstack/react-router";
import { Minus, Plus, Trash2 } from "lucide-react";
import type { CartItem } from "@/lib/commerce/cart";
import { formatBRL } from "@/lib/core/format";

interface CartItemsListProps {
  items: CartItem[];
  onSetQty: (id: string, qty: number) => void;
  onRemove: (id: string) => void;
}

export function CartItemsList({ items, onSetQty, onRemove }: CartItemsListProps) {
  return (
    <div className="capricho-card-elevated mt-10 divide-y divide-white/10 rounded-2xl border border-accent/20 bg-card backdrop-blur-md">
      {items.map((i) => (
        <div key={i.id} className="flex flex-wrap items-center gap-4 p-5">
          <div className="flex-1 min-w-[180px]">
            {i.category === "meia-a-meia" || i.slug.startsWith("meia-") ? (
              <span className="font-display text-lg text-[#fff8de]">{i.name}</span>
            ) : (
              <Link
                to="/pizza/$slug"
                params={{ slug: i.slug }}
                className="font-display text-lg text-[#fff8de] transition-colors hover:text-accent"
              >
                {i.name}
              </Link>
            )}
            {i.size !== "unica" ? (
              <p className="text-xs uppercase tracking-wider text-muted-foreground tabular-nums">
                {i.size === "broto" ? "Broto" : "Grande"} — {formatBRL(i.price)}
              </p>
            ) : (
              <p className="text-xs uppercase tracking-wider text-muted-foreground tabular-nums">
                {formatBRL(i.price)}
              </p>
            )}
            {i.adicionais && i.adicionais.length > 0 && (
              <p className="text-xs text-muted-foreground mt-1">
                <span className="text-accent">+</span> {i.adicionais.map((a) => a.name).join(", ")}
              </p>
            )}
            {i.obs && <p className="text-xs text-muted-foreground mt-1 italic">Obs: {i.obs}</p>}
          </div>

          <div className="flex items-center gap-2 rounded-full border border-accent/25 bg-black/20 px-2 py-1">
            <button
              type="button"
              onClick={() => onSetQty(i.id, i.qty - 1)}
              aria-label={`Diminuir quantidade de ${i.name}`}
              className="rounded-full p-1 transition-[color,transform] hover:text-accent active:scale-90 cursor-pointer"
            >
              <Minus size={14} aria-hidden="true" />
            </button>
            <span className="w-6 text-center text-sm font-semibold tabular-nums">{i.qty}</span>
            <button
              type="button"
              onClick={() => onSetQty(i.id, i.qty + 1)}
              aria-label={`Aumentar quantidade de ${i.name}`}
              className="rounded-full p-1 transition-[color,transform] hover:text-accent active:scale-90 cursor-pointer"
            >
              <Plus size={14} aria-hidden="true" />
            </button>
          </div>

          <div className="w-24 text-right font-display text-lg text-accent tabular-nums">
            {formatBRL(i.price * i.qty)}
          </div>

          <button
            type="button"
            onClick={() => onRemove(i.id)}
            aria-label={`Remover ${i.name}`}
            className="rounded-full p-2 text-muted-foreground transition-[color,transform] hover:text-accent active:scale-90 cursor-pointer"
          >
            <Trash2 size={16} aria-hidden="true" />
          </button>
        </div>
      ))}
    </div>
  );
}
