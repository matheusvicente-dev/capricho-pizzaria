import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Lock } from "lucide-react";
import { BrandLogo } from "@/components/site/BrandLogo";
import { supabase } from "@/lib/core/supabase";

export const Route = createFileRoute("/admin/login")({
  component: Login,
});

function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [mfaFactorId, setMfaFactorId] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const navigate = useNavigate();

  // Retorna o fator 2FA a confirmar, ou null se a sessão já está completa
  const pendingMfaFactor = async (): Promise<string | null> => {
    const { data } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
    if (data?.nextLevel !== "aal2" || data.currentLevel === "aal2") return null;
    const { data: factors } = await supabase.auth.mfa.listFactors();
    return factors?.totp?.[0]?.id ?? null;
  };

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data }) => {
      if (data.session) setMfaFactorId(await pendingMfaFactor());
    });
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      setError(error.message);
      setLoading(false);
      return;
    }
    const factorId = await pendingMfaFactor();
    setLoading(false);
    if (factorId) setMfaFactorId(factorId);
    else navigate({ to: "/admin" });
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mfaFactorId) return;
    setLoading(true);
    setError("");
    const { error } = await supabase.auth.mfa.challengeAndVerify({
      factorId: mfaFactorId,
      code: code.trim(),
    });
    setLoading(false);
    if (error) setError("Código incorreto ou expirado. Tente o código atual do app.");
    else navigate({ to: "/admin" });
  };

  return (
    <div
      className="min-h-screen flex items-center justify-center p-4 bg-[#0b0c10] text-gray-100 relative overflow-hidden"
      style={{
        backgroundImage:
          "radial-gradient(circle at 50% 0%, rgba(220, 38, 38, 0.14), transparent 55%)",
      }}
    >
      <div className="w-full max-w-md rounded-2xl bg-[#141720] p-8 shadow-2xl border border-[#222634] relative z-10">
        <div className="text-center mb-8">
          <BrandLogo className="h-12 w-auto mx-auto mb-4" />
          <div className="inline-flex items-center gap-1.5 rounded-full border border-red-500/30 bg-red-500/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-red-400 mb-3">
            <Lock size={12} aria-hidden="true" /> Acesso Restrito
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight text-balance">
            Painel Administrativo
          </h1>
          <p className="mt-1 text-sm text-gray-400">
            Entre com sua conta de administrador para gerenciar pedidos e cardápio.
          </p>
        </div>

        {mfaFactorId ? (
          <form onSubmit={handleVerify} className="space-y-4">
            {error && (
              <div
                role="alert"
                className="rounded-xl bg-red-950/60 p-3 text-xs text-red-300 border border-red-500/40"
              >
                {error}
              </div>
            )}
            <label htmlFor="admin-mfa" className="block text-xs font-semibold text-gray-300">
              Código do app autenticador (6 dígitos)
            </label>
            <input
              id="admin-mfa"
              inputMode="numeric"
              autoComplete="one-time-code"
              autoFocus
              maxLength={6}
              required
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
              className="w-full rounded-xl bg-[#0e1015] px-4 py-2.5 text-center text-lg tracking-[0.4em] text-white border border-[#222634] focus:border-red-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500/60"
            />
            <button
              type="submit"
              disabled={loading || code.length !== 6}
              className="w-full rounded-xl bg-red-600 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-red-700 disabled:opacity-50 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500/70"
            >
              {loading ? "Verificando…" : "Confirmar código"}
            </button>
            <button
              type="button"
              onClick={async () => {
                await supabase.auth.signOut();
                setMfaFactorId(null);
                setCode("");
              }}
              className="w-full text-xs text-gray-400 hover:text-white cursor-pointer"
            >
              Entrar com outra conta
            </button>
          </form>
        ) : (
          <form onSubmit={handleLogin} className="space-y-4">
            {error && (
              <div
                role="alert"
                className="rounded-xl bg-red-950/60 p-3 text-xs text-red-300 border border-red-500/40"
              >
                {error}
              </div>
            )}

            <div>
              <label
                htmlFor="admin-email"
                className="mb-1.5 block text-xs font-semibold text-gray-300"
              >
                E-mail
              </label>
              <input
                id="admin-email"
                name="email"
                type="email"
                required
                autoComplete="email"
                spellCheck={false}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@caprichopizzaria.com.br…"
                className="w-full rounded-xl bg-[#0e1015] px-4 py-2.5 text-sm text-white border border-[#222634] placeholder:text-gray-500 focus:border-red-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500/60"
              />
            </div>
            <div>
              <label
                htmlFor="admin-password"
                className="mb-1.5 block text-xs font-semibold text-gray-300"
              >
                Senha
              </label>
              <input
                id="admin-password"
                name="password"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl bg-[#0e1015] px-4 py-2.5 text-sm text-white border border-[#222634] placeholder:text-gray-500 focus:border-red-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500/60"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-red-600 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-red-700 disabled:opacity-50 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500/70"
            >
              {loading ? "Entrando…" : "Entrar no Painel"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
