import { Outlet, createFileRoute } from "@tanstack/react-router";
import { Navbar } from "@/components/site/Navbar";
import { Footer } from "@/components/site/Footer";
import { WhatsAppFloat } from "@/components/site/WhatsAppFloat";
import { PromoPopup } from "@/components/site/PromoPopup";
import { InstallPwaBanner } from "@/components/site/InstallPwaBanner";
import { MobileCartBar } from "@/components/site/MobileCartBar";
import { useEffect, useState } from "react";
import { useStoreSettings } from "@/data/queries";
import {
  getActiveStoreTheme,
  resolveStoreTheme,
  applyStoreThemeToDocument,
  STORE_THEME_EVENT,
  type StoreThemeConfig,
} from "@/lib/store/store-theme";

export const Route = createFileRoute("/_public")({
  component: PublicLayout,
});

function PublicLayout() {
  const { data: settings } = useStoreSettings();
  const [theme, setTheme] = useState<StoreThemeConfig>(() => resolveStoreTheme(settings));

  useEffect(() => {
    const current = resolveStoreTheme(settings);
    setTheme(current);
    applyStoreThemeToDocument(current);
  }, [settings]);

  useEffect(() => {
    const handler = (e: Event) => {
      const customEvt = e as CustomEvent<StoreThemeConfig>;
      const active = customEvt.detail || getActiveStoreTheme();
      setTheme(active);
      applyStoreThemeToDocument(active);
    };

    window.addEventListener(STORE_THEME_EVENT, handler);
    window.addEventListener("storage", handler);
    return () => {
      window.removeEventListener(STORE_THEME_EVENT, handler);
      window.removeEventListener("storage", handler);
    };
  }, []);

  return (
    <div className={`flex min-h-screen flex-col ${theme.holidayFlair !== "none" ? "pt-7" : ""}`}>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-accent focus:px-4 focus:py-2 focus:text-sm focus:font-bold focus:text-accent-foreground focus:shadow-lg"
      >
        Pular para o conteúdo
      </a>
      <Navbar holidayFlair={theme.holidayFlair} />
      <main id="main-content" className="flex-1">
        <Outlet />
      </main>
      <div className="pb-20 md:pb-0">
        <Footer />
      </div>
      <MobileCartBar />
      <WhatsAppFloat />
      <PromoPopup />
      <InstallPwaBanner />
    </div>
  );
}
