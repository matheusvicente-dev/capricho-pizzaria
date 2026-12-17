import heroPizzaImg from "@/assets/hero-pizza.jpg";
import margheritaImg from "@/assets/pizza-margherita.jpg";
import calabresaImg from "@/assets/pizza-calabresa.jpg";
import quatroQueijosImg from "@/assets/pizza-quatro.jpg";
import ambienteImg from "@/assets/pizzeria-ambiente.jpg";
import type { PixConfig } from "@/lib/commerce/pix";
import type { StoreThemeConfig } from "@/lib/store/store-theme";

export interface SiteMedia {
  galleryActive: boolean;
  gallery: string[];
  house: [string, string];
}

/** Formato salvo em store_settings.site_media; string vazia em `house` = foto padrão. */
export type StoredSiteMedia = Partial<SiteMedia> & {
  pix?: PixConfig;
  theme?: StoreThemeConfig;
  couponsEnabled?: boolean;
  manualOverride?: "open" | "closed" | null;
  manualOverrideDate?: string;
};

export const DEFAULT_SITE_MEDIA: SiteMedia = {
  galleryActive: false,
  gallery: [heroPizzaImg, margheritaImg, calabresaImg, ambienteImg],
  house: [ambienteImg, quatroQueijosImg],
};

export function resolveSiteMedia(stored?: StoredSiteMedia | null): SiteMedia {
  const gallery = Array.isArray(stored?.gallery)
    ? stored.gallery.filter((src) => typeof src === "string" && src)
    : DEFAULT_SITE_MEDIA.gallery;
  return {
    galleryActive: stored?.galleryActive === true,
    gallery,
    house: [
      stored?.house?.[0] || DEFAULT_SITE_MEDIA.house[0],
      stored?.house?.[1] || DEFAULT_SITE_MEDIA.house[1],
    ],
  };
}
