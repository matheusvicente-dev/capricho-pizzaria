import {
  Outlet,
  createFileRoute,
  redirect,
  useNavigate,
  useLocation,
} from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/core/supabase";
import { clearStoreThemeFromDocument } from "@/lib/store/store-theme";

async function hasVerifiedAdminSession(): Promise<boolean> {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session) return false;

  const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (aal?.nextLevel === "aal2" && aal.currentLevel !== "aal2") {
    return false;
  }

  const { data: isAdmin, error } = await supabase.rpc("is_admin");
  if (error || isAdmin !== true) {
    return false;
  }

  return true;
}

export const Route = createFileRoute("/admin")({
  beforeLoad: async ({ location }) => {
    // Basic auth check (apenas no client-side para evitar erro no SSR)
    if (typeof window !== "undefined" && location.pathname !== "/admin/login") {
      const ok = await hasVerifiedAdminSession();
      if (!ok) {
        throw redirect({
          to: "/admin/login",
        });
      }
    }
  },
  component: AdminLayout,
});

function AdminLayout() {
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    clearStoreThemeFromDocument();
    let mounted = true;

    const verify = async () => {
      if (location.pathname === "/admin/login") {
        if (mounted) setLoading(false);
        return;
      }
      const ok = await hasVerifiedAdminSession();
      if (!mounted) return;
      if (!ok) {
        navigate({ to: "/admin/login" });
      }
      setLoading(false);
    };

    verify();

    // Listen for auth changes (logout, token expiration, MFA downgrade, etc.)
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (location.pathname === "/admin/login") return;
      if (!session) {
        navigate({ to: "/admin/login" });
        return;
      }
      // Fora do callback: chamar o Supabase dentro de onAuthStateChange pode travar (docs do supabase-js)
      setTimeout(() => {
        void hasVerifiedAdminSession().then((ok) => {
          if (mounted && !ok) navigate({ to: "/admin/login" });
        });
      }, 0);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [location.pathname, navigate]);

  if (loading) return <div className="p-10 text-center text-white">Carregando painel...</div>;

  return (
    <div className="min-h-screen bg-gray-900 text-white font-inter">
      <Outlet />
    </div>
  );
}
