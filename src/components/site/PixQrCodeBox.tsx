import { useCallback, useMemo, useState } from "react";
import { Copy, Check, QrCode, ShieldCheck } from "lucide-react";
import {
  generatePixCopyPaste,
  getPixQrCodeUrl,
  getPixConfig,
  type PixSettingsInput,
} from "@/lib/commerce/pix";
import { toast } from "sonner";

export interface PixQrCodeBoxProps {
  amount: number;
  orderNumber?: number | null;
  settings?: PixSettingsInput | null;
  compact?: boolean;
}

export function PixQrCodeBox({
  amount,
  orderNumber,
  settings,
  compact = false,
}: PixQrCodeBoxProps) {
  const [copied, setCopied] = useState(false);

  const pixConfig = useMemo(() => getPixConfig(settings), [settings]);

  const brcode = useMemo(() => {
    if (!pixConfig.pixKey || amount <= 0) return "";
    return generatePixCopyPaste({
      pixKey: pixConfig.pixKey,
      merchantName: pixConfig.merchantName,
      merchantCity: pixConfig.merchantCity,
      amount,
      txid: orderNumber ? `PEDIDO${orderNumber}` : "CAPRICHO",
      description: orderNumber ? `Pedido ${orderNumber}` : "Pedido Capricho",
    });
  }, [pixConfig, amount, orderNumber]);

  const qrUrl = useMemo(() => getPixQrCodeUrl(brcode, compact ? 180 : 220), [brcode, compact]);

  const handleCopy = useCallback(() => {
    if (typeof window === "undefined") return;
    navigator.clipboard.writeText(brcode);
    setCopied(true);
    toast.success("Código PIX Copia e Cola copiado!", {
      description: "Abra o app do seu banco, escolha 'PIX Copia e Cola' e cole o código.",
    });
    setTimeout(() => setCopied(false), 3500);
  }, [brcode]);

  if (!brcode) return null;

  return (
    <div className="mt-4 rounded-2xl border border-emerald-500/40 bg-emerald-950/20 p-5 text-center animate-fade-in">
      <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-emerald-400">
        <QrCode size={13} /> PIX Automático Instantâneo
      </div>

      <p className="mt-2 text-xs text-muted-foreground">
        Escaneie o QR Code abaixo no app do seu banco ou use o botão{" "}
        <strong>PIX Copia e Cola</strong> com o valor exato já preenchido:
      </p>

      <div className="my-4 inline-flex flex-col items-center justify-center rounded-2xl bg-white p-3 shadow-xl">
        <img
          src={qrUrl}
          alt="QR Code PIX Capricho Pizzaria"
          width={compact ? 160 : 190}
          height={compact ? 160 : 190}
          className="rounded-lg"
        />
        <span className="mt-1.5 font-mono text-xs font-black text-gray-900">
          R$ {amount.toFixed(2).replace(".", ",")}
        </span>
      </div>

      <div className="mx-auto max-w-md space-y-2.5">
        <div className="flex items-center gap-2 rounded-xl border border-border/60 bg-background/70 px-3 py-2">
          <input
            type="text"
            readOnly
            value={brcode}
            onClick={handleCopy}
            className="w-full bg-transparent font-mono text-[11px] text-muted-foreground focus:outline-none select-all cursor-pointer"
          />
        </div>

        <button
          type="button"
          onClick={handleCopy}
          className={`inline-flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3 text-xs font-bold uppercase tracking-wider transition-all shadow-lg ${
            copied ? "bg-emerald-500 text-black" : "bg-emerald-600 hover:bg-emerald-500 text-white"
          }`}
        >
          {copied ? <Check size={16} /> : <Copy size={16} />}
          {copied ? "Código PIX Copiado!" : "Copiar Código PIX (Copia e Cola)"}
        </button>

        <div className="flex items-center justify-center gap-1.5 pt-1 text-[11px] text-muted-foreground">
          <ShieldCheck size={13} className="text-emerald-400" />
          <span>
            Recebedor: <strong>{pixConfig.merchantName}</strong> • Chave: {pixConfig.pixKey}
          </span>
        </div>
      </div>
    </div>
  );
}
