import { useCallback, useEffect, useState } from "react";
import { ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/lib/core/supabase";

type Enrollment = { factorId: string; qrCode: string; secret: string };

const inputClass =
  "w-40 rounded-xl bg-gray-900 border border-gray-800 px-3 py-2 text-sm text-white tracking-[0.3em] text-center focus:border-red-500 focus:outline-none";
const buttonClass =
  "rounded-xl px-4 py-2 text-xs font-semibold transition-colors disabled:opacity-50 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500/70";

// 2FA (TOTP) do Supabase: com ele ativo, o banco só aceita o admin logado com o código (aal2).
export function SecuritySettingsSection() {
  const [activeFactorId, setActiveFactorId] = useState<string | null>(null);
  const [enrollment, setEnrollment] = useState<Enrollment | null>(null);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => {
    const { data } = await supabase.auth.mfa.listFactors();
    setActiveFactorId(data?.totp?.[0]?.id ?? null);
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const startEnroll = async () => {
    setBusy(true);
    // Cadastro abandonado antes fica "unverified" e bloqueia um novo; limpa antes.
    const { data: list } = await supabase.auth.mfa.listFactors();
    for (const f of list?.all ?? []) {
      if (f.status !== "verified") await supabase.auth.mfa.unenroll({ factorId: f.id });
    }
    const { data, error } = await supabase.auth.mfa.enroll({
      factorType: "totp",
      friendlyName: `Painel Capricho ${new Date().toISOString().slice(0, 10)}`,
    });
    setBusy(false);
    if (error || !data) {
      toast.error("Não foi possível iniciar: " + (error?.message ?? "erro desconhecido"));
      return;
    }
    setEnrollment({ factorId: data.id, qrCode: data.totp.qr_code, secret: data.totp.secret });
  };

  const confirmEnroll = async () => {
    if (!enrollment) return;
    setBusy(true);
    const { error } = await supabase.auth.mfa.challengeAndVerify({
      factorId: enrollment.factorId,
      code: code.trim(),
    });
    setBusy(false);
    if (error) {
      toast.error("Código incorreto. Confira o horário do celular e tente de novo.");
      return;
    }
    toast.success("Verificação em duas etapas ativada!");
    setEnrollment(null);
    setCode("");
    refresh();
  };

  const disable = async () => {
    if (!activeFactorId) return;
    if (
      !window.confirm(
        "Desativar a verificação em duas etapas deixa o painel menos protegido. Continuar?",
      )
    )
      return;
    setBusy(true);
    const { error } = await supabase.auth.mfa.unenroll({ factorId: activeFactorId });
    setBusy(false);
    if (error) {
      toast.error("Não foi possível desativar: " + error.message);
      return;
    }
    toast.info("Verificação em duas etapas desativada.");
    refresh();
  };

  return (
    <div className="p-6 bg-gray-950 rounded-2xl border border-gray-800 space-y-4">
      <div className="flex items-center gap-2.5 border-b border-gray-800 pb-3">
        <ShieldCheck className="text-emerald-400" size={20} aria-hidden="true" />
        <div>
          <h3 className="text-base font-bold text-white">Verificação em duas etapas (2FA)</h3>
          <p className="text-xs text-gray-400">
            Além da senha, o login pede um código de 6 dígitos do app autenticador (Google
            Authenticator, Microsoft Authenticator, Authy…).
          </p>
        </div>
      </div>

      {activeFactorId ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-emerald-300 font-semibold">Ativada ✓</p>
          <button
            type="button"
            onClick={disable}
            disabled={busy}
            className={`${buttonClass} border border-gray-800 bg-gray-900 text-gray-300 hover:text-white`}
          >
            Desativar
          </button>
        </div>
      ) : enrollment ? (
        <div className="space-y-3">
          <p className="text-sm text-gray-300">
            1. Abra o app autenticador e escaneie o QR code (ou digite a chave).
          </p>
          <img
            src={enrollment.qrCode}
            alt="QR code para cadastrar o painel no app autenticador"
            className="h-44 w-44 rounded-xl bg-white p-2"
          />
          <p className="text-xs text-gray-400 break-all">
            Chave: <code className="text-gray-200">{enrollment.secret}</code>
          </p>
          <p className="text-sm text-gray-300">2. Digite o código de 6 dígitos que o app mostra:</p>
          <div className="flex flex-wrap items-center gap-2">
            <input
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
              aria-label="Código de 6 dígitos"
              className={inputClass}
            />
            <button
              type="button"
              onClick={confirmEnroll}
              disabled={busy || code.length !== 6}
              className={`${buttonClass} bg-red-600 hover:bg-red-700 text-white`}
            >
              Confirmar e ativar
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={startEnroll}
          disabled={busy}
          className={`${buttonClass} bg-red-600 hover:bg-red-700 text-white`}
        >
          Ativar verificação em duas etapas
        </button>
      )}
    </div>
  );
}
