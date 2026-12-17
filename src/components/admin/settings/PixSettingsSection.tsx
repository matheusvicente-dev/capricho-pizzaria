import { QrCode } from "lucide-react";
import type { PixConfig } from "@/lib/commerce/pix";

interface PixSettingsSectionProps {
  pixConfig: PixConfig;
  onUpdatePix: (patch: Partial<PixConfig>) => void;
}

export function PixSettingsSection({ pixConfig, onUpdatePix }: PixSettingsSectionProps) {
  return (
    <div className="p-6 bg-gray-950 rounded-2xl border border-gray-800 space-y-4">
      <div className="flex items-center gap-2.5 border-b border-gray-800 pb-3">
        <QrCode className="text-emerald-400" size={20} />
        <div>
          <h3 className="text-base font-bold text-white">Pagamento PIX com QR Code Dinâmico</h3>
          <p className="text-xs text-gray-400">
            Gera automaticamente o QR Code oficial do Banco Central (BRCode) e o código Copia e Cola
            já com o valor exato no Carrinho e Rastreio.
          </p>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1.5">
            Chave PIX (Telefone, CNPJ, CPF, E-mail ou EVP)
          </label>
          <input
            type="text"
            value={pixConfig.pixKey}
            onChange={(e) => onUpdatePix({ pixKey: e.target.value })}
            placeholder="Ex: CPF, CNPJ, telefone ou e-mail"
            className="w-full bg-gray-900 border border-gray-800 rounded-lg px-3.5 py-2 text-white text-sm focus:outline-none focus:border-emerald-500 font-mono"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1.5">
            Nome do Titular (Até 25 caracteres)
          </label>
          <input
            type="text"
            maxLength={25}
            value={pixConfig.merchantName}
            onChange={(e) => onUpdatePix({ merchantName: e.target.value })}
            placeholder="CAPRICHO PIZZARIA"
            className="w-full bg-gray-900 border border-gray-800 rounded-lg px-3.5 py-2 text-white text-sm uppercase focus:outline-none focus:border-emerald-500 font-medium"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1.5">
            Cidade (Sem acentos, até 15 caracteres)
          </label>
          <input
            type="text"
            maxLength={15}
            value={pixConfig.merchantCity}
            onChange={(e) => onUpdatePix({ merchantCity: e.target.value })}
            placeholder="CARAGUATATUBA"
            className="w-full bg-gray-900 border border-gray-800 rounded-lg px-3.5 py-2 text-white text-sm uppercase focus:outline-none focus:border-emerald-500 font-medium"
          />
        </div>
      </div>
    </div>
  );
}
