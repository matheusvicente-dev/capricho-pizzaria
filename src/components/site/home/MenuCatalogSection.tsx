import { useCallback, useEffect, useMemo, useState, type MouseEvent } from "react";
import { Link } from "@tanstack/react-router";
import useEmblaCarousel from "embla-carousel-react";
import {
  Ban,
  ChevronLeft,
  ChevronRight,
  Flame,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import type { Category, Product, PromoBanner } from "@/data/queries";
import { formatBRL } from "@/lib/core/format";
import {
  applyPromoDiscount,
  getActivePromoForProductToday,
  isProductPaused,
  type LastCustomerOrder,
  type ProductDayPromo,
  type ProductId,
} from "@/lib/store/store-ops";
import { Reveal } from "@/components/site/Reveal";
import heroPizzaImg from "@/assets/hero-pizza.jpg";

interface MenuCatalogSectionProps {
  activeBanners: PromoBanner[];
  categories?: Category[];
  products?: Product[];
  lastOrder: LastCustomerOrder | null;
  pausedProductIds: ProductId[];
  dayPromos: Record<string, ProductDayPromo>;
  isMeiaAMeiaMode: boolean;
  selectedFlavors: Product[];
  onStartMeiaAMeia: () => void;
  onCloseMeiaAMeia: () => void;
  onAddFlavor: (pizza: Product) => void;
  onRemoveFlavor: (slug: string) => void;
  onFinalizeMeiaAMeia: () => void;
  onRepeatLastOrder: () => void;
}

function normalizeSearchText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function CategoryHeader({ title }: { title: string }) {
  return (
    <div className="mb-6 mt-12 flex items-center gap-4 first:mt-0">
      <div className="inline-block rounded-2xl border-2 border-[#fff8de]/35 bg-accent px-7 py-2.5 shadow-[0_8px_20px_rgba(0,0,0,0.3)]">
        <h2
          className="font-script text-3xl sm:text-4xl md:text-5xl text-accent-foreground tracking-wide"
          style={{ textShadow: "1px 1px 2px rgba(255,255,255,0.22)" }}
        >
          {title}
        </h2>
      </div>
      <div
        className="h-px flex-1 bg-gradient-to-r from-accent/50 to-transparent"
        aria-hidden="true"
      />
    </div>
  );
}

function ProductBadges({
  isPaused,
  discountPercent,
  featured,
  compactPromo = false,
}: {
  isPaused: boolean;
  discountPercent?: number;
  featured?: boolean;
  compactPromo?: boolean;
}) {
  return (
    <>
      {isPaused && (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-red-500/25 text-red-200 border border-red-400/40 text-[10px] font-bold shrink-0">
          <Ban size={11} aria-hidden="true" /> Esgotado Hoje
        </span>
      )}
      {!isPaused && discountPercent !== undefined && (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/25 text-emerald-200 border border-emerald-400/40 text-[10px] font-bold shrink-0 shadow-sm tabular-nums">
          <Sparkles size={11} aria-hidden="true" />{" "}
          {compactPromo ? `-${discountPercent}% Hoje` : `Promo do Dia (-${discountPercent}%)`}
        </span>
      )}
      {featured && !isPaused && (
        <span
          className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-orange-500/20 text-orange-300 border border-orange-500/35 text-[10px] font-bold shrink-0 shadow-sm"
          title="Mais Pedido"
        >
          <Flame
            size={12}
            className="fill-orange-400 text-orange-400 animate-pulse"
            aria-hidden="true"
          />{" "}
          Mais Pedido
        </span>
      )}
    </>
  );
}

export function MenuCatalogSection({
  activeBanners,
  categories,
  products,
  lastOrder,
  pausedProductIds,
  dayPromos,
  isMeiaAMeiaMode,
  selectedFlavors,
  onStartMeiaAMeia,
  onCloseMeiaAMeia,
  onAddFlavor,
  onRemoveFlavor,
  onFinalizeMeiaAMeia,
  onRepeatLastOrder,
}: MenuCatalogSectionProps) {
  const [bannerEmblaRef, bannerEmblaApi] = useEmblaCarousel({
    loop: true,
    align: "center",
    skipSnaps: false,
  });
  const [currentBannerIndex, setCurrentBannerIndex] = useState(0);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    if (!bannerEmblaApi) return;
    const onSelect = () => {
      setCurrentBannerIndex(bannerEmblaApi.selectedScrollSnap());
    };
    bannerEmblaApi.on("select", onSelect);
    return () => {
      bannerEmblaApi.off("select", onSelect);
    };
  }, [bannerEmblaApi]);

  useEffect(() => {
    if (!bannerEmblaApi || activeBanners.length <= 1) return;
    const timer = setInterval(() => {
      bannerEmblaApi.scrollNext();
    }, 5500);
    return () => clearInterval(timer);
  }, [bannerEmblaApi, activeBanners.length]);

  const scrollBanner = useCallback(
    (direction: "left" | "right") => {
      if (!bannerEmblaApi) return;
      if (direction === "left") bannerEmblaApi.scrollPrev();
      else bannerEmblaApi.scrollNext();
    },
    [bannerEmblaApi],
  );

  const handleBannerClick = useCallback((e: MouseEvent<HTMLAnchorElement>, link: string) => {
    if (!link || link === "#cardapio-completo" || link === "#promocoes" || link.startsWith("#")) {
      e.preventDefault();
      const targetId = (link || "#cardapio-completo").replace("#", "");
      document.getElementById(targetId)?.scrollIntoView({ behavior: "smooth" });
    }
  }, []);

  const normalizedQuery = useMemo(() => normalizeSearchText(searchQuery), [searchQuery]);

  const productsByCategory = useMemo(() => {
    const map = new Map<string, Product[]>();
    if (!products) return map;
    for (const product of products) {
      if (normalizedQuery) {
        const haystack = normalizeSearchText(`${product.name} ${product.description || ""}`);
        if (!haystack.includes(normalizedQuery)) continue;
      }
      const list = map.get(product.category);
      if (list) list.push(product);
      else map.set(product.category, [product]);
    }
    return map;
  }, [products, normalizedQuery]);

  const visibleCategories = useMemo(
    () => (categories || []).filter((cat) => (productsByCategory.get(cat.slug) || []).length > 0),
    [categories, productsByCategory],
  );

  const selectedFlavorSlugs = useMemo(
    () => new Set(selectedFlavors.map((f) => f.slug)),
    [selectedFlavors],
  );

  const orphanPromoProducts = useMemo(() => {
    if (categories?.some((c) => c.slug === "promocoes")) return [];
    return productsByCategory.get("promocoes") ?? [];
  }, [categories, productsByCategory]);

  const scrollToCategory = useCallback((slug: string) => {
    document.getElementById(`cat-${slug}`)?.scrollIntoView({ behavior: "smooth" });
  }, []);

  return (
    <>
      <section id="cardapio" className="relative scroll-mt-24 pb-8 pt-2">
        <div className="mx-auto max-w-6xl px-6">
          {/* Multi-banner Promocional */}
          {activeBanners.length === 1 && (
            <Reveal className="mb-10">
              <a
                href={activeBanners[0].link || "#cardapio-completo"}
                onClick={(e) => handleBannerClick(e, activeBanners[0].link)}
                className="block overflow-hidden rounded-2xl shadow-lg border border-accent/25 transition-transform duration-300 hover:scale-[1.01] cursor-pointer group"
              >
                <img
                  src={activeBanners[0].image_url}
                  alt={activeBanners[0].title || "Promoção"}
                  width={1200}
                  height={420}
                  loading="lazy"
                  className="w-full h-auto object-cover max-h-[420px] transition-transform duration-500 group-hover:scale-[1.02]"
                />
              </a>
            </Reveal>
          )}

          {activeBanners.length > 1 && (
            <Reveal className="mb-10 relative group">
              <div
                className="overflow-hidden rounded-2xl border border-accent/25 shadow-xl"
                ref={bannerEmblaRef}
              >
                <div className="flex">
                  {activeBanners.map((banner, idx) => (
                    <div key={banner.id || idx} className="shrink-0 w-full min-w-0">
                      <a
                        href={banner.link || "#cardapio-completo"}
                        onClick={(e) => handleBannerClick(e, banner.link)}
                        className="block overflow-hidden cursor-pointer"
                      >
                        <img
                          src={banner.image_url}
                          alt={banner.title || `Promoção ${idx + 1}`}
                          width={1200}
                          height={420}
                          loading="lazy"
                          className="w-full h-auto object-cover max-h-[420px] min-h-[160px]"
                        />
                      </a>
                    </div>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={() => scrollBanner("left")}
                aria-label="Banner anterior"
                className="absolute left-3 top-1/2 -translate-y-1/2 bg-black/65 hover:bg-black/90 text-white p-2.5 rounded-full opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity z-10 backdrop-blur-sm border border-white/20 shadow-lg cursor-pointer"
              >
                <ChevronLeft size={22} aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => scrollBanner("right")}
                aria-label="Próximo banner"
                className="absolute right-3 top-1/2 -translate-y-1/2 bg-black/65 hover:bg-black/90 text-white p-2.5 rounded-full opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity z-10 backdrop-blur-sm border border-white/20 shadow-lg cursor-pointer"
              >
                <ChevronRight size={22} aria-hidden="true" />
              </button>

              <div className="flex items-center justify-center gap-2 mt-3">
                {activeBanners.map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => bannerEmblaApi?.scrollTo(idx)}
                    aria-label={`Ir para banner ${idx + 1}`}
                    className={`h-2 rounded-full transition-[width,background-color] duration-200 cursor-pointer ${
                      currentBannerIndex === idx
                        ? "w-7 bg-accent shadow-sm"
                        : "w-2 bg-muted-foreground/30 hover:bg-muted-foreground/60"
                    }`}
                  />
                ))}
              </div>
            </Reveal>
          )}

          <div id="cardapio-completo" className="scroll-mt-24 md:scroll-mt-28">
            {/* BARRA DE REPETIR ÚLTIMO PEDIDO & ACOMPANHAMENTO */}
            {lastOrder && lastOrder.items.length > 0 && (
              <Reveal className="mb-8">
                <div className="capricho-card-elevated rounded-2xl bg-card text-card-foreground backdrop-blur-md border border-accent/40 p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-accent">
                      <RotateCcw size={14} aria-hidden="true" />
                      <span>Peça de novo em 1 clique</span>
                    </div>
                    <p className="text-sm font-semibold text-white mt-1 truncate">
                      Último pedido: {lastOrder.items.map((i) => `${i.qty}x ${i.name}`).join(", ")}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2.5 shrink-0 w-full sm:w-auto">
                    {lastOrder.orderNumber && (
                      <Link
                        to="/pedido/$id"
                        params={{ id: lastOrder.orderId ?? String(lastOrder.orderNumber) }}
                        className="flex-1 sm:flex-initial text-center px-4 py-2 rounded-full border border-white/20 bg-white/5 hover:bg-white/15 text-xs font-semibold text-white transition-colors"
                      >
                        🛵 Acompanhar #{lastOrder.orderNumber}
                      </Link>
                    )}
                    <button
                      type="button"
                      onClick={onRepeatLastOrder}
                      className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-5 py-2 rounded-full bg-accent text-accent-foreground text-xs font-bold shadow-md transition-transform duration-200 hover:scale-[1.03] active:scale-[0.97] cursor-pointer"
                    >
                      <RotateCcw size={13} aria-hidden="true" /> Repetir Meu Último Pedido
                    </button>
                  </div>
                </div>
              </Reveal>
            )}

            <Reveal className="text-center mb-8">
              <p className="text-xs font-semibold uppercase tracking-[0.4em] text-accent">
                Cardápio Completo
              </p>
            </Reveal>

            {/* BANNER EDITORIAL MEIA A MEIA COM IDENTIDADE VINHO + DOURADO */}
            <Reveal className="mb-8">
              <button
                type="button"
                onClick={onStartMeiaAMeia}
                className="capricho-card-elevated relative w-full group flex flex-col items-center justify-center overflow-hidden rounded-3xl border-2 border-accent/60 bg-card p-8 sm:p-10 text-center transition-[border-color,transform] duration-300 hover:border-accent hover:-translate-y-0.5 active:scale-[0.99] cursor-pointer"
              >
                <img
                  src={heroPizzaImg}
                  alt=""
                  width={1200}
                  height={400}
                  loading="lazy"
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-25 transition-transform duration-700 group-hover:scale-105"
                />
                <div
                  className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/55 via-background/70 to-black/75"
                  aria-hidden="true"
                />
                <span className="relative mb-2 inline-flex items-center gap-1.5 rounded-full border border-accent/40 bg-accent/15 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.2em] text-accent">
                  <Sparkles size={12} aria-hidden="true" /> Escolha 2 Metades
                </span>
                <h3 className="relative font-display text-3xl md:text-4xl text-[#fff8de] drop-shadow-md">
                  Pizza Meia a Meia
                </h3>
                <p className="relative mt-2 text-sm md:text-base text-[#ebdcd0] max-w-xl mx-auto font-medium">
                  Não consegue decidir? Combine dois sabores e monte a pizza perfeita do seu jeito —
                  vale o valor do sabor mais caro.
                </p>
                <span className="relative mt-5 inline-flex items-center justify-center gap-2 rounded-full bg-accent px-6 py-2.5 text-sm font-bold text-accent-foreground shadow-md transition-transform duration-200 group-hover:scale-105">
                  Montar agora <ChevronRight size={16} aria-hidden="true" />
                </span>
              </button>
            </Reveal>

            {/* BUSCA INSTANTANEA & NAVEGACAO RAPIDA POR CATEGORIA */}
            <div className="mb-10 flex flex-col gap-3 rounded-2xl border border-accent/20 bg-card/90 p-3.5 sm:p-4 backdrop-blur-md lg:flex-row lg:items-center lg:justify-between">
              <div className="relative w-full lg:w-72 shrink-0">
                <label htmlFor="menu-flavor-search" className="sr-only">
                  Buscar sabor ou ingrediente no cardápio
                </label>
                <Search
                  size={16}
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-accent/80"
                  aria-hidden="true"
                />
                <input
                  id="menu-flavor-search"
                  name="menuSearch"
                  type="search"
                  autoComplete="off"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Buscar sabor ou ingrediente…"
                  className="w-full rounded-full border border-border/80 bg-black/25 py-2 pl-10 pr-9 text-sm text-foreground placeholder:text-muted-foreground/75 transition-colors focus:border-accent"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    aria-label="Limpar busca de sabores"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-muted-foreground hover:bg-white/10 hover:text-white cursor-pointer"
                  >
                    <X size={14} aria-hidden="true" />
                  </button>
                )}
              </div>

              <div
                aria-label="Atalhos de categorias do cardápio"
                className="flex flex-wrap items-center gap-2 no-scrollbar"
              >
                {categories?.map((cat) => (
                  <button
                    key={cat.slug}
                    type="button"
                    onClick={() => scrollToCategory(cat.slug)}
                    className="rounded-full border border-accent/25 bg-black/20 px-3.5 py-1.5 text-xs font-semibold text-[#fff8de]/90 transition-[border-color,background-color,color,transform] duration-200 hover:border-accent hover:bg-accent hover:text-accent-foreground active:scale-95 cursor-pointer"
                  >
                    {cat.name}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {normalizedQuery &&
            visibleCategories.length === 0 &&
            orphanPromoProducts.length === 0 && (
              <div className="my-10 rounded-2xl border border-accent/25 bg-card p-8 text-center">
                <p className="font-display text-xl text-white">
                  Nenhum sabor encontrado para “{searchQuery}”
                </p>
                <p className="mt-2 text-sm text-muted-foreground">
                  Tente buscar por outro ingrediente ou limpe o filtro para ver todo o cardápio.
                </p>
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="mt-4 inline-flex items-center gap-2 rounded-full bg-accent px-5 py-2 text-xs font-bold text-accent-foreground shadow transition-transform hover:scale-105 active:scale-95 cursor-pointer"
                >
                  Limpar busca
                </button>
              </div>
            )}

          {visibleCategories.map((cat) => {
            const catProducts = productsByCategory.get(cat.slug) || [];
            if (catProducts.length === 0) return null;

            const hasSizes = catProducts.some((p) => p.broto !== null || p.grande !== null);

            return (
              <div key={cat.slug} id={`cat-${cat.slug}`} className="mb-12 scroll-mt-24">
                <Reveal className="text-left">
                  <CategoryHeader title={cat.name} />
                </Reveal>

                {hasSizes ? (
                  <Reveal className="mt-4">
                    <div className="capricho-card-elevated bg-card text-card-foreground backdrop-blur-md rounded-2xl border border-accent/20 p-4 sm:p-6 overflow-hidden">
                      <div
                        className={`grid ${
                          isMeiaAMeiaMode
                            ? "grid-cols-[1fr_auto_auto_auto] gap-x-2 sm:gap-x-4"
                            : "grid-cols-[1fr_auto_auto] gap-x-4 sm:gap-x-10"
                        } border-b border-white/10 pb-3 text-xs font-bold uppercase tracking-widest text-accent`}
                      >
                        <span className="text-left pl-2">Sabor</span>
                        <span
                          className={`text-right pr-2 ${
                            isMeiaAMeiaMode ? "w-16 sm:w-20" : "w-20 sm:w-24"
                          }`}
                        >
                          Broto
                        </span>
                        <span
                          className={`text-right pr-2 ${
                            isMeiaAMeiaMode ? "w-16 sm:w-20" : "w-20 sm:w-24"
                          }`}
                        >
                          Grande
                        </span>
                        {isMeiaAMeiaMode && <span className="w-[34px] sm:w-[42px] ml-2 sm:ml-4" />}
                      </div>

                      <div className="divide-y divide-white/10">
                        {catProducts.map((p) => {
                          const isSelected = selectedFlavorSlugs.has(p.slug);
                          const isPaused = isProductPaused(p.id, pausedProductIds);
                          const activePromo = getActivePromoForProductToday(p.id, dayPromos);
                          const brotoPrice = activePromo
                            ? applyPromoDiscount(p.broto, activePromo.discountPercent)
                            : p.broto;
                          const grandePrice = activePromo
                            ? applyPromoDiscount(p.grande, activePromo.discountPercent)
                            : p.grande;

                          if (isMeiaAMeiaMode) {
                            return (
                              <div
                                key={p.slug}
                                className={`group grid grid-cols-[1fr_auto_auto_auto] items-center gap-x-2 sm:gap-x-4 py-3.5 px-2 rounded-xl transition-colors hover:bg-white/[0.06] ${
                                  isSelected || isPaused ? "opacity-60" : ""
                                }`}
                              >
                                <div className="pr-2 min-w-0">
                                  <h3 className="font-display text-lg text-white font-medium leading-tight transition-colors group-hover:text-accent flex items-center gap-1.5 flex-wrap">
                                    <span>{p.name}</span>
                                    <ProductBadges
                                      isPaused={isPaused}
                                      discountPercent={activePromo?.discountPercent}
                                      featured={p.featured}
                                    />
                                  </h3>
                                  <p className="mt-1 text-xs leading-snug text-[#ebdcd0] sm:text-sm">
                                    {p.description}
                                  </p>
                                </div>
                                <span className="w-16 sm:w-20 pr-2 text-right font-display text-sm text-accent font-semibold sm:text-base tabular-nums">
                                  {brotoPrice ? formatBRL(brotoPrice) : "—"}
                                </span>
                                <span className="w-16 sm:w-20 pr-2 text-right font-display text-sm text-accent font-semibold sm:text-base tabular-nums">
                                  {grandePrice ? formatBRL(grandePrice) : "—"}
                                </span>
                                <button
                                  type="button"
                                  disabled={
                                    isPaused || (!isSelected && selectedFlavors.length >= 2)
                                  }
                                  aria-label={
                                    isSelected
                                      ? `Remover ${p.name} do meio a meio`
                                      : `Adicionar ${p.name} ao meio a meio`
                                  }
                                  onClick={() =>
                                    isSelected ? onRemoveFlavor(p.slug) : onAddFlavor(p)
                                  }
                                  className={`ml-2 sm:ml-4 rounded-full p-2 transition-[background-color,color,transform] duration-150 active:scale-90 cursor-pointer ${
                                    isSelected
                                      ? "bg-destructive/15 text-destructive hover:bg-destructive hover:text-destructive-foreground"
                                      : "bg-accent/15 text-accent hover:bg-accent hover:text-accent-foreground disabled:opacity-45"
                                  }`}
                                >
                                  {isSelected ? (
                                    <Trash2 size={18} aria-hidden="true" />
                                  ) : (
                                    <Plus size={18} aria-hidden="true" />
                                  )}
                                </button>
                              </div>
                            );
                          }

                          if (isPaused) {
                            return (
                              <div
                                key={p.slug}
                                className="grid grid-cols-[1fr_auto_auto] items-center gap-x-4 py-3.5 px-2 rounded-xl opacity-55 cursor-not-allowed sm:gap-x-10"
                              >
                                <div className="pr-2 min-w-0">
                                  <h3 className="font-display text-lg text-white font-medium leading-tight flex items-center gap-1.5 flex-wrap">
                                    <span>{p.name}</span>
                                    <ProductBadges isPaused />
                                  </h3>
                                  <p className="mt-1 text-xs leading-snug text-[#ebdcd0] sm:text-sm">
                                    {p.description}
                                  </p>
                                </div>
                                <span className="w-20 pr-2 text-right font-display text-sm text-white/40 sm:w-24">
                                  Indisp.
                                </span>
                                <span className="w-20 pr-2 text-right font-display text-sm text-white/40 sm:w-24">
                                  Indisp.
                                </span>
                              </div>
                            );
                          }

                          return (
                            <Link
                              key={p.slug}
                              to="/pizza/$slug"
                              params={{ slug: p.slug }}
                              className="group grid grid-cols-[1fr_auto_auto] items-center gap-x-4 py-3.5 px-2 rounded-xl transition-colors hover:bg-white/[0.06] sm:gap-x-10"
                            >
                              <div className="pr-2 min-w-0">
                                <h3 className="font-display text-lg text-white font-medium leading-tight transition-colors group-hover:text-accent flex items-center gap-1.5 flex-wrap">
                                  <span>{p.name}</span>
                                  <ProductBadges
                                    isPaused={false}
                                    discountPercent={activePromo?.discountPercent}
                                    featured={p.featured}
                                  />
                                  <ChevronRight
                                    size={14}
                                    aria-hidden="true"
                                    className="ml-1 inline opacity-0 transition-opacity group-hover:opacity-100 text-accent"
                                  />
                                </h3>
                                <p className="mt-1 text-xs leading-snug text-[#ebdcd0] sm:text-sm">
                                  {p.description}
                                </p>
                              </div>
                              <div className="w-20 pr-2 text-right sm:w-24 tabular-nums">
                                {activePromo && p.broto && (
                                  <span className="block text-[10px] text-white/45 line-through">
                                    {formatBRL(p.broto)}
                                  </span>
                                )}
                                <span className="font-display text-sm text-accent font-semibold sm:text-base">
                                  {brotoPrice
                                    ? formatBRL(brotoPrice)
                                    : p.price
                                      ? formatBRL(p.price)
                                      : "—"}
                                </span>
                              </div>
                              <div className="w-20 pr-2 text-right sm:w-24 tabular-nums">
                                {activePromo && p.grande && (
                                  <span className="block text-[10px] text-white/45 line-through">
                                    {formatBRL(p.grande)}
                                  </span>
                                )}
                                <span className="font-display text-sm text-accent font-semibold sm:text-base">
                                  {grandePrice ? formatBRL(grandePrice) : "—"}
                                </span>
                              </div>
                            </Link>
                          );
                        })}
                      </div>
                    </div>
                  </Reveal>
                ) : (
                  <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {catProducts.map((p) => {
                      const isPaused = isProductPaused(p.id, pausedProductIds);
                      const activePromo = getActivePromoForProductToday(p.id, dayPromos);
                      const finalPrice = activePromo
                        ? applyPromoDiscount(p.price, activePromo.discountPercent)
                        : p.price;

                      if (isPaused) {
                        return (
                          <div
                            key={p.slug}
                            className="capricho-card-elevated flex items-center justify-between p-4 rounded-2xl bg-card text-card-foreground backdrop-blur-md border border-border opacity-55 cursor-not-allowed"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              {p.image_url && (
                                <img
                                  src={p.image_url}
                                  alt={p.name}
                                  width={64}
                                  height={64}
                                  loading="lazy"
                                  className="w-16 h-16 rounded-xl object-cover shrink-0 border border-accent/20 grayscale"
                                />
                              )}
                              <div className="min-w-0">
                                <h3 className="font-display text-lg text-white font-medium truncate flex items-center gap-1.5 flex-wrap">
                                  <span className="truncate">{p.name}</span>
                                  <ProductBadges isPaused />
                                </h3>
                                {p.description && (
                                  <p className="mt-1 text-xs text-[#ebdcd0] line-clamp-2">
                                    {p.description}
                                  </p>
                                )}
                              </div>
                            </div>
                            <div className="font-display text-sm text-white/40 font-semibold whitespace-nowrap ml-4 shrink-0">
                              Indisp.
                            </div>
                          </div>
                        );
                      }

                      return (
                        <Link
                          key={p.slug}
                          to="/pizza/$slug"
                          params={{ slug: p.slug }}
                          className="capricho-card-elevated group flex items-center justify-between p-4 rounded-2xl bg-card text-card-foreground backdrop-blur-md border border-accent/20 hover:border-accent/55 transition-[border-color,transform] duration-200 hover:-translate-y-0.5"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            {p.image_url && (
                              <img
                                src={p.image_url}
                                alt={p.name}
                                width={64}
                                height={64}
                                loading="lazy"
                                className="w-16 h-16 rounded-xl object-cover shrink-0 border border-accent/20 transition-transform duration-300 group-hover:scale-105"
                              />
                            )}
                            <div className="min-w-0">
                              <h3 className="font-display text-lg text-white font-medium group-hover:text-accent transition-colors flex items-center gap-1.5 flex-wrap">
                                <span className="truncate">{p.name}</span>
                                <ProductBadges
                                  isPaused={false}
                                  discountPercent={activePromo?.discountPercent}
                                  featured={p.featured}
                                  compactPromo
                                />
                                <ChevronRight
                                  size={14}
                                  aria-hidden="true"
                                  className="ml-1 inline opacity-0 transition-opacity group-hover:opacity-100 text-accent"
                                />
                              </h3>
                              {p.description && (
                                <p className="mt-1 text-xs text-[#ebdcd0] line-clamp-2">
                                  {p.description}
                                </p>
                              )}
                            </div>
                          </div>
                          <div className="text-right whitespace-nowrap ml-4 shrink-0 tabular-nums">
                            {activePromo && p.price && (
                              <span className="block text-[10px] text-white/45 line-through">
                                {formatBRL(p.price)}
                              </span>
                            )}
                            <span className="font-display text-lg text-accent font-semibold">
                              {finalPrice !== null && finalPrice !== undefined
                                ? formatBRL(finalPrice)
                                : "—"}
                            </span>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}

          {orphanPromoProducts.length > 0 && (
            <div className="mb-12">
              <Reveal className="text-left">
                <CategoryHeader title="Promoções" />
              </Reveal>
              <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
                {orphanPromoProducts.map((p) => (
                  <Link
                    key={p.slug}
                    to="/pizza/$slug"
                    params={{ slug: p.slug }}
                    className="capricho-card-elevated group flex items-center justify-between p-4 rounded-2xl bg-card text-card-foreground backdrop-blur-md border border-amber-500/35 hover:border-amber-400 transition-[border-color,transform] duration-200 hover:-translate-y-0.5"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {p.image_url && (
                        <img
                          src={p.image_url}
                          alt={p.name}
                          width={64}
                          height={64}
                          loading="lazy"
                          className="w-16 h-16 rounded-xl object-cover shrink-0 border border-amber-500/30"
                        />
                      )}
                      <div className="min-w-0">
                        <h3 className="font-display text-lg text-white font-medium group-hover:text-accent transition-colors truncate flex items-center gap-1.5">
                          <span className="truncate">{p.name}</span>
                          <ProductBadges isPaused={false} featured={p.featured} />
                          <ChevronRight
                            size={14}
                            aria-hidden="true"
                            className="ml-1 inline opacity-0 transition-opacity group-hover:opacity-100 text-accent"
                          />
                        </h3>
                        {p.description && (
                          <p className="mt-1 text-xs text-[#ebdcd0] line-clamp-2">
                            {p.description}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="font-display text-lg text-accent font-semibold whitespace-nowrap ml-4 shrink-0 tabular-nums">
                      {p.price ? formatBRL(p.price) : "—"}
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* WIDGET MEIA A MEIA FLUTUANTE */}
      {isMeiaAMeiaMode && (
        <div className="fixed bottom-0 left-0 right-0 z-50 bg-background/95 backdrop-blur-xl border-t border-accent shadow-[0_-10px_40px_rgba(0,0,0,0.35)] overscroll-contain animate-slide-up">
          <div className="mx-auto max-w-6xl px-6 py-4 flex flex-col md:flex-row gap-6 items-center justify-between">
            <div className="flex-1 w-full">
              <div className="flex justify-between items-center mb-2">
                <h3 className="font-display text-lg text-accent">Modo Meia a Meia</h3>
                <button
                  type="button"
                  onClick={onCloseMeiaAMeia}
                  aria-label="Fechar modo meia a meio"
                  className="rounded-full p-1 text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  <X size={20} aria-hidden="true" />
                </button>
              </div>
              <div className="flex flex-wrap gap-2 mb-2">
                {selectedFlavors.map((f) => (
                  <div
                    key={f.slug}
                    className="flex items-center gap-2 bg-secondary px-3 py-1.5 rounded-full text-sm font-semibold"
                  >
                    <span>{f.name}</span>
                    <button
                      type="button"
                      onClick={() => onRemoveFlavor(f.slug)}
                      aria-label={`Remover ${f.name}`}
                      className="hover:text-destructive text-muted-foreground transition-colors cursor-pointer"
                    >
                      <Trash2 size={14} aria-hidden="true" />
                    </button>
                  </div>
                ))}
                {Array.from({ length: 2 - selectedFlavors.length }).map((_, i) => (
                  <div
                    key={i}
                    className="flex items-center gap-1 border border-dashed border-border px-3 py-1.5 rounded-full text-sm text-muted-foreground"
                  >
                    Escolha um sabor…
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4 w-full md:w-auto">
              <button
                type="button"
                disabled={selectedFlavors.length < 2}
                onClick={onFinalizeMeiaAMeia}
                className="bg-accent text-accent-foreground px-6 py-2.5 rounded-full font-bold shadow-md disabled:opacity-50 disabled:grayscale transition-[opacity,transform] duration-200 hover:scale-[1.03] active:scale-[0.97] flex items-center gap-2 whitespace-nowrap ml-auto cursor-pointer"
              >
                Finalizar escolha <ChevronRight size={18} aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
