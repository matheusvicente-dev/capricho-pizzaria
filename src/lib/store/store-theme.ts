// ============================================================================
// Sistema de Temas, Customização Visual e Perfis Sazonais da Loja Capricho
// Permite ao proprietário personalizar fontes, cores, background, formas e
// ativar perfis de eventos do calendário (Natal, Halloween, Páscoa, Ano Novo)
// ============================================================================

export type BackgroundStyle =
  "conic-rays" | "radial-glow" | "linear-fade" | "solid" | "stars" | "gingham" | "gingham-diagonal";
export type HolidayFlair = "none" | "natal" | "halloween" | "pascoa" | "ano_novo";

export interface StoreThemeConfig {
  id: string;
  name: string;
  isBuiltIn?: boolean;
  isCustom?: boolean;
  // Fontes
  fontDisplay: "Merriweather" | "Montserrat" | "Inter" | "Playfair Display" | "Cinzel" | "Oswald";
  fontScript: "Lobster" | "Caveat" | "Pacifico" | "Dancing Script" | "Satisfy";
  fontBody: "Inter" | "Montserrat" | "Roboto" | "Open Sans" | "System UI";
  // Cores
  bgBase: string; // Cor de fundo primária
  bgSecondary: string; // Cor de contraste do fundo / raios
  bgStyle: BackgroundStyle;
  cardBg: string; // Fundo dos cards de produto
  cardText: string;
  accentColor: string; // Cor de botões e destaques (amarelo/dourado por padrão)
  accentTextColor: string; // Texto dentro do botão de destaque
  borderColor: string;
  // Formas
  borderRadius: "0px" | "6px" | "12px" | "18px" | "24px" | "9999px";
  // Efeito temático comemorativo
  holidayFlair: HolidayFlair;
}

// ----------------------------------------------------------------------------
// 1. TEMA PADRÃO OFICIAL CAPRICHO (Mantenha sempre como base de restauração)
// ----------------------------------------------------------------------------
export const DEFAULT_STORE_THEME: StoreThemeConfig = {
  id: "padrao",
  name: "Padrão Oficial Capricho",
  isBuiltIn: true,
  fontDisplay: "Merriweather",
  fontScript: "Lobster",
  fontBody: "Inter",
  bgBase: "#8c191c", // Vinho Bordô artesanal
  bgSecondary: "#a11d21", // Vinho mais claro para os raios cônicos
  bgStyle: "conic-rays",
  cardBg: "rgba(45, 10, 14, 0.88)",
  cardText: "#ffffff",
  accentColor: "#ffcc00", // Dourado mostarda tradicional
  accentTextColor: "#261500",
  borderColor: "rgba(161, 29, 33, 0.45)",
  borderRadius: "12px",
  holidayFlair: "none",
};

