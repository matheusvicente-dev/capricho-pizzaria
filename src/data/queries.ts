import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import type { StoredSiteMedia } from "@/lib/store/site-media";
import { buildStoreAvailabilityUpdate } from "@/lib/store/store-hours";
import { ensureWritten, supabase } from "@/lib/core/supabase";

export type Product = {
  id: string;
  category: "salgadas" | "doces" | "bebidas" | "combos" | "promocoes" | string;
  slug: string;
  name: string;
  description: string;
  broto: number | null;
  grande: number | null;
  price: number | null;
  image_url?: string | null;
  featured?: boolean;
};

export type Crust = {
  id: string;
  name: string;
  broto: number;
  grande: number;
};

export type Addon = {
  id: string;
  name: string;
  price: number;
  available: boolean;
};

export function useProducts() {
  return useQuery({
    queryKey: ["products"],
    queryFn: async () => {
      const { data, error } = await supabase.from("products").select("*").order("name");
      if (error) throw error;
      return data as Product[];
    },
  });
}

export function useCrusts() {
  return useQuery({
    queryKey: ["crusts"],
    queryFn: async () => {
      const { data, error } = await supabase.from("crusts").select("*").order("name");
      if (error) throw error;
      return data as Crust[];
    },
  });
}

export function useAddons() {
  return useQuery({
    queryKey: ["addons"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("addons")
        .select("*")
        .eq("available", true)
        .order("name");
      if (error) throw error;
      return data as Addon[];
    },
  });
}

export type Neighborhood = {
  id: string;
  name: string;
  fee: number;
  active: boolean;
};

export function useNeighborhoods() {
  return useQuery({
    queryKey: ["neighborhoods"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("delivery_neighborhoods")
        .select("*")
        .order("name");
      if (error) throw error;
      return data as Neighborhood[];
    },
  });
}

export type StoreSettings = {
  id: number;
  is_open: boolean;
  whatsapp_number: string;
  delivery_fee: number;
  opening_hours: string;
  promo_banner_active: boolean;
  promo_banner_image_url: string | null;
  promo_banner_link: string | null;
  promo_popup_active: boolean;
  promo_popup_title: string | null;
  promo_popup_discount: string | null;
  promo_popup_code: string | null;
  promo_popup_description: string | null;
  combo_active: boolean;
  combo_title: string | null;
  combo_description: string | null;
  combo_price: number | null;
  combo_image_url: string | null;
  auto_hours_enabled?: boolean;
  open_time?: string | null;
  close_time?: string | null;
  closed_days?: number[] | null;
  site_media?: StoredSiteMedia;
};

export type PromoBanner = {
  id: string;
  title: string;
  image_url: string;
  link: string;
  active: boolean;
  days?: number[];
  start_date?: string | null;
  end_date?: string | null;
};

type RawBanner = {
  id?: string;
  title?: string;
  image_url?: string;
  link?: string;
  active?: boolean;
  days?: unknown;
  start_date?: string | null;
  end_date?: string | null;
};

function normalizeBannerDays(raw: unknown): number[] {
  if (!Array.isArray(raw)) return [];
  return [
    ...new Set(
      raw.filter(
        (d): d is number => typeof d === "number" && Number.isInteger(d) && d >= 0 && d <= 6,
      ),
    ),
  ].sort((a, b) => a - b);
}

