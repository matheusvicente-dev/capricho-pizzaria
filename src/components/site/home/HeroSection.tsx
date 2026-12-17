import { Link } from "@tanstack/react-router";
import { Flame, RotateCcw, Bike } from "lucide-react";
import { BRAND } from "@/lib/core/brand";
import { BrandLogo } from "@/components/site/BrandLogo";
import type { LastCustomerOrder } from "@/lib/store/store-ops";

interface HeroSectionProps {
  galleryPhotos: string[];
  lastOrder?: LastCustomerOrder | null;
  onRepeatLastOrder?: () => void;
  isOpen?: boolean;
  deliveryTimeEstimate?: string;
  pickupTimeEstimate?: string;
}

export function HeroSection({
  galleryPhotos,
  lastOrder,
  onRepeatLastOrder,
  isOpen,
  deliveryTimeEstimate,
  pickupTimeEstimate,
}: HeroSectionProps) {
  return (
    <section className="relative flex flex-col items-center justify-center overflow-hidden pt-28 pb-10 md:pt-32 md:pb-12">
      <div className="relative z-10 mx-auto w-full max-w-6xl px-6 text-center">
        <div className="mx-auto max-w-3xl">
          <div className="mb-4 flex flex-wrap items-center justify-center gap-2 animate-fade-in">
            <span className="inline-flex items-center gap-2 rounded-full border border-accent/35 bg-black/30 px-4 py-1.5 text-[11px] font-semibold uppercase tracking-[0.22em] text-[#fff8de] backdrop-blur-sm">
              <Flame size={13} className="text-accent" aria-hidden="true" />
              Forno a Lenha • Massa Artesanal • Caraguatatuba/SP
            </span>

            {isOpen !== undefined && (
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-semibold backdrop-blur-sm sm:hidden ${
                  isOpen
                    ? "border-green-500/35 bg-green-500/15 text-green-300"
                    : "border-red-500/35 bg-red-500/15 text-red-300"
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${isOpen ? "bg-green-400" : "bg-red-400"}`}
                  aria-hidden="true"
                />
                {isOpen
                  ? deliveryTimeEstimate
                    ? `Aberta • ${deliveryTimeEstimate}`
                    : "Aberta agora"
                  : "Fechada no momento"}
              </span>
            )}
          </div>

          <div className="animate-fade-in flex justify-center mb-3">
            <BrandLogo className="w-[300px] sm:w-[380px] md:w-[460px] -ml-4 md:-ml-6" />
          </div>

          <h1
            className="mt-4 animate-float-up font-display text-xl sm:text-2xl md:text-3xl font-extrabold uppercase tracking-[0.14em] text-[#fff8de]"
            style={{
              animationDelay: "150ms",
              textShadow: "2px 2px 10px rgba(0,0,0,0.8)",
            }}
          >
            {BRAND.tagline}
          </h1>

          {isOpen && deliveryTimeEstimate && pickupTimeEstimate && (
            <p
              className="mt-3 animate-float-up text-xs sm:text-sm font-medium text-[#fff8de]/85 tabular-nums"
              style={{ animationDelay: "220ms" }}
            >
              🛵 Delivery: {deliveryTimeEstimate} • 🏪 Retirada: {pickupTimeEstimate}
            </p>
          )}

          {lastOrder && lastOrder.items.length > 0 && (
            <div
              className="mt-5 inline-flex flex-wrap items-center justify-center gap-2.5 rounded-full border border-accent/35 bg-black/35 px-4 py-2 text-xs text-[#fff8de] backdrop-blur-md shadow-md animate-float-up"
              style={{ animationDelay: "340ms" }}
            >
              {lastOrder.orderNumber && (
                <Link
                  to="/pedido/$id"
                  params={{ id: lastOrder.orderId ?? String(lastOrder.orderNumber) }}
                  className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 font-semibold text-[#fff8de] transition-colors hover:bg-white/20"
                >
                  <Bike size={13} className="text-accent" aria-hidden="true" />
                  Acompanhar #{lastOrder.orderNumber}
                </Link>
              )}
              {onRepeatLastOrder && (
                <button
                  type="button"
                  onClick={onRepeatLastOrder}
                  className="inline-flex items-center gap-1.5 rounded-full bg-accent/20 border border-accent/40 px-3 py-1 font-semibold text-accent transition-colors hover:bg-accent hover:text-accent-foreground cursor-pointer"
                >
                  <RotateCcw size={12} aria-hidden="true" />
                  Repetir último pedido
                </button>
              )}
            </div>
          )}
        </div>

        {galleryPhotos.length > 0 && (
          <div
            className="mt-10 grid animate-float-up grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4"
            style={{ animationDelay: "380ms" }}
          >
            {galleryPhotos.map((src, index) => (
              <div
                key={`${src}-${index}`}
                className="group relative aspect-[4/3] overflow-hidden rounded-2xl border border-accent/25 bg-black/30 shadow-[0_12px_32px_rgba(0,0,0,0.34)]"
              >
                <img
                  src={src}
                  alt={`Capricho Pizzaria — foto ${index + 1}`}
                  width={640}
                  height={480}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                />
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
