import { useState, useEffect } from "react";

export type AdminTheme = "dark" | "light";

export const ADMIN_THEME_STORAGE_KEY = "capricho_admin_theme";
export const ADMIN_THEME_EVENT = "capricho_admin_theme_change";

export function getAdminTheme(): AdminTheme {
  if (typeof window === "undefined") return "dark";
  try {
    const saved = localStorage.getItem(ADMIN_THEME_STORAGE_KEY);
    return saved === "light" ? "light" : "dark";
  } catch {
    return "dark";
  }
}

export function setAdminTheme(theme: AdminTheme) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(ADMIN_THEME_STORAGE_KEY, theme);
    const isAdmin = window.location.pathname.startsWith("/admin");
    if (isAdmin && theme === "light") {
      document.documentElement.classList.add("admin-light");
    } else {
      document.documentElement.classList.remove("admin-light");
    }
    window.dispatchEvent(new CustomEvent(ADMIN_THEME_EVENT, { detail: theme }));
  } catch (e) {
    console.warn("Erro ao salvar tema do admin", e);
  }
}

export function useAdminTheme() {
  const [theme, setThemeState] = useState<AdminTheme>("dark");

  useEffect(() => {
    const current = getAdminTheme();
    setThemeState(current);

    const isAdmin = typeof window !== "undefined" && window.location.pathname.startsWith("/admin");
    if (isAdmin && current === "light") {
      document.documentElement.classList.add("admin-light");
    } else {
      document.documentElement.classList.remove("admin-light");
    }

    const handler = (e: Event) => {
      const customEvent = e as CustomEvent<AdminTheme>;
      const newTheme = customEvent.detail || getAdminTheme();
      setThemeState(newTheme);
      if (isAdmin && newTheme === "light") {
        document.documentElement.classList.add("admin-light");
      } else {
        document.documentElement.classList.remove("admin-light");
      }
    };

    window.addEventListener(ADMIN_THEME_EVENT, handler);
    window.addEventListener("storage", handler);

    return () => {
      window.removeEventListener(ADMIN_THEME_EVENT, handler);
      window.removeEventListener("storage", handler);
    };
  }, []);

  const setTheme = (newTheme: AdminTheme) => {
    setThemeState(newTheme);
    setAdminTheme(newTheme);
  };

  const toggleTheme = () => {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
  };

  return {
    theme,
    isLight: theme === "light",
    isDark: theme === "dark",
    setTheme,
    toggleTheme,
  };
}
