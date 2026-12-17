import { useLocation } from "@tanstack/react-router";
import { MessageCircle } from "lucide-react";
import { useCart } from "@/lib/commerce/cart";
import { useStoreSettings } from "@/data/queries";
import { getWhatsAppUrl } from "@/lib/core/brand";

export function WhatsAppFloat() {
  const { data: settings } = useStoreSettings();
  const { count } = useCart();
  const { pathname } = useLocation();

  const hasMobileCartBar =
    count > 0 && pathname !== "/carrinho" && !pathname.startsWith("/pedido/");

  return (
    <a
      href={getWhatsAppUrl(settings?.whatsapp_number)}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Pedir pelo WhatsApp"
      className={`fixed right-6 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-[#25D366] text-white shadow-[0_0_8px_rgba(0,0,0,0.28),0_10px_24px_rgba(0,0,0,0.34)] animate-pulse-ring transition-[transform,bottom] duration-200 hover:scale-110 active:scale-95 ${
        hasMobileCartBar ? "bottom-24 md:bottom-6" : "bottom-6"
      }`}
    >
      <MessageCircle size={26} fill="currentColor" aria-hidden="true" />
    </a>
  );
}
