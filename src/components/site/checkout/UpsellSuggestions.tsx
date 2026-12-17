import { useMemo } from "react";
import { Plus, Sparkles } from "lucide-react";
import { toast } from "sonner";
import type { Product } from "@/data/queries";
import type { CartItem } from "@/lib/commerce/cart";
import { formatBRL } from "@/lib/core/format";
import {
  applyPromoDiscount,
  getActivePromoForProductToday,
  isProductPaused,
  type ProductDayPromo,
  type ProductId,
} from "@/lib/store/store-ops";

interface UpsellSuggestionsProps {
  items: CartItem[];
  products?: Product[];
  pausedProductIds: ProductId[];
  dayPromos: Record<string, ProductDayPromo>;
  onAdd: (item: Omit<CartItem, "qty" | "id">) => void;
}

export function UpsellSuggestions({
  items,
  products,
  pausedProductIds,
  dayPromos,
  onAdd,
}: UpsellSuggestionsProps) {
  const suggestions = useMemo(() => {
    const hasDrink = items.some((i) => i.category === "bebidas" || i.size === "unica");
    const hasSweet = items.some((i) => i.category === "doces");
    if (hasDrink && hasSweet) return [];

    const itemSlugs = new Set(items.map((i) => i.slug));
    const availableProducts = (products || []).filter(
      (p) => !isProductPaused(p.id, pausedProductIds) && !itemSlugs.has(p.slug),
    );

    const suggestedDrinks = !hasDrink
      ? availableProducts.filter((p) => p.category === "bebidas" && p.price).slice(0, 2)
      : [];
    const suggestedSweets = !hasSweet
      ? availableProducts.filter((p) => p.category === "doces" && p.broto).slice(0, 2)
      : [];

    return [
      ...suggestedDrinks.map((d) => {
        const promo = getActivePromoForProductToday(d.id, dayPromos);
        const baseP = d.price || 15;
        return {
          slug: d.slug,
          name: d.name,
          label: "Bebida Gelada",
          size: "unica" as const,
          price: promo ? applyPromoDiscount(baseP, promo.discountPercent) || baseP : baseP,
          category: "bebidas",
        };
      }),
      ...suggestedSweets.map((s) => {
        const promo = getActivePromoForProductToday(s.id, dayPromos);
        const baseP = s.broto || 38;
        return {
          slug: s.slug,
          name: s.name,
          label: "Pizza Broto Doce",
          size: "broto" as const,
          price: promo ? applyPromoDiscount(baseP, promo.discountPercent) || baseP : baseP,
          category: "doces",
        };
      }),
    ].slice(0, 3);
  }, [items, products, pausedProductIds, dayPromos]);

  if (suggestions.length === 0) return null;

  return (
    <div className="capricho-card-elevated mt-6 rounded-2xl border border-accent/35 bg-card backdrop-blur-md p-5">
      <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-accent mb-3">
        <Sparkles size={15} aria-hidden="true" />
        <span>Que tal completar seu pedido com 1 clique?</span>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {suggestions.map((sug) => (
          <div
            key={`${sug.slug}-${sug.size}`}
            className="flex items-center justify-between gap-2 rounded-xl border border-white/15 bg-black/30 p-3 transition-colors hover:border-accent/40"
          >
            <div className="min-w-0">
              <span className="text-[10px] uppercase tracking-wider text-accent font-semibold block">
                {sug.label}
              </span>
              <p className="font-display text-sm text-white truncate">{sug.name}</p>
              <span className="text-xs font-bold text-[#fff8de] tabular-nums">
                + {formatBRL(sug.price)}
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                onAdd({
                  slug: sug.slug,
                  name: sug.name,
                  size: sug.size,
                  price: sug.price,
                  category: sug.category,
                });
                toast.success(`${sug.name} adicionado ao pedido!`);
              }}
              aria-label={`Adicionar ${sug.name}`}
              className="shrink-0 inline-flex items-center gap-1 rounded-full bg-accent px-3 py-1.5 text-xs font-bold text-accent-foreground shadow transition-transform duration-150 hover:scale-105 active:scale-95 cursor-pointer"
            >
              <Plus size={13} aria-hidden="true" /> Adicionar
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
