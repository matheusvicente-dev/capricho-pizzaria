import type { MouseEvent } from "react";
import { Link } from "@tanstack/react-router";
import { AlertCircle, CheckCircle2, ExternalLink, Sparkles, Ticket, X } from "lucide-react";
import type { Neighborhood, StoreSettings } from "@/data/queries";
import { formatBRL } from "@/lib/core/format";
import {
  isCouponsEnabled,
  type CouponValidationResult,
  type StoreAvailability,
} from "@/lib/store/store-hours";

interface OrderSummaryCardProps {
  couponInput: string;
  onCouponInputChange: (val: string) => void;
  couponResult: CouponValidationResult;
  onApplyCoupon: () => void;
  onRemoveCoupon: () => void;
  settings?: StoreSettings | null;
  subtotal: number;
  discountAmount: number;
  deliveryType: "delivery" | "pickup";
  selectedNeighborhood?: Neighborhood;
  deliveryFee: number;
  count: number;
  finalTotal: number;
  availability: StoreAvailability;
  canCheckout: boolean;
  hasValidPhone: boolean;
  street: string;
  number: string;
  neighborhoodId: string;
  paymentMethod: "pix" | "cartao" | "dinheiro" | "";
  onCheckout: (e: MouseEvent) => void;
  lastPlacedOrder: { id: string; orderNumber: number } | null;
  submitting: boolean;
  onReopenWhatsApp: () => void;
  onClearCart: () => void;
}

