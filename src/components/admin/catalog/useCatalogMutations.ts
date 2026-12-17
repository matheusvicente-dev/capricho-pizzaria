import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import type {
  Addon,
  Category,
  Coupon,
  Crust,
  Neighborhood,
  Product,
  StoreSettings,
} from "@/data/queries";
import { ensureWritten, supabase } from "@/lib/core/supabase";
import { getErrorMessage, slugifyText } from "./types";

interface UseCatalogMutationsCallbacks {
  onProductSaved: () => void;
  onCategorySaved: () => void;
  onNeighborhoodSaved: () => void;
  onCrustSaved: () => void;
  onAddonSaved: () => void;
}

export async function uploadCatalogImage(file: File, prefix = ""): Promise<string> {
  const fileExt = file.name.split(".").pop();
  const fileName = `${prefix}${Math.random().toString(36).substring(2)}.${fileExt}`;

  const { error: uploadError } = await supabase.storage
    .from("product_images")
    .upload(fileName, file);

  if (uploadError) {
    throw uploadError;
  }

  const { data } = supabase.storage.from("product_images").getPublicUrl(fileName);
  return data.publicUrl;
}

export function useCatalogMutations({
  onProductSaved,
  onCategorySaved,
  onNeighborhoodSaved,
  onCrustSaved,
  onAddonSaved,
}: UseCatalogMutationsCallbacks) {
  const queryClient = useQueryClient();

  const saveSettingsMutation = useMutation({
    mutationFn: async (updated: Partial<StoreSettings>) => {
      await ensureWritten(supabase.from("store_settings").update(updated).eq("id", 1).select("id"));
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["store-settings"] });
      toast.success("Configurações atualizadas com sucesso!");
    },
    onError: (e: unknown) => {
      toast.error("Erro ao salvar: " + getErrorMessage(e));
    },
  });

  const saveProductMutation = useMutation({
    mutationFn: async (product: Partial<Product>) => {
      if (product.id) {
        await ensureWritten(
          supabase.from("products").update(product).eq("id", product.id).select("id"),
        );
      } else {
        const payload = product.slug ? product : { ...product, slug: slugifyText(product.name) };
        const { error } = await supabase.from("products").insert([payload]);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["products"] });
      onProductSaved();
      toast.success("Produto salvo com sucesso!");
    },
    onError: (e: unknown) => {
      toast.error("Erro ao salvar produto: " + getErrorMessage(e));
    },
  });

  const toggleFeaturedMutation = useMutation({
    mutationFn: async ({ id, featured }: { id: string; featured: boolean }) => {
      await ensureWritten(supabase.from("products").update({ featured }).eq("id", id).select("id"));
    },
    onSuccess: (_, { featured }) => {
      queryClient.invalidateQueries({ queryKey: ["products"] });
      toast.success(featured ? "Marcado como Mais Pedido 🔥" : "Removido de Mais Pedidos");
    },
  });

  const deleteProductMutation = useMutation({
    mutationFn: async (id: string) => {
      await ensureWritten(supabase.from("products").delete().eq("id", id).select("id"));
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["products"] });
      toast.success("Produto excluído com sucesso!");
    },
  });

  const saveCategoryMutation = useMutation({
    mutationFn: async (cat: Partial<Category>) => {
      if (cat.id) {
        await ensureWritten(supabase.from("categories").update(cat).eq("id", cat.id).select("id"));
      } else {
        const payload = cat.slug ? cat : { ...cat, slug: slugifyText(cat.name) };
        const { error } = await supabase.from("categories").insert([payload]);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["categories"] });
      onCategorySaved();
      toast.success("Categoria salva com sucesso!");
    },
    onError: (e: unknown) => {
      toast.error("Erro ao salvar categoria: " + getErrorMessage(e));
    },
  });

  const deleteCategoryMutation = useMutation({
    mutationFn: async (id: string) => {
      await ensureWritten(supabase.from("categories").delete().eq("id", id).select("id"));
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["categories"] });
      toast.success("Categoria excluída com sucesso!");
    },
  });

  const saveNeighborhoodMutation = useMutation({
    mutationFn: async (item: Partial<Neighborhood>) => {
      if (item.id) {
        await ensureWritten(
          supabase.from("delivery_neighborhoods").update(item).eq("id", item.id).select("id"),
        );
      } else {
        const { error } = await supabase.from("delivery_neighborhoods").insert([item]);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["neighborhoods"] });
      onNeighborhoodSaved();
      toast.success("Bairro salvo com sucesso!");
    },
    onError: (e: unknown) => {
      toast.error("Erro ao salvar bairro: " + getErrorMessage(e));
    },
  });

  const deleteNeighborhoodMutation = useMutation({
    mutationFn: async (id: string) => {
      await ensureWritten(
        supabase.from("delivery_neighborhoods").delete().eq("id", id).select("id"),
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["neighborhoods"] });
      toast.success("Bairro excluído com sucesso!");
    },
  });

  const saveCrustMutation = useMutation({
    mutationFn: async (item: Partial<Crust>) => {
      if (item.id) {
        await ensureWritten(supabase.from("crusts").update(item).eq("id", item.id).select("id"));
      } else {
        const { error } = await supabase.from("crusts").insert([item]);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["crusts"] });
      onCrustSaved();
      toast.success("Borda salva com sucesso!");
    },
  });

  const deleteCrustMutation = useMutation({
    mutationFn: async (id: string) => {
      await ensureWritten(supabase.from("crusts").delete().eq("id", id).select("id"));
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["crusts"] });
      toast.success("Borda excluída com sucesso!");
    },
  });

  const saveAddonMutation = useMutation({
    mutationFn: async (item: Partial<Addon>) => {
      if (item.id) {
        await ensureWritten(supabase.from("addons").update(item).eq("id", item.id).select("id"));
      } else {
        const { error } = await supabase.from("addons").insert([item]);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["addons"] });
      onAddonSaved();
      toast.success("Adicional salvo com sucesso!");
    },
  });

  const deleteAddonMutation = useMutation({
    mutationFn: async (id: string) => {
      await ensureWritten(supabase.from("addons").delete().eq("id", id).select("id"));
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["addons"] });
      toast.success("Adicional excluído com sucesso!");
    },
  });

  const saveCouponMutation = useMutation({
    mutationFn: async (
      item: Partial<Omit<Coupon, "created_at">> & {
        code: string;
        discount_type: "percent" | "fixed";
        discount_value: number;
      },
    ) => {
      const basePayload = {
        code: item.code.trim().toUpperCase(),
        description: (item.description ?? "").trim(),
        discount_type: item.discount_type,
        discount_value: Number(item.discount_value),
        min_order_value: Number(item.min_order_value || 0),
        max_uses: item.max_uses ? Number(item.max_uses) : null,
        expires_at: item.expires_at ? item.expires_at : null,
        active: item.active ?? true,
        ...(typeof item.uses_count === "number"
          ? { uses_count: Math.max(0, item.uses_count) }
          : {}),
      };
      const payload = {
        ...basePayload,
        max_uses_per_customer: item.max_uses_per_customer
          ? Number(item.max_uses_per_customer)
          : null,
      };

      if (item.id) {
        await ensureWritten(
          supabase.from("coupons").update(payload).eq("id", item.id).select("id"),
        );
      } else {
        const { error } = await supabase.from("coupons").insert([payload]);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["coupons"] });
      queryClient.invalidateQueries({ queryKey: ["coupon"] });
      queryClient.invalidateQueries({ queryKey: ["coupons-admin"] });
      toast.success("Cupom salvo com sucesso!");
    },
    onError: (e: unknown) => {
      toast.error("Erro ao salvar cupom: " + getErrorMessage(e));
    },
  });

  const deleteCouponMutation = useMutation({
    mutationFn: async (id: string) => {
      await ensureWritten(supabase.from("coupons").delete().eq("id", id).select("id"));
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["coupons"] });
      queryClient.invalidateQueries({ queryKey: ["coupon"] });
      queryClient.invalidateQueries({ queryKey: ["coupons-admin"] });
      toast.success("Cupom excluído com sucesso!");
    },
    onError: (e: unknown) => {
      toast.error("Erro ao excluir cupom: " + getErrorMessage(e));
    },
  });

  return {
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
  };
}
