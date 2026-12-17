import { useMemo } from "react";
import { MapPin, Search, ShoppingBag } from "lucide-react";
import type { Neighborhood, StoreSettings } from "@/data/queries";
import { BRAND } from "@/lib/core/brand";
import { PixQrCodeBox } from "@/components/site/PixQrCodeBox";

export interface CheckoutFormValues {
  deliveryType: "delivery" | "pickup";
  cep: string;
  street: string;
  number: string;
  complement: string;
  reference: string;
  neighborhoodId: string;
  paymentMethod: "pix" | "cartao" | "dinheiro" | "";
  changeFor: string;
  customerName: string;
  customerPhone: string;
  marketingOptIn: boolean;
}

interface CheckoutFormSectionProps {
  values: CheckoutFormValues;
  onFieldChange: <K extends keyof CheckoutFormValues>(
    field: K,
    value: CheckoutFormValues[K],
  ) => void;
  onPhoneChange: (val: string) => void;
  hasValidPhone: boolean;
  fetchingCep: boolean;
  onFetchCep: () => void;
  neighborhoods?: Neighborhood[];
  finalTotal: number;
  previewOrderNumber: number | null;
  settings?: StoreSettings | null;
}

export function CheckoutFormSection({
  values,
  onFieldChange,
  onPhoneChange,
  hasValidPhone,
  fetchingCep,
  onFetchCep,
  neighborhoods,
  finalTotal,
  previewOrderNumber,
  settings,
}: CheckoutFormSectionProps) {
  const activeNeighborhoods = useMemo(
    () => (neighborhoods ? neighborhoods.filter((n) => n.active) : []),
    [neighborhoods],
  );

  return (
    <>
      {/* SEUS DADOS */}
      <div className="mt-8 rounded-2xl border border-border bg-card p-6">
        <h2 className="font-display text-2xl mb-4">Seus Dados</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs uppercase text-muted-foreground mb-1">
              Seu Nome (Opcional)
            </label>
            <input
              type="text"
              value={values.customerName}
              onChange={(e) => onFieldChange("customerName", e.target.value)}
              placeholder="Ex: Carlos Eduardo"
              className="w-full bg-secondary/30 border border-border/50 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-accent"
            />
          </div>
          <div>
            <label className="block text-xs uppercase text-muted-foreground mb-1">
              Telefone / WhatsApp <span className="text-red-500 font-bold">*</span>
            </label>
            <input
              type="tel"
              required
              value={values.customerPhone}
              onChange={(e) => onPhoneChange(e.target.value)}
              placeholder="(11) 98765-4321"
              className={`w-full bg-secondary/30 border rounded-lg px-3 py-2 text-sm focus:outline-none transition-colors ${
                values.customerPhone && !hasValidPhone
                  ? "border-red-500/70 focus:border-red-500"
                  : "border-border/50 focus:border-accent"
              }`}
            />
            {values.customerPhone && !hasValidPhone ? (
              <p className="text-[11px] text-red-400 mt-1">
                Informe DDD + número (mínimo 10 dígitos)
              </p>
            ) : (
              <p className="text-[11px] text-muted-foreground mt-1">
                Obrigatório para confirmação e acompanhamento do pedido
              </p>
            )}
          </div>
        </div>
        <label className="mt-3 flex items-start gap-2 text-xs text-muted-foreground cursor-pointer">
          <input
            type="checkbox"
            checked={values.marketingOptIn}
            onChange={(e) => onFieldChange("marketingOptIn", e.target.checked)}
            className="mt-0.5 h-4 w-4 accent-[var(--accent)]"
          />
          <span>
            Quero receber promoções e novidades da Capricho no WhatsApp. Você pode pedir para sair a
            qualquer momento.
          </span>
        </label>
      </div>

      {/* ENTREGA & PAGAMENTO */}
      <div className="mt-8 rounded-2xl border border-border bg-card p-6">
        <h2 className="font-display text-2xl mb-4">Entrega</h2>

        <div className="flex gap-4 mb-6">
          <label
            className={`flex-1 flex items-center justify-center gap-2 p-3 rounded-xl border cursor-pointer transition-colors ${
              values.deliveryType === "delivery"
                ? "bg-accent/10 border-accent text-accent"
                : "border-border/60 hover:bg-secondary/30"
            }`}
          >
            <input
              type="radio"
              name="deliveryType"
              checked={values.deliveryType === "delivery"}
              onChange={() => onFieldChange("deliveryType", "delivery")}
              className="hidden"
            />
            <MapPin size={18} /> Entregar
          </label>
          <label
            className={`flex-1 flex items-center justify-center gap-2 p-3 rounded-xl border cursor-pointer transition-colors ${
              values.deliveryType === "pickup"
                ? "bg-accent/10 border-accent text-accent"
                : "border-border/60 hover:bg-secondary/30"
            }`}
          >
            <input
              type="radio"
              name="deliveryType"
              checked={values.deliveryType === "pickup"}
              onChange={() => onFieldChange("deliveryType", "pickup")}
              className="hidden"
            />
            <ShoppingBag size={18} /> Retirar
          </label>
        </div>

        {values.deliveryType === "delivery" && (
          <div className="space-y-4 mb-6">
            <div className="flex gap-2">
              <div className="flex-1">
                <label className="block text-xs uppercase text-muted-foreground mb-1">
                  CEP (Opcional)
                </label>
                <input
                  type="text"
                  value={values.cep}
                  onChange={(e) => onFieldChange("cep", e.target.value)}
                  placeholder="00000-000"
                  className="w-full bg-secondary/30 border border-border/50 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-accent"
                />
              </div>
              <div className="flex items-end">
                <button
                  type="button"
                  onClick={onFetchCep}
                  disabled={fetchingCep}
                  className="bg-secondary border border-border/50 p-2 rounded-lg hover:border-accent transition-colors disabled:opacity-50 h-[38px] flex items-center justify-center w-10"
                >
                  {fetchingCep ? "..." : <Search size={16} />}
                </button>
              </div>
            </div>

            <div className="flex gap-2">
              <div className="flex-[3]">
                <label className="block text-xs uppercase text-muted-foreground mb-1">
                  Rua <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={values.street}
                  onChange={(e) => onFieldChange("street", e.target.value)}
                  className="w-full bg-secondary/30 border border-border/50 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-accent"
                />
              </div>
              <div className="flex-1">
                <label className="block text-xs uppercase text-muted-foreground mb-1">
                  Nº <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={values.number}
                  onChange={(e) => onFieldChange("number", e.target.value)}
                  className="w-full bg-secondary/30 border border-border/50 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-accent"
                />
              </div>
            </div>

            <div className="flex gap-2">
              <div className="flex-[2]">
                <label className="block text-xs uppercase text-muted-foreground mb-1">
                  Bairro <span className="text-red-500">*</span>
                </label>
                <select
                  required
                  value={values.neighborhoodId}
                  onChange={(e) => onFieldChange("neighborhoodId", e.target.value)}
                  className="w-full bg-secondary/30 border border-border/50 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-accent appearance-none"
                >
                  <option value="">Selecione o bairro...</option>
                  {activeNeighborhoods.map((n) => (
                    <option key={n.id} value={n.id}>
                      {n.name} (R$ {n.fee.toFixed(2).replace(".", ",")})
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex-[2]">
                <label className="block text-xs uppercase text-muted-foreground mb-1">
                  Complemento
                </label>
                <input
                  type="text"
                  value={values.complement}
                  onChange={(e) => onFieldChange("complement", e.target.value)}
                  placeholder="Apto 42"
                  className="w-full bg-secondary/30 border border-border/50 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-accent"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs uppercase text-muted-foreground mb-1">
                Ponto de Referência
              </label>
              <input
                type="text"
                value={values.reference}
                onChange={(e) => onFieldChange("reference", e.target.value)}
                placeholder="Próximo à padaria, portão preto..."
                className="w-full bg-secondary/30 border border-border/50 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-accent"
              />
            </div>
          </div>
        )}

        {values.deliveryType === "pickup" && (
          <div className="mb-6 rounded-lg bg-secondary/30 border border-border/50 p-4">
            <p className="text-sm font-semibold mb-2">Endereço para retirada:</p>
            <div className="flex items-start gap-2 text-muted-foreground text-sm">
              <MapPin size={16} className="mt-0.5 text-accent shrink-0" />
              <p>{BRAND.address}</p>
            </div>
          </div>
        )}

        <div className="mt-8">
          <h2 className="font-display text-2xl mb-4">Pagamento</h2>
          <div className="grid grid-cols-3 gap-3">
            {(
              [
                { value: "pix", label: "PIX" },
                { value: "cartao", label: "Cartão" },
                { value: "dinheiro", label: "Dinheiro" },
              ] as const
            ).map((option) => (
              <label
                key={option.value}
                className={`flex flex-col items-center justify-center gap-1 p-3 rounded-xl border cursor-pointer transition-colors text-sm text-center ${
                  values.paymentMethod === option.value
                    ? "bg-accent/10 border-accent text-accent"
                    : "border-border/60 hover:bg-secondary/30"
                }`}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  checked={values.paymentMethod === option.value}
                  onChange={() => onFieldChange("paymentMethod", option.value)}
                  className="hidden"
                />
                {option.label}
              </label>
            ))}
          </div>

          {values.paymentMethod === "pix" && finalTotal > 0 && (
            <div className="mt-4 animate-fade-in">
              <PixQrCodeBox
                amount={finalTotal}
                orderNumber={previewOrderNumber}
                settings={settings}
                compact
              />
            </div>
          )}

          {values.paymentMethod === "dinheiro" && (
            <div className="mt-4 animate-fade-in">
              <label className="block text-xs uppercase text-muted-foreground mb-1">
                Troco para quanto? (Deixe em branco se não precisar)
              </label>
              <input
                type="number"
                step="0.01"
                value={values.changeFor}
                onChange={(e) => onFieldChange("changeFor", e.target.value)}
                placeholder="Ex: 100.00"
                className="w-full bg-secondary/30 border border-border/50 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-accent"
              />
              {values.changeFor && parseFloat(values.changeFor) < finalTotal && (
                <p className="text-xs text-red-500 mt-1">
                  O valor do troco deve ser maior que o total do pedido.
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
