import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useCallback, useMemo, useState } from "react";
import { ChevronLeft, ShoppingCart, Check } from "lucide-react";
import { useProducts, useCrusts, useAddons, type Addon } from "@/data/queries";
import { useCart, type CartSize } from "@/lib/commerce/cart";
import { formatBRL } from "@/lib/core/format";
import {
  useStoreOps,
  getActivePromoForProductToday,
  applyPromoDiscount,
} from "@/lib/store/store-ops";
import margheritaImg from "@/assets/pizza-margherita.jpg";
import calabresaImg from "@/assets/pizza-calabresa.jpg";

export const Route = createFileRoute("/_public/pizza/meia-a-meia")({
  validateSearch: (search: Record<string, unknown>) => ({
    f1: search.f1 as string,
    f2: search.f2 as string,
  }),
  component: MeiaAMeiaDetail,
});

function MeiaAMeiaDetail() {
  const { f1, f2 } = Route.useSearch();
  const navigate = useNavigate();
  const { add } = useCart();

  const { data: products, isLoading: loadingProducts } = useProducts();
  const { data: crusts } = useCrusts();
  const { data: addons } = useAddons();
  const { ops } = useStoreOps();

  const [size, setSize] = useState<CartSize>("grande");
  const [bordaIdx, setBordaIdx] = useState(0);
  const [selectedAdicionais, setSelectedAdicionais] = useState<Addon[]>([]);
  const [obs, setObs] = useState("");
  const [added, setAdded] = useState(false);

  const pizza1 = useMemo(() => products?.find((p) => p.slug === f1), [products, f1]);
  const pizza2 = useMemo(() => products?.find((p) => p.slug === f2), [products, f2]);

  const promo1 = useMemo(
    () => (pizza1 ? getActivePromoForProductToday(pizza1.id, ops.dayPromos) : null),
    [pizza1, ops.dayPromos],
  );
  const promo2 = useMemo(
    () => (pizza2 ? getActivePromoForProductToday(pizza2.id, ops.dayPromos) : null),
    [pizza2, ops.dayPromos],
  );

  const getFlavorPrice = useCallback(
    (s: "broto" | "grande") => {
      if (!pizza1 || !pizza2) return 0;
      const raw1 = s === "broto" ? pizza1.broto || 0 : pizza1.grande || 0;
      const raw2 = s === "broto" ? pizza2.broto || 0 : pizza2.grande || 0;
      const p1 = promo1 ? applyPromoDiscount(raw1, promo1.discountPercent) || raw1 : raw1;
      const p2 = promo2 ? applyPromoDiscount(raw2, promo2.discountPercent) || raw2 : raw2;
      return Math.max(p1, p2);
    },
    [pizza1, pizza2, promo1, promo2],
  );

  const basePrice = useMemo(
    () => getFlavorPrice(size === "broto" ? "broto" : "grande"),
    [getFlavorPrice, size],
  );

  const availableCrusts = useMemo(
    () => [{ id: "tradicional", name: "Tradicional", broto: 0, grande: 0 }, ...(crusts || [])],
    [crusts],
  );

  const bordaObj = availableCrusts[bordaIdx];
  const bordaPrice = size === "broto" ? bordaObj.broto : bordaObj.grande;

  const adicionaisPrice = useMemo(
    () => selectedAdicionais.reduce((sum, a) => sum + a.price, 0),
    [selectedAdicionais],
  );
  const totalPrice = basePrice + bordaPrice + adicionaisPrice;

  const cartName =
    pizza1 && pizza2
      ? bordaIdx === 0
        ? `Meio a Meio: ${pizza1.name} / ${pizza2.name}`
        : `Meio a Meio: ${pizza1.name} / ${pizza2.name} (${bordaObj.name})`
      : "";

  const toggleAddon = useCallback((adicional: Addon) => {
    setSelectedAdicionais((prev) =>
      prev.some((a) => a.name === adicional.name)
        ? prev.filter((a) => a.name !== adicional.name)
        : [...prev, adicional],
    );
  }, []);

  const handleAdd = useCallback(() => {
    if (!pizza1 || !pizza2) return;
    add({
      slug: `meia-${pizza1.slug}-${pizza2.slug}`,
      name: cartName,
      size,
      price: totalPrice,
      category: "meia-a-meia",
      adicionais: selectedAdicionais,
      obs,
    });
    setAdded(true);
    setTimeout(() => setAdded(false), 1500);
  }, [pizza1, pizza2, add, cartName, size, totalPrice, selectedAdicionais, obs]);

  const handleBuy = useCallback(() => {
    if (!pizza1 || !pizza2) return;
    add({
      slug: `meia-${pizza1.slug}-${pizza2.slug}`,
      name: cartName,
      size,
      price: totalPrice,
      category: "meia-a-meia",
      adicionais: selectedAdicionais,
      obs,
    });
    navigate({ to: "/carrinho" });
  }, [pizza1, pizza2, add, cartName, size, totalPrice, selectedAdicionais, obs, navigate]);

  if (loadingProducts) {
    return (
      <div className="mx-auto max-w-3xl px-6 py-40 text-center">
        <p className="font-display text-2xl text-muted-foreground animate-pulse">
          Carregando detalhes do produto…
        </p>
      </div>
    );
  }

  if (!pizza1 || !pizza2) {
    return (
      <div className="mx-auto max-w-md px-6 py-40 text-center">
        <h1 className="font-display text-3xl">Pizzas não encontradas</h1>
        <p className="mt-4 text-muted-foreground">
          Não foi possível carregar os sabores selecionados.
        </p>
        <Link
          to="/"
          className="mt-6 inline-flex rounded-full bg-accent px-6 py-3 text-sm font-semibold text-accent-foreground transition-transform hover:scale-105 active:scale-95"
        >
          Voltar ao início
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-6 pb-24 pt-28 md:pt-32">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-accent"
      >
        <ChevronLeft size={16} aria-hidden="true" /> Voltar ao cardápio
      </Link>

      <div className="capricho-card-elevated mt-5 overflow-hidden rounded-3xl border border-accent/25 bg-card backdrop-blur-md">
        <div className="flex aspect-[16/9] bg-black/40">
          <div className="relative flex w-1/2 items-center justify-center overflow-hidden border-r border-accent/25 p-4 sm:p-6">
            <img
              src={pizza1.image_url || margheritaImg}
              alt={pizza1.name}
              width={480}
              height={540}
              fetchPriority="high"
              className="absolute inset-0 h-full w-full object-cover opacity-40"
            />
            <div
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-background/45 to-black/45"
              aria-hidden="true"
            />
            <span
              className="relative z-10 font-display text-2xl sm:text-3xl md:text-4xl text-[#fff8de] text-center drop-shadow-lg"
              style={{ textShadow: "2px 2px 10px rgba(0,0,0,0.85)" }}
            >
              {pizza1.name}
            </span>
          </div>
          <div className="relative flex w-1/2 items-center justify-center overflow-hidden p-4 sm:p-6">
            <img
              src={pizza2.image_url || calabresaImg}
              alt={pizza2.name}
              width={480}
              height={540}
              fetchPriority="high"
              className="absolute inset-0 h-full w-full object-cover opacity-40"
            />
            <div
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-background/45 to-black/45"
              aria-hidden="true"
            />
            <span
              className="relative z-10 font-display text-2xl sm:text-3xl md:text-4xl text-[#fff8de] text-center drop-shadow-lg"
              style={{ textShadow: "2px 2px 10px rgba(0,0,0,0.85)" }}
            >
              {pizza2.name}
            </span>
          </div>
        </div>

        <div className="p-6 sm:p-8">
          <p className="text-xs font-semibold uppercase tracking-[0.4em] text-accent">
            Meia a Meia
          </p>
          <h1 className="mt-2 font-display text-3xl sm:text-4xl md:text-5xl text-[#fff8de]">
            1/2 {pizza1.name}
            <br />
            1/2 {pizza2.name}
          </h1>

          <div className="mt-8">
            <p className="text-sm font-semibold text-foreground">Escolha o tamanho</p>
            <div className="mt-3 grid grid-cols-2 gap-3">
              {(["broto", "grande"] as const).map((s) => {
                const maxPrice = getFlavorPrice(s);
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
                    <p className="mt-1 font-display text-2xl text-accent tabular-nums">
                      {formatBRL(maxPrice)}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {availableCrusts.length > 1 && (
            <div className="mt-8">
              <p className="text-sm font-semibold text-foreground">Bordas Recheadas (Opcional)</p>
              <div className="mt-3 flex flex-col gap-2">
                {availableCrusts.map((b, idx) => {
                  const bPrice = size === "broto" ? b.broto : b.grande;
                  const active = bordaIdx === idx;
                  return (
                    <button
                      key={b.id || idx}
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

          {addons && addons.length > 0 && (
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
            <label htmlFor="meia-obs" className="text-sm font-semibold text-foreground block">
              Observações
            </label>
            <textarea
              id="meia-obs"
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
        </div>
      </div>
    </div>
  );
}
