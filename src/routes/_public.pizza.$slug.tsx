import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useCallback, useMemo, useState } from "react";
import { ChevronLeft, ShoppingCart, Check, Flame, Sparkles, Ban } from "lucide-react";
import { useProducts, useCrusts, useAddons, type Addon } from "@/data/queries";
import { useCart, type CartSize } from "@/lib/commerce/cart";
import { formatBRL } from "@/lib/core/format";
import {
  useStoreOps,
  getActivePromoForProductToday,
  applyPromoDiscount,
  isProductPaused,
} from "@/lib/store/store-ops";
import heroPizzaImg from "@/assets/hero-pizza.jpg";

export const Route = createFileRoute("/_public/pizza/$slug")({
  component: ProductDetail,
});

function ProductDetail() {
  const { slug } = Route.useParams();
  const { add } = useCart();
  const navigate = useNavigate();

  const { data: products, isLoading: loadingProducts } = useProducts();
  const { data: crusts } = useCrusts();
  const { data: addons } = useAddons();
  const { ops } = useStoreOps();

  const product = useMemo(() => products?.find((p) => p.slug === slug), [products, slug]);

  const [size, setSize] = useState<CartSize>("grande");
  const [bordaIdx, setBordaIdx] = useState(0);
  const [selectedAdicionais, setSelectedAdicionais] = useState<Addon[]>([]);
  const [obs, setObs] = useState("");
  const [added, setAdded] = useState(false);

  const isPizza = Boolean(product && product.broto !== null && product.grande !== null);
  const isPaused = product ? isProductPaused(product.id, ops.pausedProductIds) : false;
  const activePromo = useMemo(
    () => (product ? getActivePromoForProductToday(product.id, ops.dayPromos) : null),
    [product, ops.dayPromos],
  );

  const basePrice = useMemo(() => {
    if (!product) return 0;
    const rawBase = isPizza
      ? size === "broto"
        ? product.broto || 0
        : product.grande || 0
      : product.price || 0;
    return activePromo
      ? applyPromoDiscount(rawBase, activePromo.discountPercent) || rawBase
      : rawBase;
  }, [product, isPizza, size, activePromo]);

  const availableCrusts = useMemo(
    () => [{ id: "tradicional", name: "Tradicional", broto: 0, grande: 0 }, ...(crusts || [])],
    [crusts],
  );

  const bordaObj = isPizza ? availableCrusts[bordaIdx] : null;
  const bordaPrice =
    isPizza && bordaObj ? (size === "broto" ? bordaObj.broto : bordaObj.grande) : 0;

  const adicionaisPrice = useMemo(
    () => selectedAdicionais.reduce((sum, a) => sum + a.price, 0),
    [selectedAdicionais],
  );
  const totalPrice = basePrice + bordaPrice + adicionaisPrice;

  const cartName = product
    ? isPizza && bordaObj && bordaIdx > 0
      ? `${product.name} (${bordaObj.name})`
      : product.name
    : "";

  const toggleAddon = useCallback((adicional: Addon) => {
    setSelectedAdicionais((prev) =>
      prev.some((a) => a.name === adicional.name)
        ? prev.filter((a) => a.name !== adicional.name)
        : [...prev, adicional],
    );
  }, []);

  const handleAdd = useCallback(() => {
    if (!product) return;
    add({
      slug: product.slug,
      name: cartName,
      size: isPizza ? size : "unica",
      price: totalPrice,
      category: product.category,
      adicionais: selectedAdicionais,
      obs,
    });
    setAdded(true);
    setTimeout(() => setAdded(false), 1500);
  }, [product, add, cartName, isPizza, size, totalPrice, selectedAdicionais, obs]);

  const handleBuy = useCallback(() => {
    if (!product) return;
    add({
      slug: product.slug,
      name: cartName,
      size: isPizza ? size : "unica",
      price: totalPrice,
      category: product.category,
      adicionais: selectedAdicionais,
      obs,
    });
    navigate({ to: "/carrinho" });
  }, [product, add, cartName, isPizza, size, totalPrice, selectedAdicionais, obs, navigate]);

  if (loadingProducts) {
    return (
      <div className="mx-auto max-w-3xl px-6 py-40 text-center">
        <p className="font-display text-2xl text-muted-foreground animate-pulse">
          Carregando detalhes do produto…
        </p>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="mx-auto max-w-md px-6 py-40 text-center">
        <h1 className="font-display text-3xl">Produto não encontrado</h1>
        <Link
          to="/"
          className="mt-6 inline-flex rounded-full bg-accent px-6 py-3 text-sm font-semibold text-accent-foreground transition-transform hover:scale-105 active:scale-95"
        >
          Voltar ao início
        </Link>
      </div>
    );
  }

  const isComboOrPromo = product.category === "combos" || product.category === "promocoes";

  return (
    <div className="mx-auto max-w-3xl px-6 pb-24 pt-28 md:pt-32">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-accent"
      >
        <ChevronLeft size={16} aria-hidden="true" /> Voltar ao cardápio
      </Link>

      <div className="capricho-card-elevated mt-5 overflow-hidden rounded-3xl border border-accent/25 bg-card backdrop-blur-md">
        <div className="relative flex aspect-[16/9] items-center justify-center overflow-hidden bg-black/40">
          <img
            src={product.image_url || heroPizzaImg}
            alt={product.name}
            width={960}
            height={540}
            fetchPriority="high"
            className={`absolute inset-0 h-full w-full object-cover ${
              !product.image_url ? "opacity-45" : ""
            }`}
          />
          {!product.image_url && (
            <>
              <div
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-background/45 to-black/45"
                aria-hidden="true"
              />
              <span
                className="relative z-10 font-display text-4xl sm:text-5xl md:text-6xl text-[#fff8de] text-center px-6 drop-shadow-lg"
                style={{ textShadow: "2px 2px 10px rgba(0,0,0,0.85)" }}
              >
                {product.name}
              </span>
            </>
          )}
        </div>

        <div className="p-6 sm:p-8">
          <div className="flex items-center gap-2">
            <span
              className={`text-xs font-bold uppercase tracking-[0.25em] rounded-full ${
                isComboOrPromo
                  ? "bg-amber-500/20 text-amber-300 border border-amber-500/30 px-3 py-1"
                  : "text-accent"
              }`}
            >
              {isComboOrPromo
                ? product.category === "promocoes"
                  ? "🔥 Promoção Especial"
                  : "✨ Combo Promocional"
                : product.category === "salgadas" || product.category === "doces"
                  ? "Pizza Artesanal"
                  : "Cardápio"}
            </span>
          </div>
          <div className="mt-2 flex items-center gap-3 flex-wrap">
            <h1 className="font-display text-3xl sm:text-4xl md:text-5xl text-[#fff8de]">
              {product.name}
            </h1>
            {isPaused && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-500/20 text-red-300 border border-red-500/35 text-xs font-bold shadow-sm">
                <Ban size={15} aria-hidden="true" /> Esgotado Hoje
              </span>
            )}
            {!isPaused && activePromo && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/35 text-xs font-bold shadow-sm tabular-nums">
                <Sparkles size={15} aria-hidden="true" /> Promo do Dia (-
                {activePromo.discountPercent}
                %)
              </span>
            )}
            {product.featured && (
              <span
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-orange-500/20 text-orange-300 border border-orange-500/35 text-xs font-bold shadow-sm"
                title="Item Mais Pedido"
              >
                <Flame
                  size={15}
                  className="fill-orange-400 text-orange-400 animate-pulse"
                  aria-hidden="true"
                />{" "}
                Mais Pedido
              </span>
            )}
          </div>
          {product.description && (
            <p className="mt-4 text-[#ebdcd0] leading-relaxed">{product.description}</p>
          )}

          {isComboOrPromo && (
            <div className="mt-6 p-4 rounded-xl bg-amber-500/10 border border-amber-500/25 flex flex-col gap-1">
              <span className="text-xs uppercase font-bold tracking-wider text-amber-300">
                Combo Completo
              </span>
              <p className="text-sm text-amber-100/90">
                Aproveite o valor promocional com entrega rápida. Caso deseje especificar ou alterar
                algum sabor, utilize o campo de observações abaixo!
              </p>
            </div>
          )}

          {isPizza && (
            <div className="mt-8">
              <p className="text-sm font-semibold text-foreground">Escolha o tamanho</p>
              <div className="mt-3 grid grid-cols-2 gap-3">
                {(["broto", "grande"] as const).map((s) => {
                  const rawP = s === "broto" ? product.broto || 0 : product.grande || 0;
                  const discountedP = activePromo
                    ? applyPromoDiscount(rawP, activePromo.discountPercent) || rawP
                    : rawP;
                  const active = size === s;
                  return (
                    <button
                      key={s}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setSize(s)}
                      className={`rounded-2xl border p-4 text-left transition-[border-color,background-color,transform] duration-200 active:scale-[0.98] cursor-pointer ${
                        active
                          ? "border-accent bg-accent/12 shadow-sm"
                          : "border-border hover:border-accent/55"
                      }`}
                    >
                      <p className="text-xs uppercase tracking-wider text-muted-foreground">
                        {s === "broto" ? "Broto (Individual)" : "Grande (Inteira)"}
                      </p>
                      <div className="mt-1 flex items-baseline gap-2 flex-wrap tabular-nums">
                        <p className="font-display text-2xl text-accent">
                          {formatBRL(discountedP)}
                        </p>
                        {activePromo && discountedP < rawP && (
                          <span className="text-xs text-muted-foreground line-through">
                            {formatBRL(rawP)}
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {isPizza && availableCrusts.length > 1 && (
            <div className="mt-8">
              <p className="text-sm font-semibold text-foreground">Bordas Recheadas (Opcional)</p>
              <div className="mt-3 flex flex-col gap-2">
                {availableCrusts.map((b, idx) => {
                  const bPrice = size === "broto" ? b.broto : b.grande;
                  const active = bordaIdx === idx;
                  return (
                    <button
                      key={b.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setBordaIdx(idx)}
                      className={`flex items-center justify-between rounded-xl border p-4 transition-[border-color,background-color,transform] duration-200 active:scale-[0.99] cursor-pointer ${
                        active
                          ? "border-accent bg-accent/12"
                          : "border-border hover:border-accent/55"
                      }`}
                    >
                      <span className="font-semibold">{b.name}</span>
                      <span className="text-accent font-display tabular-nums">
                        {bPrice > 0 ? `+ ${formatBRL(bPrice)}` : "Grátis"}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {isPizza && addons && addons.length > 0 && (
            <div className="mt-8">
              <p className="text-sm font-semibold text-foreground">Adicionais (Opcional)</p>
              <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {addons.map((adicional) => {
                  const isSelected = selectedAdicionais.some((a) => a.name === adicional.name);
                  return (
                    <button
                      key={adicional.name}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => toggleAddon(adicional)}
                      className={`flex items-center gap-3 rounded-xl border p-3 text-left transition-[border-color,background-color,transform] duration-200 active:scale-[0.98] cursor-pointer ${
                        isSelected
                          ? "border-accent bg-accent/12"
                          : "border-border hover:border-accent/55"
                      }`}
                    >
                      <div
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                          isSelected
                            ? "border-accent bg-accent text-accent-foreground"
                            : "border-muted-foreground/35 bg-transparent"
                        }`}
                        aria-hidden="true"
                      >
                        {isSelected && <Check size={14} />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <span className="block text-sm font-semibold truncate">
                          {adicional.name}
                        </span>
                        <span className="block text-xs text-accent tabular-nums">
                          + {formatBRL(adicional.price)}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="mt-8">
            <label htmlFor="product-obs" className="text-sm font-semibold text-foreground block">
              Observações
            </label>
            <textarea
              id="product-obs"
              name="obs"
              className="mt-3 w-full rounded-xl border border-border bg-black/20 p-4 text-sm placeholder:text-muted-foreground focus:border-accent"
              rows={3}
              placeholder="Ex: Tirar a cebola, enviar copos…"
              value={obs}
              onChange={(e) => setObs(e.target.value)}
            />
          </div>

          <div className="mt-8 flex items-center justify-between border-t border-white/10 pt-6">
            <div>
              <p className="text-xs uppercase tracking-wider text-muted-foreground">Total</p>
              <p className="font-display text-3xl text-accent tabular-nums">
                {formatBRL(totalPrice)}
              </p>
            </div>
          </div>

          {isPaused ? (
            <div className="mt-6 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-center text-sm font-semibold text-red-300">
              Este item está temporariamente esgotado hoje. Escolha outro sabor no cardápio!
            </div>
          ) : (
            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <button
                type="button"
                onClick={handleAdd}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-full border border-accent/55 px-6 py-3.5 text-sm font-semibold text-accent transition-[background-color,border-color,transform] duration-200 hover:bg-accent/15 active:scale-[0.98] cursor-pointer"
              >
                {added ? (
                  <>
                    <Check size={18} aria-hidden="true" /> Adicionado
                  </>
                ) : (
                  <>
                    <ShoppingCart size={18} aria-hidden="true" /> Adicionar ao carrinho
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={handleBuy}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-accent px-6 py-3.5 text-sm font-bold text-accent-foreground shadow-md transition-transform duration-200 hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
              >
                Comprar agora
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
