import { useCallback, useEffect, useState } from "react";
import { X, Ticket, Check } from "lucide-react";
import { useCouponByCode, useStoreSettings } from "@/data/queries";
import { isCouponsEnabled, saveAppliedCouponCode } from "@/lib/store/store-hours";
import { toast } from "sonner";

export function PromoPopup() {
  const [open, setOpen] = useState(false);
  const { data: settings } = useStoreSettings();
  const couponCode = (settings?.promo_popup_code || "CAPRICHO10").trim().toUpperCase();
  // Só consulta quando o popup vai mesmo aparecer (cada consulta pode gastar a cota do IP)
  const wantsPopup = Boolean(settings?.promo_popup_active) && isCouponsEnabled(settings);
  const {
    data: matchedCoupon,
    isLoading: couponLoading,
    isError: couponError,
  } = useCouponByCode(couponCode, open && wantsPopup);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (sessionStorage.getItem("capricho-promo-seen")) return;
    const t = setTimeout(() => setOpen(true), 5000);
    return () => clearTimeout(t);
  }, []);

  const close = useCallback(() => {
    setOpen(false);
    sessionStorage.setItem("capricho-promo-seen", "1");
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, close]);

  const handleApplyCoupon = useCallback(() => {
    saveAppliedCouponCode(couponCode);
    toast.success(`Cupom ${couponCode} ativado!`, {
      description: "O desconto será calculado automaticamente no seu carrinho.",
    });
    close();
  }, [couponCode, close]);

  const couponUnavailable = matchedCoupon
    ? !matchedCoupon.active ||
      (matchedCoupon.max_uses !== null && matchedCoupon.uses_count >= matchedCoupon.max_uses) ||
      (matchedCoupon.expires_at !== null &&
        new Date(matchedCoupon.expires_at).getTime() < Date.now())
    : false;

  if (!wantsPopup || couponUnavailable || couponLoading || couponError || !open) {
    return null;
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="promo-popup-title"
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm overscroll-contain animate-fade-in"
      onClick={close}
    >
      <div
        className="glass capricho-card-elevated relative w-full max-w-md overflow-hidden rounded-3xl p-8 text-center animate-float-up border border-accent/35"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={close}
          className="absolute right-4 top-4 rounded-full p-2 text-muted-foreground transition-colors hover:bg-white/10 hover:text-foreground cursor-pointer"
          aria-label="Fechar promoção"
        >
          <X size={18} aria-hidden="true" />
        </button>
        <p
          id="promo-popup-title"
          className="text-xs font-semibold uppercase tracking-[0.3em] text-accent"
        >
          {settings?.promo_popup_title || "Primeira Compra"}
        </p>
        <h3 className="mt-3 font-display text-4xl">
          <span className="text-gradient-brand">{settings?.promo_popup_discount || "10% OFF"}</span>
        </h3>
        <p className="mt-3 text-sm text-muted-foreground">
          Use o cupom{" "}
          <span
            translate="no"
            className="font-mono font-bold text-accent px-1.5 py-0.5 rounded bg-accent/10 border border-accent/25"
          >
            {couponCode}
          </span>{" "}
          {settings?.promo_popup_description ||
            "no seu pedido pelo site e ganhe desconto exclusivo."}
        </p>
        <button
          type="button"
          onClick={handleApplyCoupon}
          className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-full bg-accent px-6 py-3.5 text-sm font-semibold text-accent-foreground shadow-md transition-transform duration-200 hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
        >
          <Ticket size={16} aria-hidden="true" /> Aplicar Cupom no Meu Pedido
        </button>
        <button
          type="button"
          onClick={close}
          className="mt-3 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs text-muted-foreground transition-colors hover:text-foreground cursor-pointer"
        >
          <Check size={12} aria-hidden="true" /> Continuar navegando no cardápio
        </button>
      </div>
    </div>
  );
}
