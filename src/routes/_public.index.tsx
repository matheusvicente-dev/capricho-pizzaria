import { useCallback, useMemo, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import {
  isBannerVisibleNow,
  parseBanners,
  useCategories,
  useProducts,
  useStoreSettings,
  type Product,
} from "@/data/queries";
import { useCart } from "@/lib/commerce/cart";
import { checkStoreAvailability } from "@/lib/store/store-hours";
import { resolveSiteMedia } from "@/lib/store/site-media";
import { useStoreOps } from "@/lib/store/store-ops";
import { HeroSection } from "@/components/site/home/HeroSection";
import { MenuCatalogSection } from "@/components/site/home/MenuCatalogSection";
import { ArtisanStorySection } from "@/components/site/home/ArtisanStorySection";
import { ReviewsSection } from "@/components/site/home/ReviewsSection";

export const Route = createFileRoute("/_public/")({
  component: Home,
  head: () => ({
    meta: [
      { title: "Capricho Pizzaria — Pizza artesanal em Caraguatatuba/SP" },
      { property: "og:url", content: "/" },
    ],
    links: [{ rel: "canonical", href: "/" }],
  }),
});

function Home() {
  const { data: categories } = useCategories();
  const { data: products } = useProducts();
  const { data: settings } = useStoreSettings();

  const activeBanners = useMemo(
    () =>
      settings?.promo_banner_active
        ? parseBanners(settings).filter((b) => isBannerVisibleNow(b))
        : [],
    [settings],
  );
  const siteMedia = useMemo(() => resolveSiteMedia(settings?.site_media), [settings]);
  const availability = useMemo(() => checkStoreAvailability(settings), [settings]);

  const [isMeiaAMeiaMode, setIsMeiaAMeiaMode] = useState(false);
  const [selectedFlavors, setSelectedFlavors] = useState<Product[]>([]);

  const { add } = useCart();
  const navigate = useNavigate();
  const { ops, lastOrder } = useStoreOps();

  const handleRepeatLastOrder = useCallback(() => {
    if (!lastOrder || lastOrder.items.length === 0) return;
    lastOrder.items.forEach((item) => {
      add(
        {
          slug: item.slug,
          name: item.name,
          size: item.size,
          price: item.price,
          category: item.category,
          adicionais: item.adicionais,
          obs: item.obs,
        },
        item.qty,
      );
    });
    toast.success("Itens do seu último pedido adicionados ao carrinho!");
    navigate({ to: "/carrinho" });
  }, [lastOrder, add, navigate]);

  const handleStartMeiaAMeia = useCallback(() => {
    setIsMeiaAMeiaMode(true);
    document.getElementById("cardapio-completo")?.scrollIntoView({ behavior: "smooth" });
  }, []);

  const handleCloseMeiaAMeia = useCallback(() => {
    setIsMeiaAMeiaMode(false);
    setSelectedFlavors([]);
  }, []);

  const handleAddFlavor = useCallback((pizza: Product) => {
    setSelectedFlavors((prev) => {
      if (prev.length >= 2 || prev.some((p) => p.slug === pizza.slug)) return prev;
      return [...prev, pizza];
    });
  }, []);

  const handleRemoveFlavor = useCallback((slug: string) => {
    setSelectedFlavors((prev) => prev.filter((p) => p.slug !== slug));
  }, []);

  const handleFinalizeChoice = useCallback(() => {
    if (selectedFlavors.length !== 2) return;
    navigate({
      to: "/pizza/meia-a-meia",
      search: {
        f1: selectedFlavors[0].slug,
        f2: selectedFlavors[1].slug,
      },
    });
    setIsMeiaAMeiaMode(false);
    setSelectedFlavors([]);
  }, [selectedFlavors, navigate]);

  return (
    <div>
      <HeroSection
        galleryPhotos={siteMedia.galleryActive ? siteMedia.gallery : []}
        lastOrder={lastOrder}
        onRepeatLastOrder={handleRepeatLastOrder}
        isOpen={availability.isOpen}
        deliveryTimeEstimate={ops.deliveryTimeEstimate}
        pickupTimeEstimate={ops.pickupTimeEstimate}
      />

      <MenuCatalogSection
        activeBanners={activeBanners}
        categories={categories}
        products={products}
        lastOrder={lastOrder}
        pausedProductIds={ops.pausedProductIds}
        dayPromos={ops.dayPromos}
        isMeiaAMeiaMode={isMeiaAMeiaMode}
        selectedFlavors={selectedFlavors}
        onStartMeiaAMeia={handleStartMeiaAMeia}
        onCloseMeiaAMeia={handleCloseMeiaAMeia}
        onAddFlavor={handleAddFlavor}
        onRemoveFlavor={handleRemoveFlavor}
        onFinalizeMeiaAMeia={handleFinalizeChoice}
        onRepeatLastOrder={handleRepeatLastOrder}
      />

      <ArtisanStorySection settings={settings} photos={siteMedia.house} />

      <ReviewsSection />
    </div>
  );
}
