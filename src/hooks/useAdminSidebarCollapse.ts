import { useState, useEffect } from "react";

const SIDEBAR_STORAGE_KEY = "capricho_admin_sidebar_collapsed";
const SIDEBAR_EVENT = "capricho_admin_sidebar_toggle";

export function useAdminSidebarCollapse() {
  const [isCollapsed, setIsCollapsed] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    try {
      return localStorage.getItem(SIDEBAR_STORAGE_KEY) === "true";
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const handleToggle = () => {
      try {
        setIsCollapsed(localStorage.getItem(SIDEBAR_STORAGE_KEY) === "true");
      } catch {
        // ignore
      }
    };
    window.addEventListener(SIDEBAR_EVENT, handleToggle);
    window.addEventListener("storage", handleToggle);
    return () => {
      window.removeEventListener(SIDEBAR_EVENT, handleToggle);
      window.removeEventListener("storage", handleToggle);
    };
  }, []);

  const toggle = () => {
    setIsCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(SIDEBAR_STORAGE_KEY, String(next));
      } catch {
        // ignore
      }
      window.dispatchEvent(new Event(SIDEBAR_EVENT));
      return next;
    });
  };

  return { isCollapsed, toggle };
}