function formatLocalYmd(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function isBannerVisibleNow(banner: PromoBanner, now: Date = new Date()): boolean {
  if (!banner.active || !banner.image_url?.trim()) return false;
  if (Array.isArray(banner.days) && banner.days.length > 0 && !banner.days.includes(now.getDay())) {
    return false;
  }
  const today = formatLocalYmd(now);
  if (banner.start_date && today < banner.start_date) return false;
  if (banner.end_date && today > banner.end_date) return false;
  return true;
}

export function parseBanners(settings?: StoreSettings | null): PromoBanner[] {
  if (!settings) return [];
  if (settings.promo_banner_image_url && settings.promo_banner_image_url.trim().startsWith("[")) {
    try {
      const parsed = JSON.parse(settings.promo_banner_image_url);
      if (Array.isArray(parsed)) {
        return parsed.map((b: RawBanner, idx: number) => ({
          id: b.id || `banner_${idx}`,
          title: b.title || `Banner ${idx + 1}`,
          image_url: b.image_url || "",
          link: b.link || "#cardapio-completo",
          active: typeof b.active === "boolean" ? b.active : true,
          days: normalizeBannerDays(b.days),
          start_date:
            typeof b.start_date === "string" && b.start_date.trim() ? b.start_date.trim() : null,
          end_date: typeof b.end_date === "string" && b.end_date.trim() ? b.end_date.trim() : null,
        }));
      }
    } catch (e) {
      console.error("Error parsing promo_banners JSON:", e);
    }
  }

  // Fallback for single legacy banner
  if (settings.promo_banner_image_url) {
    return [
      {
        id: "banner_default",
        title: "Banner Principal",
        image_url: settings.promo_banner_image_url,
        link: settings.promo_banner_link || "#cardapio-completo",
        active: settings.promo_banner_active ?? true,
        days: [],
        start_date: null,
        end_date: null,
      },
    ];
  }

  return [];
}

export function useStoreSettings() {
  return useQuery({
    queryKey: ["store-settings"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("store_settings")
        .select("*")
        .eq("id", 1)
        .single();
      if (error) throw error;
      return data as StoreSettings;
    },
  });
}

export function useToggleStoreAvailability() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ action }: { action: "open" | "closed" | "auto" }) => {
      // Lê a linha atual do banco: o cache pode estar vazio ou velho e apagaria o site_media.
      const { data: settings, error: readError } = await supabase
        .from("store_settings")
        .select("*")
        .eq("id", 1)
        .single();
      if (readError) throw readError;
      const payload = buildStoreAvailabilityUpdate(settings as StoreSettings, action);
      await ensureWritten(supabase.from("store_settings").update(payload).eq("id", 1).select("id"));
      return action;
    },
    onSuccess: (action) => {
      queryClient.invalidateQueries({ queryKey: ["store-settings"] });
      if (action === "open") {
        toast.success("Loja aberta manualmente (independente do horário)!");
      } else if (action === "closed") {
        toast.info("Loja fechada manualmente (independente do horário).");
      } else {
        toast.success("Loja voltou a seguir o horário automático.");
      }
    },
    onError: (err: unknown) => {
      const msg = err instanceof Error ? err.message : "Erro desconhecido";
      toast.error("Erro ao alterar status da loja: " + msg);
    },
  });
}

export type Category = {
  id: string;
  slug: string;
  name: string;
  order: number;
};

export function useCategories() {
  return useQuery({
    queryKey: ["categories"],
    queryFn: async () => {
      const { data, error } = await supabase.from("categories").select("*").order("order");
      if (error) throw error;
      return data as Category[];
    },
  });
}

export function useProductBySlug(slug: string) {
  return useQuery({
    queryKey: ["product", slug],
    queryFn: async () => {
      const { data, error } = await supabase.from("products").select("*").eq("slug", slug).single();
      if (error) throw error;
      return data as Product;
    },
    enabled: !!slug,
  });
}

export type Coupon = {
  id: string;
  code: string;
  description: string;
  discount_type: "percent" | "fixed";
  discount_value: number;
  min_order_value: number;
  max_uses: number | null;
  max_uses_per_customer?: number | null;
  uses_count: number;
  expires_at: string | null;
  active: boolean;
  created_at: string;
};

// O que a RPC pública find_coupon devolve (sem id, descrição interna nem data de criação)
export type PublicCoupon = Omit<Coupon, "id" | "description" | "created_at">;

export function isMissingCouponsTableError(
  error: { code?: string; message?: string } | null,
): boolean {
  if (!error) return false;
  const code = (error.code || "").toUpperCase();
  const msg = (error.message || "").toLowerCase();
  return (
    code === "42P01" ||
    code === "PGRST205" ||
    msg.includes("does not exist") ||
    msg.includes("schema cache")
  );
}

// Visitante não lista cupons: consulta só o código digitado (RPC find_coupon).
export async function fetchCouponByCode(code: string): Promise<PublicCoupon | null> {
  const clean = code.trim().toUpperCase();
  if (clean.length < 2) return null;
  const { data, error } = await supabase.rpc("find_coupon", { p_code: clean });
  if (error) throw error;
  return Array.isArray(data) && data[0] ? (data[0] as PublicCoupon) : null;
}

export const couponQueryOptions = (code: string) => {
  const clean = code.trim().toUpperCase();
  return {
    queryKey: ["coupon", clean],
    queryFn: () => fetchCouponByCode(clean),
    // Cada consulta pode gastar a cota de tentativas do IP: nada de refetch/retry automático
    staleTime: 5 * 60_000,
    refetchOnWindowFocus: false,
    retry: false,
  };
};

export function useCouponByCode(code: string, enabled = true) {
  const clean = code.trim().toUpperCase();
  return useQuery({
    ...couponQueryOptions(clean),
    enabled: enabled && clean.length >= 2 && clean.length <= 40,
  });
}

export function useCouponsAdmin() {
  return useQuery({
    queryKey: ["coupons-admin"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("coupons")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) {
        if (isMissingCouponsTableError(error)) {
          return { coupons: [] as Coupon[], migrationMissing: true };
        }
        throw error;
      }
      return { coupons: (data || []) as Coupon[], migrationMissing: false };
    },
  });
}
