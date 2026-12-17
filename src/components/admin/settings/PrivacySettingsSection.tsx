import { useState } from "react";
import { Scale } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/lib/core/supabase";

const buttonClass =
  "rounded-xl px-4 py-2 text-xs font-semibold transition-colors disabled:opacity-50 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500/70";

// Atende pedidos do titular (LGPD art. 18): cópia dos dados e exclusão/anonimização.
export function PrivacySettingsSection() {
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(false);
  const validPhone = phone.replace(/\D/g, "").length >= 10;

  const exportData = async () => {
    setBusy(true);
    const { data, error } = await supabase.rpc("admin_export_customer", { p_phone: phone });
    setBusy(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    const orders = Array.isArray(data) ? data : [];
    if (orders.length === 0) {
      toast.info("Nenhum pedido encontrado para esse telefone.");
      return;
    }
    const blob = new Blob(
      [JSON.stringify({ geradoEm: new Date().toISOString(), pedidos: orders }, null, 2)],
      { type: "application/json" },
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `dados-cliente-${phone.replace(/\D/g, "")}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`${orders.length} pedido(s) exportado(s). Envie o arquivo ao cliente.`);
  };

  const anonymize = async () => {
    if (
      !window.confirm(
        "Isso apaga nome, telefone e endereço de TODOS os pedidos desse telefone. Não dá para desfazer. Continuar?",
      )
    )
      return;
    setBusy(true);
    const { data, error } = await supabase.rpc("admin_anonymize_customer", { p_phone: phone });
    setBusy(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success(`Dados apagados de ${Number(data) || 0} pedido(s).`);
    setPhone("");
  };

  return (
    <div className="p-6 bg-gray-950 rounded-2xl border border-gray-800 space-y-4">
      <div className="flex items-center gap-2.5 border-b border-gray-800 pb-3">
        <Scale className="text-amber-400" size={20} aria-hidden="true" />
        <div>
          <h3 className="text-base font-bold text-white">Pedidos de clientes sobre dados (LGPD)</h3>
          <p className="text-xs text-gray-400">
            Quando um cliente pedir cópia ou exclusão dos dados dele, digite o telefone usado nos
            pedidos. Responda em até 15 dias. Pedidos com mais de 12 meses já são anonimizados
            sozinhos.
          </p>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <input
          type="tel"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="(12) 99999-0000"
          aria-label="Telefone do cliente"
          className="w-52 rounded-xl bg-gray-900 border border-gray-800 px-3 py-2 text-sm text-white focus:border-red-500 focus:outline-none"
        />
        <button
          type="button"
          onClick={exportData}
          disabled={busy || !validPhone}
          className={`${buttonClass} border border-gray-800 bg-gray-900 text-gray-200 hover:text-white`}
        >
          Baixar dados (cópia)
        </button>
        <button
          type="button"
          onClick={anonymize}
          disabled={busy || !validPhone}
          className={`${buttonClass} bg-red-600 hover:bg-red-700 text-white`}
        >
          Apagar dados do cliente
        </button>
      </div>
    </div>
  );
}