// ----------------------------------------------------------------------------
// 2. PERFIS SAZONAIS E TEMÁTICOS DO CALENDÁRIO
// ----------------------------------------------------------------------------
export const SEASONAL_STORE_THEMES: StoreThemeConfig[] = [
  DEFAULT_STORE_THEME,
  {
    id: "natal",
    name: "🎄 Especial de Natal",
    isBuiltIn: true,
    fontDisplay: "Merriweather",
    fontScript: "Lobster",
    fontBody: "Inter",
    bgBase: "#7f1d1d", // Vermelho nobre natalino
    bgSecondary: "#14532d", // Verde pinheiro natalino
    bgStyle: "conic-rays",
    cardBg: "rgba(20, 45, 25, 0.90)",
    cardText: "#ffffff",
    accentColor: "#fbbf24", // Dourado estrela de natal
    accentTextColor: "#331800",
    borderColor: "rgba(251, 191, 36, 0.35)",
    borderRadius: "18px",
    holidayFlair: "natal",
  },
  {
    id: "halloween",
    name: "🎃 Noite de Halloween",
    isBuiltIn: true,
    fontDisplay: "Cinzel",
    fontScript: "Caveat",
    fontBody: "Inter",
    bgBase: "#1c0a35", // Roxo místico escuro
    bgSecondary: "#2e1065",
    bgStyle: "radial-glow",
    cardBg: "rgba(26, 10, 46, 0.92)",
    cardText: "#f8fafc",
    accentColor: "#f97316", // Laranja abóbora vibrante
    accentTextColor: "#ffffff",
    borderColor: "rgba(249, 115, 22, 0.4)",
    borderRadius: "12px",
    holidayFlair: "halloween",
  },
  {
    id: "pascoa",
    name: "🐰 Páscoa Doce Artesanal",
    isBuiltIn: true,
    fontDisplay: "Playfair Display",
    fontScript: "Dancing Script",
    fontBody: "Montserrat",
    bgBase: "#3b1e15", // Chocolate belga artesanal
    bgSecondary: "#522b1f",
    bgStyle: "linear-fade",
    cardBg: "rgba(42, 22, 16, 0.90)",
    cardText: "#ffffff",
    accentColor: "#f59e0b", // Caramelo dourado
    accentTextColor: "#261300",
    borderColor: "rgba(245, 158, 11, 0.35)",
    borderRadius: "18px",
    holidayFlair: "pascoa",
  },
  {
    id: "ano_novo",
    name: "✨ Réveillon & Ano Novo de Ouro",
    isBuiltIn: true,
    fontDisplay: "Cinzel",
    fontScript: "Dancing Script",
    fontBody: "Montserrat",
    bgBase: "#09090b", // Preto ônix luxuoso
    bgSecondary: "#18181b",
    bgStyle: "radial-glow",
    cardBg: "rgba(18, 18, 22, 0.92)",
    cardText: "#ffffff",
    accentColor: "#eab308", // Champanhe dourado brilhante
    accentTextColor: "#1a1200",
    borderColor: "rgba(234, 179, 8, 0.4)",
    borderRadius: "6px",
    holidayFlair: "ano_novo",
  },
  {
    id: "verao_sunset",
    name: "🍕 Pizzeria Tradicional Italiana",
    isBuiltIn: true,
    fontDisplay: "Merriweather",
    fontScript: "Lobster",
    fontBody: "Inter",
    bgBase: "#14532d", // Verde manjericão italiano
    bgSecondary: "#166534",
    bgStyle: "conic-rays",
    cardBg: "rgba(15, 45, 25, 0.90)",
    cardText: "#ffffff",
    accentColor: "#ef4444", // Vermelho pomodoro vibrante
    accentTextColor: "#ffffff",
    borderColor: "rgba(239, 68, 68, 0.35)",
    borderRadius: "12px",
    holidayFlair: "none",
  },
];

// ----------------------------------------------------------------------------
// 3. PERSISTÊNCIA LOCAL E SINCRONIZAÇÃO
// ----------------------------------------------------------------------------
export const STORE_THEME_STORAGE_KEY = "capricho_store_theme_active_v1";
export const STORE_PROFILES_STORAGE_KEY = "capricho_store_theme_custom_profiles_v1";
export const STORE_THEME_EVENT = "capricho_store_theme_changed";

export function getActiveStoreTheme(): StoreThemeConfig {
  if (typeof window === "undefined") return DEFAULT_STORE_THEME;
  try {
    const raw = localStorage.getItem(STORE_THEME_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.bgBase) {
        return { ...DEFAULT_STORE_THEME, ...parsed };
      }
    }
  } catch (e) {
    console.warn("Erro ao ler tema da loja", e);
  }
  return DEFAULT_STORE_THEME;
}

export function resolveStoreTheme(
  settings?: { site_media?: { theme?: Partial<StoreThemeConfig> | null } | null } | null,
): StoreThemeConfig {
  const cloudTheme = settings?.site_media?.theme;
  if (cloudTheme && cloudTheme.bgBase) {
    return { ...DEFAULT_STORE_THEME, ...cloudTheme };
  }
  return getActiveStoreTheme();
}

