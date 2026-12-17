import type React from "react";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { type PromoBanner, type StoreSettings, parseBanners } from "@/data/queries";
import { getErrorMessage } from "./types";
import { uploadCatalogImage } from "./useCatalogMutations";

export function useBannerAndSettings(
  storeSettings: StoreSettings | null | undefined,
  saveSettings: (updated: Partial<StoreSettings>) => void,
) {
  const [settingsForm, setSettingsForm] = useState<Partial<StoreSettings>>({});
  const [banners, setBanners] = useState<PromoBanner[]>([]);
  const [isBannerModalOpen, setIsBannerModalOpen] = useState(false);
  const [editingBanner, setEditingBanner] = useState<Partial<PromoBanner> | null>(null);
  const [uploadingBannerImage, setUploadingBannerImage] = useState(false);

  // Recarregar os dados não apaga o que a pessoa está digitando no popup/cupons (só os banners,
  // que já são gravados a cada ação, acompanham o banco)
  const editingFormRef = useRef(false);
  const editSettingsForm: typeof setSettingsForm = useCallback((value) => {
    editingFormRef.current = true;
    setSettingsForm(value);
  }, []);

  useEffect(() => {
    if (storeSettings) {
      if (!editingFormRef.current) setSettingsForm(storeSettings);
      setBanners(parseBanners(storeSettings));
    }
  }, [storeSettings]);

  const updateAndPersistBanners = useCallback(
    (newBanners: PromoBanner[]) => {
      setBanners(newBanners);
      const firstActive = newBanners.find((b) => b.active);
      const bannerColumns: Partial<StoreSettings> = {
        promo_banner_image_url: JSON.stringify(newBanners),
        promo_banner_link: firstActive?.link || "#cardapio-completo",
      };
      setSettingsForm({ ...settingsForm, ...bannerColumns });
      saveSettings(bannerColumns);
    },
    [settingsForm, saveSettings],
  );

  const handleBannerImageUpload = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingBannerImage(true);
    try {
      const publicUrl = await uploadCatalogImage(file, "banner_");
      setEditingBanner((prev) => (prev ? { ...prev, image_url: publicUrl } : null));
      toast.success("Imagem enviada com sucesso!");
    } catch (err: unknown) {
      toast.error("Erro no upload: " + getErrorMessage(err));
    } finally {
      setUploadingBannerImage(false);
    }
  }, []);

  const handleSaveBanner = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      if (!editingBanner?.image_url) {
        toast.warning("Envie uma imagem ou insira a URL do banner.");
        return;
      }

      const title = editingBanner.title?.trim() || `Banner ${banners.length + 1}`;
      const link = editingBanner.link || "#cardapio-completo";
      const active = editingBanner.active ?? true;
      const start_date = editingBanner.start_date?.trim() || null;
      const end_date = editingBanner.end_date?.trim() || null;

      if (start_date && end_date && start_date > end_date) {
        toast.warning("A data de início não pode ser maior que a data de término.");
        return;
      }

      const days = Array.isArray(editingBanner.days)
        ? [
            ...new Set(editingBanner.days.filter((d) => Number.isInteger(d) && d >= 0 && d <= 6)),
          ].sort((a, b) => a - b)
        : [];

      const updatedBanners = editingBanner.id
        ? banners.map((b) =>
            b.id === editingBanner.id
              ? {
                  id: b.id,
                  title,
                  image_url: editingBanner.image_url!,
                  link,
                  active,
                  days,
                  start_date,
                  end_date,
                }
              : b,
          )
        : [
            ...banners,
            {
              id: `banner_${Date.now()}`,
              title,
              image_url: editingBanner.image_url,
              link,
              active,
              days,
              start_date,
              end_date,
            },
          ];

      updateAndPersistBanners(updatedBanners);
      setIsBannerModalOpen(false);
      setEditingBanner(null);
    },
    [editingBanner, banners, updateAndPersistBanners],
  );

  const handleMoveBanner = useCallback(
    (index: number, direction: "up" | "down") => {
      const targetIndex = direction === "up" ? index - 1 : index + 1;
      if (targetIndex < 0 || targetIndex >= banners.length) return;
      const next = [...banners];
      [next[index], next[targetIndex]] = [next[targetIndex], next[index]];
      updateAndPersistBanners(next);
    },
    [banners, updateAndPersistBanners],
  );

  const handleOpenNewBanner = useCallback(() => {
    setEditingBanner({
      id: "",
      title: "",
      image_url: "",
      link: "#cardapio-completo",
      active: true,
      days: [],
      start_date: null,
      end_date: null,
    });
    setIsBannerModalOpen(true);
  }, []);

  const handleToggleGlobalBanners = useCallback(() => {
    const nextActive = !settingsForm.promo_banner_active;
    setSettingsForm((prev) => ({ ...prev, promo_banner_active: nextActive }));
    saveSettings({
      promo_banner_active: nextActive,
      promo_banner_image_url: JSON.stringify(banners),
    });
  }, [settingsForm, banners, saveSettings]);

  const handleSaveCouponSettings = useCallback(() => {
    editingFormRef.current = false;
    saveSettings({
      promo_popup_active: settingsForm.promo_popup_active,
      promo_popup_title: settingsForm.promo_popup_title,
      promo_popup_discount: settingsForm.promo_popup_discount,
      promo_popup_code: settingsForm.promo_popup_code,
      promo_popup_description: settingsForm.promo_popup_description,
    });
  }, [settingsForm, saveSettings]);

  const handleToggleGlobalCoupons = useCallback(() => {
    const currentlyEnabled = settingsForm.site_media?.couponsEnabled !== false;
    const nextEnabled = !currentlyEnabled;
    setSettingsForm((prev) => ({
      ...prev,
      site_media: { ...(prev.site_media ?? {}), couponsEnabled: nextEnabled },
      ...(nextEnabled ? {} : { promo_popup_active: false }),
    }));
    // o banco junta as chaves do site_media (gatilho merge_site_media): manda só a que mudou
    saveSettings({
      site_media: { couponsEnabled: nextEnabled },
      ...(nextEnabled ? {} : { promo_popup_active: false }),
    });
  }, [settingsForm.site_media, saveSettings]);

  return {
    settingsForm,
    setSettingsForm: editSettingsForm,
    banners,
    isBannerModalOpen,
    setIsBannerModalOpen,
    editingBanner,
    setEditingBanner,
    uploadingBannerImage,
    updateAndPersistBanners,
    handleBannerImageUpload,
    handleSaveBanner,
    handleMoveBanner,
    handleOpenNewBanner,
    handleToggleGlobalBanners,
    handleSaveCouponSettings,
    handleToggleGlobalCoupons,
  };
}