export function OrderSummaryCard({
  couponInput,
  onCouponInputChange,
  couponResult,
  onApplyCoupon,
  onRemoveCoupon,
  settings,
  subtotal,
  discountAmount,
  deliveryType,
  selectedNeighborhood,
  deliveryFee,
  count,
  finalTotal,
  availability,
  canCheckout,
  hasValidPhone,
  street,
  number,
  neighborhoodId,
  paymentMethod,
  onCheckout,
  lastPlacedOrder,
  submitting,
  onReopenWhatsApp,
  onClearCart,
}: OrderSummaryCardProps) {
  const couponsEnabled = isCouponsEnabled(settings);
  const couponPlaceholder =
    settings?.promo_popup_active && settings?.promo_popup_code
      ? `Ex: ${settings.promo_popup_code}`
      : "Digite o código do cupom";

  return (
    <>
      <div className="capricho-card-elevated mt-8 rounded-2xl border border-accent/20 bg-card p-6 backdrop-blur-md">
        {/* Cupom de Desconto */}
        {couponsEnabled && (
          <div className="mb-5 pb-5 border-b border-white/10">
            <label
              htmlFor="checkout-coupon"
              className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2 flex items-center gap-1.5"
            >
              <Ticket size={14} className="text-accent" aria-hidden="true" /> Cupom de Desconto
            </label>
            {couponResult.valid ? (
              <div className="flex items-center justify-between rounded-xl border border-green-500/40 bg-green-500/10 px-4 py-2.5">
                <div>
                  <span translate="no" className="font-mono text-sm font-bold text-green-400">
                    {couponResult.code}
                  </span>
                  <span className="ml-2 text-xs text-green-300/90">
                    ({couponResult.discountLabel} aplicado)
                  </span>
                </div>
                <button
                  type="button"
                  onClick={onRemoveCoupon}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-red-400 hover:text-red-300 transition-colors cursor-pointer"
                >
                  <X size={14} aria-hidden="true" /> Remover
                </button>
              </div>
            ) : (
              <div className="flex gap-2">
                <input
                  id="checkout-coupon"
                  name="coupon"
                  type="text"
                  autoComplete="off"
                  spellCheck={false}
                  value={couponInput}
                  onChange={(e) => onCouponInputChange(e.target.value.toUpperCase())}
                  placeholder={couponPlaceholder}
                  className="flex-1 bg-black/25 border border-border/70 rounded-xl px-3.5 py-2 text-sm font-mono uppercase focus:border-accent"
                />
                <button
                  type="button"
                  onClick={onApplyCoupon}
                  className="px-4 py-2 rounded-xl bg-secondary hover:bg-accent hover:text-accent-foreground border border-border/60 text-xs font-semibold uppercase tracking-wider transition-[background-color,color,transform] active:scale-95 cursor-pointer"
                >
                  Aplicar
                </button>
              </div>
            )}
          </div>
        )}

        <div className="space-y-2 border-b border-white/10 pb-4 mb-4 tabular-nums">
          <div className="flex justify-between text-sm">
            <span>Subtotal</span>
            <span>{formatBRL(subtotal)}</span>
          </div>
          {couponResult.valid && discountAmount > 0 && (
            <div className="flex justify-between text-sm text-green-400 font-medium">
              <span>Desconto ({couponResult.code})</span>
              <span>- {formatBRL(discountAmount)}</span>
            </div>
          )}
          {deliveryType === "delivery" && selectedNeighborhood && (
            <div className="flex justify-between text-sm text-muted-foreground">
              <span>Taxa de entrega ({selectedNeighborhood.name})</span>
              <span>{formatBRL(deliveryFee)}</span>
            </div>
          )}
        </div>

        <div className="flex items-center justify-between">
          <span className="text-sm text-muted-foreground tabular-nums">
            {count} {count === 1 ? "item" : "itens"}
          </span>
          <div className="text-right">
            <p className="text-xs uppercase tracking-wider text-muted-foreground">Total</p>
            <p className="font-display text-3xl text-accent tabular-nums">
              {formatBRL(finalTotal)}
            </p>
          </div>
        </div>

        {!availability.isOpen && (
          <div
            role="alert"
            className="mt-6 flex items-center gap-2 rounded-xl bg-destructive/10 p-4 text-destructive border border-destructive/30"
          >
            <AlertCircle size={20} className="shrink-0" aria-hidden="true" />
            <p className="text-sm font-semibold">{availability.reason}</p>
          </div>
        )}

        {availability.isOpen && !canCheckout && (
          <div aria-live="polite" className="mt-4 text-xs text-red-300 text-center font-medium">
            {!hasValidPhone
              ? "Informe seu número de WhatsApp com DDD para prosseguir."
              : deliveryType === "delivery" && (!street || !number || !neighborhoodId)
                ? "Preencha os campos obrigatórios (*) do endereço."
                : !paymentMethod
                  ? "Selecione uma forma de pagamento para prosseguir."
                  : "Preencha todos os campos obrigatórios para concluir o pedido."}
          </div>
        )}

        <button
          type="button"
          onClick={onCheckout}
          disabled={!availability.isOpen || !canCheckout || submitting}
          className={`mt-4 flex w-full items-center justify-center gap-2 rounded-full px-6 py-4 text-sm font-bold transition-[background-color,transform,opacity] duration-200 ${
            availability.isOpen && canCheckout
              ? "bg-accent text-accent-foreground shadow-md hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
              : "bg-muted text-muted-foreground cursor-not-allowed opacity-70"
          }`}
        >
          <Sparkles size={18} aria-hidden="true" />{" "}
          {submitting ? "Registrando pedido…" : "Concluir pedido pelo WhatsApp"}
        </button>
        <p className="mt-2 text-center text-[11px] text-muted-foreground">
          Ao concluir, você concorda com a{" "}
          <Link to="/privacidade" className="underline hover:text-white">
            Política de Privacidade
          </Link>{" "}
          e os{" "}
          <Link to="/termos" className="underline hover:text-white">
            Termos de Uso
          </Link>
          .
        </p>
      </div>

      {lastPlacedOrder && (
        <div
          aria-live="polite"
          className="capricho-card-elevated mt-6 rounded-2xl border border-accent/45 bg-accent/10 p-6 text-center animate-fade-in"
        >
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-accent text-accent-foreground mb-3">
            <CheckCircle2 size={24} aria-hidden="true" />
          </div>
          <p className="text-xs uppercase tracking-widest text-accent font-bold">
            Pedido Gerado com Sucesso
          </p>
          <h3 className="text-3xl font-display text-white mt-1 tabular-nums">
            Pedido #{lastPlacedOrder.orderNumber}
          </h3>
          <p className="text-sm text-[#ebdcd0] mt-2 max-w-md mx-auto">
            Seu pedido foi registrado em tempo real na cozinha e enviado ao WhatsApp da Capricho
            Pizzaria!
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <Link
              to="/pedido/$id"
              params={{ id: lastPlacedOrder.id }}
              className="inline-flex items-center gap-2 bg-accent text-accent-foreground px-6 py-2.5 rounded-full text-sm font-semibold hover:opacity-90 active:scale-[0.98] transition-[opacity,transform] shadow-md"
            >
              <ExternalLink size={15} aria-hidden="true" /> Acompanhar Pedido ao Vivo
            </Link>
            <button
              type="button"
              onClick={onReopenWhatsApp}
              className="bg-secondary hover:bg-secondary/80 text-white px-6 py-2.5 rounded-full text-sm font-semibold transition-colors border border-border/60 cursor-pointer"
            >
              Reabrir WhatsApp
            </button>
            <Link
              to="/"
              onClick={onClearCart}
              className="bg-background/60 hover:bg-background text-muted-foreground hover:text-white px-5 py-2.5 rounded-full text-sm font-medium transition-colors border border-border/50"
            >
              Voltar ao Cardápio
            </Link>
          </div>
        </div>
      )}

      <p className="mt-3 text-center text-xs text-muted-foreground">
        Seu pedido recebe um número exclusivo para acompanhamento pelo WhatsApp e pela cozinha.
      </p>
    </>
  );
}
