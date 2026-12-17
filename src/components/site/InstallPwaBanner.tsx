import { useCallback, useEffect, useState } from "react";
import { Download, X, Share } from "lucide-react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const DISMISS_KEY = "capricho_pwa_dismissed_v1";

export function InstallPwaBanner() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [showIosGuide, setShowIosGuide] = useState(false);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (sessionStorage.getItem(DISMISS_KEY)) return;

    // Se já estiver rodando instalado como app standalone, não exibe
    const isStandalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;

    if (isStandalone) return;

    // Detecta iPhone / iPad no Safari
    const ua = window.navigator.userAgent.toLowerCase();
    const isIos = /iphone|ipad|ipod/.test(ua);
    if (isIos) {
      const t = setTimeout(() => {
        setShowIosGuide(true);
        setVisible(true);
      }, 8000);
      return () => clearTimeout(t);
    }

    // Detecta Android / Chrome Desktop com suporte a beforeinstallprompt
    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      setVisible(true);
    };

    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  const handleDismiss = useCallback(() => {
    setVisible(false);
    sessionStorage.setItem(DISMISS_KEY, "1");
  }, []);

  const handleInstallClick = useCallback(async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === "accepted") {
      setDeferredPrompt(null);
      setVisible(false);
    }
  }, [deferredPrompt]);

  if (!visible) return null;

  return (
    <div className="fixed bottom-24 left-4 right-4 z-40 mx-auto max-w-md animate-float-up md:bottom-6 md:left-6 md:right-auto">
      <div className="glass flex items-center justify-between gap-3 rounded-2xl border border-accent/40 p-4 shadow-2xl">
        <div className="flex items-center gap-3">
          <img
            src="/icon-192.png"
            alt="Capricho Pizzaria"
            className="h-11 w-11 shrink-0 rounded-xl border border-accent/30 object-cover"
          />
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-accent">
              App Capricho Pizzaria
            </p>
            {showIosGuide ? (
              <p className="mt-0.5 text-xs text-muted-foreground">
                No iPhone: toque em <Share size={12} className="inline text-accent" />{" "}
                <strong>Compartilhar</strong> e <strong>Adicionar à Tela de Início</strong>.
              </p>
            ) : (
              <p className="mt-0.5 text-xs text-muted-foreground">
                Instale nosso app no celular para pedir mais rápido!
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {!showIosGuide && deferredPrompt && (
            <button
              type="button"
              onClick={handleInstallClick}
              className="inline-flex items-center gap-1.5 rounded-full bg-accent px-3.5 py-2 text-xs font-bold text-accent-foreground hover:opacity-90 transition-opacity"
            >
              <Download size={13} /> Instalar
            </button>
          )}
          <button
            type="button"
            onClick={handleDismiss}
            aria-label="Fechar aviso do aplicativo"
            className="rounded-full p-1.5 text-muted-foreground hover:text-foreground transition-colors"
          >
            <X size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}