export function setActiveStoreTheme(theme: StoreThemeConfig): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(STORE_THEME_STORAGE_KEY, JSON.stringify(theme));
    applyStoreThemeToDocument(theme);
    window.dispatchEvent(new CustomEvent(STORE_THEME_EVENT, { detail: theme }));
  } catch (e) {
    console.warn("Erro ao salvar tema da loja", e);
  }
}

export function getCustomStoreProfiles(): StoreThemeConfig[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORE_PROFILES_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch (e) {
    console.warn("Erro ao ler perfis customizados", e);
  }
  return [];
}

export function saveCustomStoreProfile(profile: StoreThemeConfig): StoreThemeConfig[] {
  const current = getCustomStoreProfiles();
  const index = current.findIndex((p) => p.id === profile.id);
  let updated: StoreThemeConfig[];

  if (index >= 0) {
    updated = [...current];
    updated[index] = profile;
  } else {
    updated = [...current, { ...profile, isCustom: true }];
  }

  if (typeof window !== "undefined") {
    localStorage.setItem(STORE_PROFILES_STORAGE_KEY, JSON.stringify(updated));
    window.dispatchEvent(new CustomEvent(STORE_THEME_EVENT, { detail: profile }));
  }
  return updated;
}

export function deleteCustomStoreProfile(profileId: string): StoreThemeConfig[] {
  const current = getCustomStoreProfiles();
  const updated = current.filter((p) => p.id !== profileId);
  if (typeof window !== "undefined") {
    localStorage.setItem(STORE_PROFILES_STORAGE_KEY, JSON.stringify(updated));
    window.dispatchEvent(new CustomEvent(STORE_THEME_EVENT));
  }
  return updated;
}

// ----------------------------------------------------------------------------
// 4. APLICAÇÃO DINÂMICA DE CSS VARIABLES NA PÁGINA PÚBLICA DA LOJA
// ----------------------------------------------------------------------------
export function generateBackgroundCss(theme: StoreThemeConfig): {
  backgroundColor: string;
  backgroundImage: string;
  backgroundSize?: string;
  backgroundPosition?: string;
} {
  const base = theme.bgBase;
  const secondary = theme.bgSecondary || base;

  switch (theme.bgStyle) {
    case "conic-rays":
      return {
        backgroundColor: base,
        backgroundImage: `repeating-conic-gradient(from 0deg at 50% 50%, ${secondary} 0deg 10deg, ${base} 10deg 20deg)`,
      };
    case "radial-glow":
      return {
        backgroundColor: base,
        backgroundImage: `radial-gradient(ellipse 90% 60% at 50% -10%, ${secondary} 0%, ${base} 100%)`,
      };
    case "linear-fade":
      return {
        backgroundColor: base,
        backgroundImage: `linear-gradient(180deg, ${secondary} 0%, ${base} 50%, #000000 100%)`,
      };
    case "solid":
      return {
        backgroundColor: base,
        backgroundImage: "none",
      };
    case "stars":
      return {
        backgroundColor: base,
        backgroundImage: `radial-gradient(circle at 20% 30%, ${secondary} 1.5px, transparent 2.5px), radial-gradient(circle at 80% 70%, ${secondary} 2px, transparent 3px), radial-gradient(circle at 50% 50%, ${secondary} 1px, transparent 2px)`,
        backgroundSize: "60px 60px",
      };
    case "gingham":
      return {
        backgroundColor: base,
        backgroundImage: `repeating-conic-gradient(from 0deg at 50% 50%, ${secondary} 0deg 90deg, ${base} 90deg 180deg)`,
        backgroundSize: "32px 32px",
      };
    case "gingham-diagonal":
      return {
        backgroundColor: base,
        backgroundImage: `linear-gradient(45deg, ${secondary} 25%, transparent 25%), linear-gradient(-45deg, ${secondary} 25%, transparent 25%), linear-gradient(45deg, transparent 75%, ${secondary} 75%), linear-gradient(-45deg, transparent 75%, ${secondary} 75%)`,
        backgroundSize: "32px 32px",
      };
    default:
      return {
        backgroundColor: base,
        backgroundImage: `repeating-conic-gradient(from 0deg at 50% 50%, ${secondary} 0deg 10deg, ${base} 10deg 20deg)`,
      };
  }
}

