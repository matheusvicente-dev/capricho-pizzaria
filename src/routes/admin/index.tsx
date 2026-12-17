import type React from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { AdminPageHeader, AdminShell } from "@/components/admin/layout/AdminShell";
import { AddonModal } from "@/components/admin/catalog/AddonModal";
import { BannerModal } from "@/components/admin/catalog/BannerModal";
import { BannersTab } from "@/components/admin/catalog/BannersTab";
import { CatalogTabsNav } from "@/components/admin/catalog/CatalogTabsNav";
import { CategoriesTab } from "@/components/admin/catalog/CategoriesTab";
import { CategoryModal } from "@/components/admin/catalog/CategoryModal";
import { ComplementsTab } from "@/components/admin/catalog/ComplementsTab";
import { CouponPopupTab } from "@/components/admin/catalog/CouponPopupTab";
import { CrustModal } from "@/components/admin/catalog/CrustModal";
import { DayPromoModal } from "@/components/admin/catalog/DayPromoModal";
import { DeleteConfirmModal } from "@/components/admin/catalog/DeleteConfirmModal";
import { NeighborhoodModal } from "@/components/admin/catalog/NeighborhoodModal";
import { NeighborhoodsTab } from "@/components/admin/catalog/NeighborhoodsTab";
import { PhotosTab } from "@/components/admin/catalog/PhotosTab";
import { ProductModal } from "@/components/admin/catalog/ProductModal";
import { ProductsTab } from "@/components/admin/catalog/ProductsTab";
import {
  type AdminSearch,
  type DeleteConfirmState,
  type TabKey,
  VALID_TABS,
} from "@/components/admin/catalog/types";
import { useBannerAndSettings } from "@/components/admin/catalog/useBannerAndSettings";
import {
  uploadCatalogImage,
  useCatalogMutations,
} from "@/components/admin/catalog/useCatalogMutations";
import {
  type Addon,
  type Category,
  type Crust,
  type Neighborhood,
  type Product,
  useAddons,
  useCategories,
  useCouponsAdmin,
  useCrusts,
  useNeighborhoods,
  useProducts,
  useStoreSettings,
} from "@/data/queries";
import { useStoreOps } from "@/lib/store/store-ops";

export const Route = createFileRoute("/admin/")({
  validateSearch: (search: Record<string, unknown>): AdminSearch => {
    const rawTab = typeof search.tab === "string" ? search.tab : undefined;
    const tab = VALID_TABS.includes(rawTab as TabKey) ? (rawTab as TabKey) : undefined;
    const rawNovo = typeof search.novo === "string" ? search.novo : undefined;
    const novo = rawNovo === "combo" || rawNovo === "promo" ? rawNovo : undefined;
    return {
      ...(tab ? { tab } : {}),
      ...(novo ? { novo } : {}),
    };
  },
  component: AdminProductSettingsHub,
});