export function formatFontFamilyCss(fontName: string, fallback: string): string {
  if (!fontName || fontName === "System UI") {
    return "system-ui, -apple-system, BlinkMacSystemFont, sans-serif";
  }
  return `"${fontName}", ${fallback}`;
}

export function applyStoreThemeToDocument(theme: StoreThemeConfig): void {
  if (typeof document === "undefined") return;

  // Não sobrescrever o painel administrativo
  if (window.location.pathname.startsWith("/admin")) return;

  const root = document.documentElement;
  const body = document.body;
  const bg = generateBackgroundCss(theme);

  // Garante que o modo claro do admin nunca vaze para a loja pública
  root.classList.remove("admin-light");

  // Variáveis essenciais do Tailwind e cores customizadas
  root.style.setProperty(
    "--font-display",
    formatFontFamilyCss(theme.fontDisplay, "ui-serif, Georgia, serif"),
  );
  root.style.setProperty("--font-script", formatFontFamilyCss(theme.fontScript, "cursive"));
  root.style.setProperty(
    "--font-sans",
    formatFontFamilyCss(theme.fontBody, "ui-sans-serif, system-ui, sans-serif"),
  );
  root.style.setProperty("--radius", theme.borderRadius);
  root.style.setProperty("--background", theme.bgBase);
  root.style.setProperty("--foreground", theme.cardText || "#ffffff");
  root.style.setProperty("--primary", theme.bgBase);
  root.style.setProperty("--secondary", theme.bgSecondary || theme.bgBase);
  root.style.setProperty("--muted", theme.cardBg);
  root.style.setProperty("--accent", theme.accentColor);
  root.style.setProperty("--accent-foreground", theme.accentTextColor);
  root.style.setProperty("--card", theme.cardBg);
  root.style.setProperty("--card-foreground", theme.cardText || "#ffffff");
  root.style.setProperty("--popover", theme.cardBg);
  root.style.setProperty("--popover-foreground", theme.cardText || "#ffffff");
  root.style.setProperty("--border", theme.borderColor);
  root.style.setProperty("--input", theme.borderColor);
  root.style.setProperty("--ring", theme.accentColor);
  root.style.setProperty("--gold", theme.accentColor);
  root.style.setProperty(
    "--gradient-brand",
    `linear-gradient(135deg, ${theme.accentColor}, ${theme.cardText || "#ffffff"})`,
  );

  // Aplica o background temático no body
  if (body) {
    body.style.backgroundColor = bg.backgroundColor;
    body.style.backgroundImage = bg.backgroundImage;
    body.style.backgroundSize = bg.backgroundSize || "";
    body.style.backgroundPosition = bg.backgroundPosition || "";
    body.style.backgroundAttachment = "fixed";
  }
}

export function clearStoreThemeFromDocument(): void {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  const body = document.body;
  const props = [
    "--font-display",
    "--font-script",
    "--font-sans",
    "--radius",
    "--background",
    "--foreground",
    "--primary",
    "--secondary",
    "--muted",
    "--accent",
    "--accent-foreground",
    "--card",
    "--card-foreground",
    "--popover",
    "--popover-foreground",
    "--border",
    "--input",
    "--ring",
    "--gold",
    "--gradient-brand",
  ];
  props.forEach((p) => root.style.removeProperty(p));
  if (body) {
    body.style.backgroundColor = "";
    body.style.backgroundImage = "";
    body.style.backgroundSize = "";
    body.style.backgroundPosition = "";
  }
}