function AdminProductSettingsHub() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const { ops, toggleProductPaused, setProductDayPromo } = useStoreOps();

  const [activeTab, setActiveTab] = useState<TabKey>(search.tab ?? "produtos");
  const [promoModalProduct, setPromoModalProduct] = useState<Product | null>(null);
  const [promoDays, setPromoDays] = useState<number[]>([]);
  const [promoDiscount, setPromoDiscount] = useState<number>(15);

  const { data: storeSettings } = useStoreSettings();
  const { data: couponsState } = useCouponsAdmin();
  const { data: products, isLoading: loadingProducts } = useProducts();
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Partial<Product> | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");

  const { data: categories, isLoading: loadingCategories } = useCategories();
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Partial<Category> | null>(null);

  const { data: neighborhoods, isLoading: loadingNeighborhoods } = useNeighborhoods();
  const [isNeighborhoodModalOpen, setIsNeighborhoodModalOpen] = useState(false);
  const [editingNeighborhood, setEditingNeighborhood] = useState<Partial<Neighborhood> | null>(
    null,
  );

  const { data: crusts, isLoading: loadingCrusts } = useCrusts();
  const { data: addons, isLoading: loadingAddons } = useAddons();
  const [isCrustModalOpen, setIsCrustModalOpen] = useState(false);
  const [editingCrust, setEditingCrust] = useState<Partial<Crust> | null>(null);
  const [isAddonModalOpen, setIsAddonModalOpen] = useState(false);
  const [editingAddon, setEditingAddon] = useState<Partial<Addon> | null>(null);

  const [deleteConfirm, setDeleteConfirm] = useState<DeleteConfirmState | null>(null);

  const {
    saveSettingsMutation,
    saveProductMutation,
    toggleFeaturedMutation,
    deleteProductMutation,
    saveCategoryMutation,
    deleteCategoryMutation,
    saveNeighborhoodMutation,
    deleteNeighborhoodMutation,
    saveCrustMutation,
    deleteCrustMutation,
    saveAddonMutation,
    deleteAddonMutation,
    saveCouponMutation,
    deleteCouponMutation,
  } = useCatalogMutations({
    onProductSaved: useCallback(() => {
      setIsProductModalOpen(false);
      setEditingProduct(null);
    }, []),
    onCategorySaved: useCallback(() => {
      setIsCategoryModalOpen(false);
      setEditingCategory(null);
    }, []),
    onNeighborhoodSaved: useCallback(() => {
      setIsNeighborhoodModalOpen(false);
      setEditingNeighborhood(null);
    }, []),
    onCrustSaved: useCallback(() => {
      setIsCrustModalOpen(false);
      setEditingCrust(null);
    }, []),
    onAddonSaved: useCallback(() => {
      setIsAddonModalOpen(false);
      setEditingAddon(null);
    }, []),
  });

  const bannerState = useBannerAndSettings(storeSettings, saveSettingsMutation.mutate);

  useEffect(() => {
    if (search.tab) {
      setActiveTab(search.tab);
    }
  }, [search.tab]);

  useEffect(() => {
    if (search.novo === "combo" || search.novo === "promo") {
      setActiveTab("produtos");
      setEditingProduct({
        category: "promocoes",
        name: "",
        description: "",
        broto: null,
        grande: null,
        price: null,
        image_url: "",
        featured: true,
      });
      setIsProductModalOpen(true);
      navigate({ search: { tab: "produtos" }, replace: true });
    }
  }, [search.novo, navigate]);

  const handleSelectTab = useCallback(
    (tab: TabKey) => {
      setActiveTab(tab);
      navigate({ search: (prev) => ({ ...prev, tab }), replace: true });
    },
    [navigate],
  );

  const openPromoModal = useCallback(
    (product: Product) => {
      const existing = ops.dayPromos[String(product.id)];
      setPromoModalProduct(product);
      setPromoDays(existing ? existing.days : []);
      setPromoDiscount(existing ? existing.discountPercent : 15);
    },
    [ops.dayPromos],
  );

  const openProductModal = useCallback(
    (product?: Product, defaultCategory: string = "salgadas") => {
      if (product) {
        setEditingProduct(product);
      } else {
        setEditingProduct({
          category: defaultCategory,
          name: "",
          description: "",
          broto: null,
          grande: null,
          price: null,
          image_url: "",
          featured: defaultCategory === "promocoes" || defaultCategory === "combos",
        });
      }
      setIsProductModalOpen(true);
    },
    [],
  );

  const handleProductImageUpload = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const publicUrl = await uploadCatalogImage(file);
      setEditingProduct((prev) => (prev ? { ...prev, image_url: publicUrl } : null));
      toast.success("Foto do produto enviada com sucesso!");
    } catch {
      toast.error("Erro ao enviar imagem. Verifique as permissões.");
    }
  }, []);

  const filteredProducts = useMemo(() => {
    if (!products) return undefined;
    const normalizedQuery = searchQuery.toLowerCase();
    return products
      .filter((p) => p.name.toLowerCase().includes(normalizedQuery))
      .filter((p) => categoryFilter === "all" || p.category === categoryFilter)
      .sort((a, b) => {
        const catA = categories?.find((c) => c.slug === a.category)?.order ?? 99;
        const catB = categories?.find((c) => c.slug === b.category)?.order ?? 99;
        if (catA !== catB) return catA - catB;
        return a.name.localeCompare(b.name);
      });
  }, [products, searchQuery, categoryFilter, categories]);

  const comboAndPromoProducts = useMemo(
    () => products?.filter((p) => p.category === "combos" || p.category === "promocoes") || [],
    [products],
  );

  return (
    <AdminShell active="produtos">
      <div className="p-5 md:p-8 lg:p-10">
        <div className="max-w-6xl mx-auto">
          <AdminPageHeader
            eyebrow="Catálogo & Vendas"
            title="Cardápio & Catálogo"
            description="Gerencie produtos, categorias, bairros de entrega, complementos, banners, fotos e cupons."
          />

          <CatalogTabsNav
            activeTab={activeTab}
            productsCount={products?.length}
            categoriesCount={categories?.length}
            neighborhoodsCount={neighborhoods?.length}
            complementsCount={crusts && addons ? crusts.length + addons.length : undefined}
            bannersCount={bannerState.banners.length}
            couponsCount={couponsState?.coupons.length}
            couponsEnabled={bannerState.settingsForm.site_media?.couponsEnabled !== false}
            promoPopupActive={bannerState.settingsForm.promo_popup_active}
            onSelectTab={handleSelectTab}
          />

          {activeTab === "produtos" && (
            <ProductsTab
              products={filteredProducts}
              categories={categories}
              loadingProducts={loadingProducts}
              searchQuery={searchQuery}
              onSearchQueryChange={setSearchQuery}
              categoryFilter={categoryFilter}
              onCategoryFilterChange={setCategoryFilter}
              pausedProductIds={ops.pausedProductIds}
              dayPromos={ops.dayPromos}
              onOpenProductModal={openProductModal}
              onToggleProductPaused={toggleProductPaused}
              onOpenPromoModal={openPromoModal}
              onToggleFeatured={toggleFeaturedMutation.mutate}
              onRequestDelete={setDeleteConfirm}
              onDeleteProduct={deleteProductMutation.mutate}
            />
          )}

          {activeTab === "categorias" && (
            <CategoriesTab
              categories={categories}
              loadingCategories={loadingCategories}
              isSavingCategory={saveCategoryMutation.isPending}
              onNewCategory={() => {
                setEditingCategory({ name: "", order: (categories?.length || 0) + 1 });
                setIsCategoryModalOpen(true);
              }}
              onEditCategory={(cat) => {
                setEditingCategory(cat);
                setIsCategoryModalOpen(true);
              }}
              onQuickAddPromocoes={() =>
                saveCategoryMutation.mutate({ name: "Promoções", slug: "promocoes", order: 0 })
              }
              onRequestDelete={setDeleteConfirm}
              onDeleteCategory={deleteCategoryMutation.mutate}
            />
          )}

          {activeTab === "bairros" && (
            <NeighborhoodsTab
              neighborhoods={neighborhoods}
              loadingNeighborhoods={loadingNeighborhoods}
              onNewNeighborhood={() => {
                setEditingNeighborhood({ name: "", fee: 5.0, active: true });
                setIsNeighborhoodModalOpen(true);
              }}
              onEditNeighborhood={(item) => {
                setEditingNeighborhood(item);
                setIsNeighborhoodModalOpen(true);
              }}
              onRequestDelete={setDeleteConfirm}
              onDeleteNeighborhood={deleteNeighborhoodMutation.mutate}
            />
          )}

          {activeTab === "complementos" && (
            <ComplementsTab
              crusts={crusts}
              addons={addons}
              loadingCrusts={loadingCrusts}
              loadingAddons={loadingAddons}
              onNewCrust={() => {
                setEditingCrust({ name: "", broto: 0, grande: 0 });
                setIsCrustModalOpen(true);
              }}
              onEditCrust={(crust) => {
                setEditingCrust(crust);
                setIsCrustModalOpen(true);
              }}
              onDeleteCrust={deleteCrustMutation.mutate}
              onNewAddon={() => {
                setEditingAddon({ name: "", price: 0, available: true });
                setIsAddonModalOpen(true);
              }}
              onEditAddon={(addon) => {
                setEditingAddon(addon);
                setIsAddonModalOpen(true);
              }}
              onDeleteAddon={deleteAddonMutation.mutate}
              onRequestDelete={setDeleteConfirm}
            />
          )}

          {activeTab === "banners" && (
            <BannersTab
              banners={bannerState.banners}
              promoBannerActive={bannerState.settingsForm.promo_banner_active}
              comboAndPromoProducts={comboAndPromoProducts}
              onToggleGlobalBanners={bannerState.handleToggleGlobalBanners}
              onCreatePromoProduct={() => {
                setActiveTab("produtos");
                openProductModal(undefined, "promocoes");
              }}
              onNewBanner={bannerState.handleOpenNewBanner}
              onEditBanner={(banner) => {
                bannerState.setEditingBanner({ ...banner });
                bannerState.setIsBannerModalOpen(true);
              }}
              onMoveBanner={bannerState.handleMoveBanner}
              onUpdateBanners={bannerState.updateAndPersistBanners}
              onRequestDelete={setDeleteConfirm}
            />
          )}

          {activeTab === "fotos" && (
            <PhotosTab
              settings={storeSettings}
              products={products}
              isSaving={saveSettingsMutation.isPending || saveProductMutation.isPending}
              onSaveMedia={(site_media) => saveSettingsMutation.mutate({ site_media })}
              onSaveProductPhoto={saveProductMutation.mutate}
            />
          )}

          {activeTab === "cupom" && (
            <CouponPopupTab
              settingsForm={bannerState.settingsForm}
              isSaving={saveSettingsMutation.isPending}
              onChangeSettings={bannerState.setSettingsForm}
              onSaveCouponSettings={bannerState.handleSaveCouponSettings}
              onToggleGlobalCoupons={bannerState.handleToggleGlobalCoupons}
              coupons={couponsState?.coupons ?? []}
              migrationMissing={couponsState?.migrationMissing ?? false}
              isSavingCoupon={saveCouponMutation.isPending || deleteCouponMutation.isPending}
              onSaveCoupon={(payload) => saveCouponMutation.mutate(payload)}
              onDeleteCoupon={(id) => deleteCouponMutation.mutate(id)}
              onRequestDelete={setDeleteConfirm}
            />
          )}

          <ProductModal
            isOpen={isProductModalOpen}
            editingProduct={editingProduct}
            categories={categories}
            isSaving={saveProductMutation.isPending}
            onChangeProduct={setEditingProduct}
            onImageUpload={handleProductImageUpload}
            onSave={saveProductMutation.mutate}
            onClose={() => setIsProductModalOpen(false)}
          />

          <CategoryModal
            isOpen={isCategoryModalOpen}
            editingCategory={editingCategory}
            isSaving={saveCategoryMutation.isPending}
            onChangeCategory={setEditingCategory}
            onSave={saveCategoryMutation.mutate}
            onClose={() => setIsCategoryModalOpen(false)}
          />

          <NeighborhoodModal
            isOpen={isNeighborhoodModalOpen}
            editingNeighborhood={editingNeighborhood}
            isSaving={saveNeighborhoodMutation.isPending}
            onChangeNeighborhood={setEditingNeighborhood}
            onSave={saveNeighborhoodMutation.mutate}
            onClose={() => setIsNeighborhoodModalOpen(false)}
          />

          <CrustModal
            isOpen={isCrustModalOpen}
            editingCrust={editingCrust}
            isSaving={saveCrustMutation.isPending}
            onChangeCrust={setEditingCrust}
            onSave={saveCrustMutation.mutate}
            onClose={() => setIsCrustModalOpen(false)}
          />

          <AddonModal
            isOpen={isAddonModalOpen}
            editingAddon={editingAddon}
            isSaving={saveAddonMutation.isPending}
            onChangeAddon={setEditingAddon}
            onSave={saveAddonMutation.mutate}
            onClose={() => setIsAddonModalOpen(false)}
          />

          <BannerModal
            isOpen={bannerState.isBannerModalOpen}
            editingBanner={bannerState.editingBanner}
            uploadingImage={bannerState.uploadingBannerImage}
            comboAndPromoProducts={comboAndPromoProducts}
            onChangeBanner={bannerState.setEditingBanner}
            onImageUpload={bannerState.handleBannerImageUpload}
            onSave={bannerState.handleSaveBanner}
            onClose={() => {
              bannerState.setIsBannerModalOpen(false);
              bannerState.setEditingBanner(null);
            }}
          />

          <DeleteConfirmModal
            deleteConfirm={deleteConfirm}
            onClose={() => setDeleteConfirm(null)}
          />

          <DayPromoModal
            product={promoModalProduct}
            promoDays={promoDays}
            promoDiscount={promoDiscount}
            onChangeDays={setPromoDays}
            onChangeDiscount={setPromoDiscount}
            onSavePromo={setProductDayPromo}
            onClose={() => setPromoModalProduct(null)}
          />
        </div>
      </div>
    </AdminShell>
  );
}
