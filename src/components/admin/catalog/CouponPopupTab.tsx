import { useState, type FormEvent } from "react";
import {
  AlertTriangle,
  Edit2,
  Eye,
  Hash,
  Infinity as InfinityIcon,
  Plus,
  RotateCcw,
  Save,
  ShieldOff,
  Ticket,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import type { Coupon, StoreSettings } from "@/data/queries";
import { formatBRL } from "@/lib/core/format";
import { isCouponsEnabled } from "@/lib/store/store-hours";
import type { DeleteConfirmState } from "./types";

export interface CouponFormPayload {
  id?: string;
  code: string;
  description: string;
  discount_type: "percent" | "fixed";
  discount_value: number;
  min_order_value: number;
  max_uses: number | null;
  max_uses_per_customer: number | null;
  uses_count?: number;
  expires_at: string | null;
  active: boolean;
}

interface CouponPopupTabProps {
  settingsForm: Partial<StoreSettings>;
  isSaving: boolean;
  onChangeSettings: (updated: Partial<StoreSettings>) => void;
  onSaveCouponSettings: () => void;
  onToggleGlobalCoupons: () => void;
  coupons: Coupon[];
  migrationMissing: boolean;
  isSavingCoupon: boolean;
  onSaveCoupon: (payload: CouponFormPayload) => void;
  onDeleteCoupon: (id: string) => void;
  onRequestDelete: (confirm: DeleteConfirmState) => void;
}

interface CouponEditorState {
  id?: string;
  code: string;
  description: string;
  discount_type: "percent" | "fixed";
  discount_value: string;
  min_order_value: string;
  limit_mode: "unlimited" | "limited";
  max_uses: string;
  per_customer_limited: boolean;
  max_uses_per_customer: string;
  current_uses_count: number;
  reset_uses: boolean;
  expires_at: string;
  active: boolean;
}

const EMPTY_COUPON_FORM: CouponEditorState = {
  code: "",
  description: "",
  discount_type: "percent",
  discount_value: "10",
  min_order_value: "0",
  limit_mode: "unlimited",
  max_uses: "10",
  per_customer_limited: false,
  max_uses_per_customer: "1",
  current_uses_count: 0,
  reset_uses: false,
  expires_at: "",
  active: true,
};

const MAX_USES_PRESETS = [1, 5, 10, 25, 50, 100];
const PER_CUSTOMER_PRESETS = [1, 2, 3];

function toDateInputValue(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toISOString().slice(0, 10);
}

function getCouponStatus(c: Coupon): {
  label: string;
  badgeClass: string;
  exhausted: boolean;
  expired: boolean;
} {
  const expired = c.expires_at ? new Date(c.expires_at).getTime() < Date.now() : false;
  const exhausted = c.max_uses !== null && c.uses_count >= c.max_uses;

  if (!c.active) {
    return {
      label: "Desativado",
      badgeClass: "bg-gray-800 text-gray-400 border-gray-700",
      exhausted,
      expired,
    };
  }
  if (exhausted) {
    return {
      label: "Esgotado",
      badgeClass: "bg-amber-500/15 text-amber-300 border-amber-500/30",
      exhausted,
      expired,
    };
  }
  if (expired) {
    return {
      label: "Expirado",
      badgeClass: "bg-red-500/15 text-red-300 border-red-500/30",
      exhausted,
      expired,
    };
  }
  return {
    label: "Ativo",
    badgeClass: "bg-green-500/15 text-green-400 border-green-500/30",
    exhausted,
    expired,
  };
}

export function CouponPopupTab({
  settingsForm,
  isSaving,
  onChangeSettings,
  onSaveCouponSettings,
  onToggleGlobalCoupons,
  coupons,
  migrationMissing,
  isSavingCoupon,
  onSaveCoupon,
  onDeleteCoupon,
  onRequestDelete,
}: CouponPopupTabProps) {
  const [showForm, setShowForm] = useState(false);
  const [couponForm, setCouponForm] = useState<CouponEditorState>(EMPTY_COUPON_FORM);

  const couponsEnabled = isCouponsEnabled(settingsForm);
  const activeCoupons = coupons.filter((c) => {
    const status = getCouponStatus(c);
    return c.active && !status.exhausted && !status.expired;
  });
  const pausedOrEndedCount = coupons.length - activeCoupons.length;
  const totalUses = coupons.reduce((acc, c) => acc + (c.uses_count || 0), 0);

  const popupCode = (settingsForm.promo_popup_code || "CAPRICHO10").trim().toUpperCase();
  const linkedPopupCoupon = coupons.find((c) => c.code.trim().toUpperCase() === popupCode);

  const openNewCoupon = (preset?: Partial<CouponEditorState>) => {
    setCouponForm({ ...EMPTY_COUPON_FORM, ...preset });
    setShowForm(true);
  };

  const openEditCoupon = (c: Coupon) => {
    const perCustomer = c.max_uses_per_customer ?? null;
    setCouponForm({
      id: c.id,
      code: c.code,
      description: c.description || "",
      discount_type: c.discount_type,
      discount_value: String(c.discount_value),
      min_order_value: String(c.min_order_value || 0),
      limit_mode: c.max_uses !== null ? "limited" : "unlimited",
      max_uses: c.max_uses !== null ? String(c.max_uses) : "10",
      per_customer_limited: perCustomer !== null && perCustomer > 0,
      max_uses_per_customer: perCustomer !== null && perCustomer > 0 ? String(perCustomer) : "1",
      current_uses_count: c.uses_count || 0,
      reset_uses: false,
      expires_at: toDateInputValue(c.expires_at),
      active: c.active,
    });
    setShowForm(true);
  };

  const handleSubmitCoupon = (e: FormEvent) => {
    e.preventDefault();
    const cleanCode = couponForm.code.trim().toUpperCase().replace(/\s+/g, "");
    const value = parseFloat(couponForm.discount_value.replace(",", "."));
    const minOrder = parseFloat(couponForm.min_order_value.replace(",", ".") || "0");
    const parsedMaxUses = parseInt(couponForm.max_uses, 10);
    const parsedPerCustomer = parseInt(couponForm.max_uses_per_customer, 10);

    if (cleanCode.length < 2) {
      toast.warning("Informe um código com pelo menos 2 caracteres.");
      return;
    }
    if (!Number.isFinite(value) || value <= 0) {
      toast.warning("Informe um valor de desconto válido maior que zero.");
      return;
    }
    if (couponForm.discount_type === "percent" && value > 100) {
      toast.warning("Desconto percentual não pode passar de 100%.");
      return;
    }
    if (
      couponForm.limit_mode === "limited" &&
      (!Number.isFinite(parsedMaxUses) || parsedMaxUses < 1)
    ) {
      toast.warning("Informe uma quantidade máxima de usos válida (mínimo 1).");
      return;
    }
    if (
      couponForm.per_customer_limited &&
      (!Number.isFinite(parsedPerCustomer) || parsedPerCustomer < 1)
    ) {
      toast.warning("Informe um limite por cliente válido (mínimo 1).");
      return;
    }

    onSaveCoupon({
      ...(couponForm.id ? { id: couponForm.id } : {}),
      code: cleanCode,
      description: couponForm.description,
      discount_type: couponForm.discount_type,
      discount_value: value,
      min_order_value: Number.isFinite(minOrder) && minOrder >= 0 ? minOrder : 0,
      max_uses: couponForm.limit_mode === "limited" ? parsedMaxUses : null,
      max_uses_per_customer: couponForm.per_customer_limited ? parsedPerCustomer : null,
      ...(couponForm.id && couponForm.reset_uses ? { uses_count: 0 } : {}),
      expires_at: couponForm.expires_at
        ? new Date(`${couponForm.expires_at}T23:59:59`).toISOString()
        : null,
      active: couponForm.active,
    });
    setShowForm(false);
    setCouponForm(EMPTY_COUPON_FORM);
  };

  const handleToggleCouponActive = (c: Coupon) => {
    const nextActive = !c.active;
    onSaveCoupon({
      id: c.id,
      code: c.code,
      description: c.description,
      discount_type: c.discount_type,
      discount_value: c.discount_value,
      min_order_value: c.min_order_value,
      max_uses: c.max_uses,
      max_uses_per_customer: c.max_uses_per_customer ?? null,
      expires_at: c.expires_at,
      active: nextActive,
    });

    if (
      !nextActive &&
      settingsForm.promo_popup_active &&
      c.code.trim().toUpperCase() === popupCode
    ) {
      onChangeSettings({ ...settingsForm, promo_popup_active: false });
      toast.info(`Pop-up desativado porque o cupom ${c.code} foi pausado.`);
    }
  };

  const handleResetCouponUses = (c: Coupon) => {
    onSaveCoupon({
      id: c.id,
      code: c.code,
      description: c.description,
      discount_type: c.discount_type,
      discount_value: c.discount_value,
      min_order_value: c.min_order_value,
      max_uses: c.max_uses,
      max_uses_per_customer: c.max_uses_per_customer ?? null,
      uses_count: 0,
      expires_at: c.expires_at,
      active: c.active,
    });
  };

  const handleSelectCouponForPopup = (c: Coupon) => {
    const discountStr =
      c.discount_type === "percent"
        ? `${c.discount_value}% OFF`
        : `${formatBRL(c.discount_value)} OFF`;
    onChangeSettings({
      ...settingsForm,
      promo_popup_code: c.code,
      promo_popup_discount: discountStr,
    });
  };

  return (
    <div className="max-w-5xl space-y-8">
      {/* CABEÇALHO E CONTROLE GERAL DOS CUPONS */}
      <section className="space-y-4">
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
          <div>
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              <Ticket className="text-amber-400" size={20} />
              Cupons de Desconto no Carrinho
            </h2>
            <p className="text-xs text-gray-400 mt-0.5">
              Crie cupons com desconto em % ou R$, configure usos limitados, pause individualmente
              ou desative todos os cupons do site.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-3 bg-gray-950 p-2.5 rounded-xl border border-gray-800">
              <span className="text-xs font-semibold text-gray-300">Cupons Ativos no Site:</span>
              <button
                type="button"
                role="switch"
                aria-checked={couponsEnabled}
                aria-label="Ativar ou desativar cupons no site"
                disabled={isSaving}
                onClick={onToggleGlobalCoupons}
                className={`relative inline-flex h-7 w-12 items-center rounded-full transition-colors cursor-pointer disabled:opacity-50 ${
                  couponsEnabled ? "bg-green-500" : "bg-gray-700"
                }`}
              >
                <span
                  className={`inline-block h-5 w-5 transform rounded-full bg-white transition-transform ${
                    couponsEnabled ? "translate-x-6" : "translate-x-1"
                  }`}
                />
              </button>
            </div>

            <button
              type="button"
              disabled={migrationMissing}
              onClick={() => openNewCoupon()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-50 px-4 py-2.5 text-xs font-semibold text-white transition-colors cursor-pointer shadow-md"
            >
              <Plus size={15} /> Novo Cupom
            </button>
          </div>
        </div>

        {!couponsEnabled && (
          <div className="flex items-start gap-3 rounded-xl border border-gray-700 bg-gray-950 p-4 text-xs text-gray-300">
            <ShieldOff size={17} className="mt-0.5 shrink-0 text-amber-400" />
            <div>
              <p className="font-bold text-white">Cupons desativados no site</p>
              <p className="mt-0.5 text-gray-400">
                O campo de cupom está oculto no carrinho e o pop-up promocional não será exibido aos
                clientes. Ative a chave acima quando quiser liberar descontos novamente.
              </p>
            </div>
          </div>
        )}

        {migrationMissing && (
          <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-xs text-amber-200">
            <AlertTriangle size={16} className="mt-0.5 shrink-0 text-amber-400" />
            <div>
              <p className="font-bold text-amber-300">
                Tabela de múltiplos cupons ainda não criada no Supabase
              </p>
              <p className="mt-0.5 text-amber-200/85">
                Execute o arquivo{" "}
                <code className="font-mono text-amber-100">
                  supabase/migrations/20261124160000_security_and_coupons.sql
                </code>{" "}
                no SQL Editor do Supabase para liberar o cadastro de múltiplos cupons e o controle
                de usos limitados.
              </p>
            </div>
          </div>
        )}

        {/* RESUMO RÁPIDO */}
        {coupons.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-xl border border-gray-800 bg-gray-950 px-4 py-3">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">
                Total Cadastrados
              </span>
              <p className="text-xl font-bold text-white mt-0.5">{coupons.length}</p>
            </div>
            <div className="rounded-xl border border-gray-800 bg-gray-950 px-4 py-3">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">
                Disponíveis Agora
              </span>
              <p className="text-xl font-bold text-emerald-400 mt-0.5">{activeCoupons.length}</p>
            </div>
            <div className="rounded-xl border border-gray-800 bg-gray-950 px-4 py-3">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">
                Pausados / Esgotados
              </span>
              <p className="text-xl font-bold text-amber-400 mt-0.5">{pausedOrEndedCount}</p>
            </div>
            <div className="rounded-xl border border-gray-800 bg-gray-950 px-4 py-3">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">
                Resgates Totais
              </span>
              <p className="text-xl font-bold text-white mt-0.5">{totalUses}</p>
            </div>
          </div>
        )}

        {/* FORMULÁRIO DE CRIAÇÃO / EDIÇÃO DE CUPOM */}
        {showForm && (
          <form
            onSubmit={handleSubmitCoupon}
            className="rounded-xl border border-gray-800 bg-gray-950 p-5 space-y-5 shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-gray-800 pb-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Ticket size={16} className="text-amber-400" />
                {couponForm.id ? `Editar Cupom ${couponForm.code}` : "Cadastrar Novo Cupom"}
              </h3>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="text-gray-400 hover:text-white cursor-pointer"
                aria-label="Fechar formulário de cupom"
              >
                <X size={16} />
              </button>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-gray-400 mb-1">
                  Código do Cupom *
                </label>
                <input
                  required
                  value={couponForm.code}
                  onChange={(e) =>
                    setCouponForm((p) => ({
                      ...p,
                      code: e.target.value.toUpperCase().replace(/\s+/g, ""),
                    }))
                  }
                  placeholder="EX: SEXTA20"
                  className="w-full rounded-lg border border-gray-800 bg-gray-900 px-3 py-2 text-sm font-mono uppercase text-white focus:border-red-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-gray-400 mb-1">
                  Tipo de Desconto
                </label>
                <select
                  value={couponForm.discount_type}
                  onChange={(e) =>
                    setCouponForm((p) => ({
                      ...p,
                      discount_type: e.target.value === "fixed" ? "fixed" : "percent",
                    }))
                  }
                  className="w-full rounded-lg border border-gray-800 bg-gray-900 px-3 py-2 text-sm text-white focus:border-red-500 focus:outline-none"
                >
                  <option value="percent">Porcentagem (%)</option>
                  <option value="fixed">Valor Fixo (R$)</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-gray-400 mb-1">
                  {couponForm.discount_type === "percent" ? "Desconto (%)" : "Desconto (R$)"} *
                </label>
                <input
                  required
                  type="number"
                  step="0.01"
                  min="0.01"
                  value={couponForm.discount_value}
                  onChange={(e) => setCouponForm((p) => ({ ...p, discount_value: e.target.value }))}
                  className="w-full rounded-lg border border-gray-800 bg-gray-900 px-3 py-2 text-sm text-white focus:border-red-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-gray-400 mb-1">
                  Pedido Mínimo (R$)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={couponForm.min_order_value}
                  onChange={(e) =>
                    setCouponForm((p) => ({ ...p, min_order_value: e.target.value }))
                  }
                  className="w-full rounded-lg border border-gray-800 bg-gray-900 px-3 py-2 text-sm text-white focus:border-red-500 focus:outline-none"
                />
              </div>
            </div>

            {/* BLOCO DEDICADO: USOS LIMITADOS VS ILIMITADOS */}
            <div className="rounded-xl border border-gray-800 bg-gray-900/50 p-4 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <span className="text-xs font-bold text-white block">
                    Limite de Usos do Cupom
                  </span>
                  <span className="text-[11px] text-gray-400">
                    Escolha se o cupom pode ser usado sem limite ou apenas por uma quantidade fixa
                    de pedidos.
                  </span>
                </div>

                <div className="inline-flex rounded-lg border border-gray-800 bg-gray-950 p-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => setCouponForm((p) => ({ ...p, limit_mode: "unlimited" }))}
                    className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                      couponForm.limit_mode === "unlimited"
                        ? "bg-red-600 text-white"
                        : "text-gray-400 hover:text-white"
                    }`}
                  >
                    <InfinityIcon size={14} /> Ilimitado
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setCouponForm((p) => ({
                        ...p,
                        limit_mode: "limited",
                        max_uses: p.max_uses && parseInt(p.max_uses, 10) > 0 ? p.max_uses : "10",
                      }))
                    }
                    className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                      couponForm.limit_mode === "limited"
                        ? "bg-red-600 text-white"
                        : "text-gray-400 hover:text-white"
                    }`}
                  >
                    <Hash size={14} /> Usos Limitados
                  </button>
                </div>
              </div>

              {couponForm.limit_mode === "limited" && (
                <div className="grid gap-3 sm:grid-cols-2 items-end pt-1">
                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-gray-400 mb-1">
                      Quantidade Máxima de Usos *
                    </label>
                    <input
                      required
                      type="number"
                      min="1"
                      step="1"
                      value={couponForm.max_uses}
                      onChange={(e) => setCouponForm((p) => ({ ...p, max_uses: e.target.value }))}
                      className="w-full rounded-lg border border-gray-800 bg-gray-950 px-3 py-2 text-sm text-white focus:border-red-500 focus:outline-none"
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {MAX_USES_PRESETS.map((qty) => (
                      <button
                        key={qty}
                        type="button"
                        onClick={() => setCouponForm((p) => ({ ...p, max_uses: String(qty) }))}
                        className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition-colors cursor-pointer ${
                          couponForm.max_uses === String(qty)
                            ? "border-amber-400/60 bg-amber-500/20 text-amber-300"
                            : "border-gray-800 bg-gray-950 text-gray-400 hover:text-white"
                        }`}
                      >
                        {qty === 1 ? "1 uso (único)" : `${qty} usos`}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="border-t border-gray-800 pt-3 space-y-3">
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-gray-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={couponForm.per_customer_limited}
                    onChange={(e) =>
                      setCouponForm((p) => ({
                        ...p,
                        per_customer_limited: e.target.checked,
                        max_uses_per_customer:
                          p.max_uses_per_customer && parseInt(p.max_uses_per_customer, 10) > 0
                            ? p.max_uses_per_customer
                            : "1",
                      }))
                    }
                    className="rounded border-gray-700 bg-gray-950"
                  />
                  Limitar usos por cliente (telefone)
                </label>

                {couponForm.per_customer_limited && (
                  <div className="grid gap-3 sm:grid-cols-2 items-end">
                    <div>
                      <label className="block text-[11px] font-semibold uppercase tracking-wider text-gray-400 mb-1">
                        Máximo por Cliente *
                      </label>
                      <input
                        required
                        type="number"
                        min="1"
                        step="1"
                        value={couponForm.max_uses_per_customer}
                        onChange={(e) =>
                          setCouponForm((p) => ({ ...p, max_uses_per_customer: e.target.value }))
                        }
                        className="w-full rounded-lg border border-gray-800 bg-gray-950 px-3 py-2 text-sm text-white focus:border-red-500 focus:outline-none"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {PER_CUSTOMER_PRESETS.map((qty) => (
                          <button
                            key={qty}
                            type="button"
                            onClick={() =>
                              setCouponForm((p) => ({ ...p, max_uses_per_customer: String(qty) }))
                            }
                            className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition-colors cursor-pointer ${
                              couponForm.max_uses_per_customer === String(qty)
                                ? "border-amber-400/60 bg-amber-500/20 text-amber-300"
                                : "border-gray-800 bg-gray-950 text-gray-400 hover:text-white"
                            }`}
                          >
                            {qty === 1 ? "1 uso/cliente" : `${qty} usos/cliente`}
                          </button>
                        ))}
                      </div>
                      <p className="text-[11px] text-gray-400">
                        Controlado pelo WhatsApp informado no carrinho.
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {couponForm.id && couponForm.current_uses_count > 0 && (
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-gray-800 pt-2.5 text-xs">
                  <span className="text-gray-400">
                    Este cupom já foi utilizado{" "}
                    <strong className="text-white">{couponForm.current_uses_count}</strong> vez(es).
                  </span>
                  <label className="inline-flex items-center gap-2 text-amber-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={couponForm.reset_uses}
                      onChange={(e) =>
                        setCouponForm((p) => ({ ...p, reset_uses: e.target.checked }))
                      }
                      className="rounded border-gray-700 bg-gray-950"
                    />
                    Zerar contador de usos ao salvar (voltar para 0)
                  </label>
                </div>
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-gray-400 mb-1">
                  Válido Até (Opcional)
                </label>
                <input
                  type="date"
                  value={couponForm.expires_at}
                  onChange={(e) => setCouponForm((p) => ({ ...p, expires_at: e.target.value }))}
                  className="w-full rounded-lg border border-gray-800 bg-gray-900 px-3 py-2 text-sm text-white focus:border-red-500 focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-gray-400 mb-1">
                  Descrição Interna (Opcional)
                </label>
                <input
                  value={couponForm.description}
                  onChange={(e) => setCouponForm((p) => ({ ...p, description: e.target.value }))}
                  placeholder="Ex: Promoção relâmpago para os 20 primeiros pedidos"
                  className="w-full rounded-lg border border-gray-800 bg-gray-900 px-3 py-2 text-sm text-white focus:border-red-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-gray-800">
              <label className="inline-flex items-center gap-2 text-xs text-gray-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={couponForm.active}
                  onChange={(e) => setCouponForm((p) => ({ ...p, active: e.target.checked }))}
                  className="rounded border-gray-700 bg-gray-900"
                />
                Cupom ativo para clientes no site
              </label>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="rounded-lg border border-gray-700 px-4 py-2 text-xs font-semibold text-gray-300 hover:bg-gray-900 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSavingCoupon}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 hover:bg-red-700 disabled:opacity-50 px-4 py-2 text-xs font-semibold text-white cursor-pointer"
                >
                  <Save size={14} /> {isSavingCoupon ? "Salvando..." : "Salvar Cupom"}
                </button>
              </div>
            </div>
          </form>
        )}

        {/* LISTA DE CUPONS */}
        <div className="bg-gray-950 rounded-xl border border-gray-800 overflow-hidden">
          {coupons.length === 0 ? (
            <div className="p-8 text-center space-y-3">
              <p className="text-xs text-gray-400">
                {migrationMissing
                  ? "Aguardando execução da migração para listar cupons."
                  : "Nenhum cupom cadastrado ainda. Crie um cupom para liberar descontos no carrinho ou configurar usos limitados."}
              </p>
              {!migrationMissing && (
                <button
                  type="button"
                  onClick={() => openNewCoupon({ limit_mode: "limited", max_uses: "10" })}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-gray-700 bg-gray-900 hover:bg-gray-800 px-3.5 py-2 text-xs font-semibold text-gray-200 transition-colors cursor-pointer"
                >
                  <Plus size={14} /> Criar Cupom com Usos Limitados
                </button>
              )}
            </div>
          ) : (
            <div className="divide-y divide-gray-800/80">
              {coupons.map((c) => {
                const discountText =
                  c.discount_type === "percent"
                    ? `${c.discount_value}% OFF`
                    : `${formatBRL(c.discount_value)} OFF`;
                const status = getCouponStatus(c);
                const remainingUses =
                  c.max_uses !== null ? Math.max(0, c.max_uses - c.uses_count) : null;
                const usagePercent =
                  c.max_uses !== null && c.max_uses > 0
                    ? Math.min(100, Math.round((c.uses_count / c.max_uses) * 100))
                    : 0;

                return (
                  <div
                    key={c.id}
                    className={`flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 transition-opacity ${
                      c.active ? "" : "opacity-65"
                    }`}
                  >
                    <div className="min-w-0 flex-1 space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-sm font-bold text-amber-300">{c.code}</span>
                        <span className="rounded-full bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.5 text-[11px] font-bold text-emerald-300">
                          {discountText}
                        </span>
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${status.badgeClass}`}
                        >
                          {status.label}
                        </span>
                        {c.max_uses_per_customer != null && c.max_uses_per_customer > 0 && (
                          <span className="rounded-full bg-sky-500/15 border border-sky-500/30 px-2 py-0.5 text-[10px] font-bold text-sky-300">
                            {c.max_uses_per_customer === 1
                              ? "1 uso/cliente"
                              : `${c.max_uses_per_customer} usos/cliente`}
                          </span>
                        )}
                        {c.min_order_value > 0 && (
                          <span className="text-[11px] text-gray-400">
                            Mín: {formatBRL(c.min_order_value)}
                          </span>
                        )}
                        {c.expires_at && (
                          <span
                            className={`text-[11px] ${
                              status.expired ? "text-red-400 font-semibold" : "text-gray-400"
                            }`}
                          >
                            {status.expired
                              ? "Expirado"
                              : `Até ${new Date(c.expires_at).toLocaleDateString("pt-BR")}`}
                          </span>
                        )}
                      </div>

                      {c.max_uses !== null ? (
                        <div className="max-w-xs space-y-1">
                          <div className="flex items-center justify-between text-[11px] text-gray-400">
                            <span>
                              Usos limitados:{" "}
                              <strong className="text-gray-200">
                                {c.uses_count} / {c.max_uses}
                              </strong>
                            </span>
                            <span
                              className={
                                remainingUses === 0
                                  ? "text-amber-400 font-semibold"
                                  : "text-gray-400"
                              }
                            >
                              {remainingUses === 0
                                ? "Limite atingido"
                                : `${remainingUses} restante(s)`}
                            </span>
                          </div>
                          <div className="h-1.5 w-full rounded-full bg-gray-800 overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all ${
                                usagePercent >= 100
                                  ? "bg-red-500"
                                  : usagePercent >= 80
                                    ? "bg-amber-400"
                                    : "bg-emerald-500"
                              }`}
                              style={{ width: `${usagePercent}%` }}
                            />
                          </div>
                        </div>
                      ) : (
                        <p className="text-[11px] text-gray-400">
                          Usos: {c.uses_count} (ilimitado)
                        </p>
                      )}

                      {c.description && (
                        <p className="text-xs text-gray-400 truncate">{c.description}</p>
                      )}
                    </div>

                    <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                      <button
                        type="button"
                        role="switch"
                        aria-checked={c.active}
                        aria-label={
                          c.active ? `Desativar cupom ${c.code}` : `Ativar cupom ${c.code}`
                        }
                        onClick={() => handleToggleCouponActive(c)}
                        disabled={isSavingCoupon}
                        title={c.active ? "Desativar cupom" : "Ativar cupom"}
                        className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors cursor-pointer disabled:opacity-50 ${
                          c.active ? "bg-green-500" : "bg-gray-700"
                        }`}
                      >
                        <span
                          className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                            c.active ? "translate-x-6" : "translate-x-1"
                          }`}
                        />
                      </button>

                      {c.uses_count > 0 && (
                        <button
                          type="button"
                          disabled={isSavingCoupon}
                          onClick={() => handleResetCouponUses(c)}
                          className="p-2 text-gray-400 hover:text-amber-300 transition-colors cursor-pointer disabled:opacity-50"
                          title="Zerar contador de usos"
                        >
                          <RotateCcw size={15} />
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => openEditCoupon(c)}
                        className="p-2 text-gray-400 hover:text-white transition-colors cursor-pointer"
                        title="Editar cupom"
                      >
                        <Edit2 size={15} />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onRequestDelete({
                            isOpen: true,
                            title: `Excluir cupom "${c.code}"?`,
                            description:
                              "Este cupom não poderá mais ser aplicado pelos clientes no carrinho.",
                            onConfirm: () => onDeleteCoupon(c.id),
                          })
                        }
                        className="p-2 text-gray-400 hover:text-red-500 transition-colors cursor-pointer"
                        title="Excluir cupom"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* SEÇÃO 2: POP-UP DE CUPOM DE BOAS-VINDAS NO SITE */}
      <div className="border-t border-gray-800 pt-8 space-y-6 max-w-4xl">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              <Ticket className="text-red-500" size={20} />
              Pop-up de Cupom no Site
            </h2>
            <p className="text-xs text-gray-400">
              Exibe uma janela com cupom de desconto para visitantes no site (1 clique para aplicar
              no carrinho).
            </p>
          </div>

          <div className="flex items-center gap-3 bg-gray-950 p-2.5 rounded-xl border border-gray-800">
            <span className="text-xs font-semibold text-gray-300">Pop-up Ativo no Site:</span>
            <button
              type="button"
              role="switch"
              aria-checked={Boolean(settingsForm.promo_popup_active)}
              aria-label="Ativar ou desativar pop-up de boas-vindas"
              onClick={() => {
                const next = !settingsForm.promo_popup_active;
                onChangeSettings({ ...settingsForm, promo_popup_active: next });
              }}
              className={`relative inline-flex h-7 w-12 items-center rounded-full transition-colors cursor-pointer ${
                settingsForm.promo_popup_active ? "bg-green-500" : "bg-gray-700"
              }`}
            >
              <span
                className={`inline-block h-5 w-5 transform rounded-full bg-white transition-transform ${
                  settingsForm.promo_popup_active ? "translate-x-6" : "translate-x-1"
                }`}
              />
            </button>
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          <div className="bg-gray-950 p-6 rounded-xl border border-gray-800 space-y-4">
            {activeCoupons.length > 0 && (
              <div>
                <span className="block text-[11px] font-semibold uppercase tracking-wider text-gray-400 mb-1.5">
                  Preencher com cupom cadastrado
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {activeCoupons.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => handleSelectCouponForPopup(c)}
                      className={`rounded-lg border px-2.5 py-1 text-[11px] font-mono font-bold transition-colors cursor-pointer ${
                        popupCode === c.code
                          ? "border-red-500 bg-red-600/20 text-white"
                          : "border-gray-800 bg-gray-900 text-gray-300 hover:border-gray-700"
                      }`}
                    >
                      {c.code}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1.5">
                Título do Pop-up
              </label>
              <input
                value={settingsForm.promo_popup_title || ""}
                onChange={(e) =>
                  onChangeSettings({ ...settingsForm, promo_popup_title: e.target.value })
                }
                className="w-full bg-gray-900 border border-gray-800 rounded-lg px-4 py-2 text-white text-sm focus:outline-none focus:border-red-500"
                placeholder="Ex: Primeira Compra"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1.5">
                  Destaque do Desconto
                </label>
                <input
                  value={settingsForm.promo_popup_discount || ""}
                  onChange={(e) =>
                    onChangeSettings({ ...settingsForm, promo_popup_discount: e.target.value })
                  }
                  className="w-full bg-gray-900 border border-gray-800 rounded-lg px-4 py-2 text-white text-sm focus:outline-none focus:border-red-500"
                  placeholder="Ex: 10% OFF"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1.5">
                  Código do Cupom
                </label>
                <input
                  value={settingsForm.promo_popup_code || ""}
                  onChange={(e) =>
                    onChangeSettings({
                      ...settingsForm,
                      promo_popup_code: e.target.value.toUpperCase().replace(/\s+/g, ""),
                    })
                  }
                  className="w-full bg-gray-900 border border-gray-800 rounded-lg px-4 py-2 text-white text-sm focus:outline-none focus:border-red-500 font-mono uppercase"
                  placeholder="Ex: CAPRICHO10"
                />
              </div>
            </div>

            {!migrationMissing && (
              <div className="rounded-lg border border-gray-800 bg-gray-900/60 px-3 py-2 text-[11px] flex flex-wrap items-center justify-between gap-2">
                {linkedPopupCoupon ? (
                  <span className="text-gray-300">
                    Cupom{" "}
                    <strong className="font-mono text-amber-300">{linkedPopupCoupon.code}</strong>{" "}
                    vinculado ({getCouponStatus(linkedPopupCoupon).label}
                    {linkedPopupCoupon.max_uses !== null
                      ? ` • ${linkedPopupCoupon.uses_count}/${linkedPopupCoupon.max_uses} usos`
                      : " • ilimitado"}
                    ).
                  </span>
                ) : (
                  <>
                    <span className="text-gray-400">
                      Quer limitar os usos de <strong className="font-mono">{popupCode}</strong>?
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        openNewCoupon({
                          code: popupCode,
                          limit_mode: "limited",
                          max_uses: "20",
                          description: "Cupom do pop-up do site",
                        })
                      }
                      className="text-amber-300 hover:text-amber-200 font-semibold underline cursor-pointer"
                    >
                      Configurar limite de usos
                    </button>
                  </>
                )}
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1.5">
                Descrição / Regras de Uso
              </label>
              <textarea
                value={settingsForm.promo_popup_description || ""}
                onChange={(e) =>
                  onChangeSettings({
                    ...settingsForm,
                    promo_popup_description: e.target.value,
                  })
                }
                className="w-full bg-gray-900 border border-gray-800 rounded-lg px-4 py-2 text-white text-sm focus:outline-none focus:border-red-500"
                rows={3}
                placeholder="Ex: no seu primeiro pedido pelo site e ganhe desconto exclusivo."
              />
            </div>

            <button
              type="button"
              disabled={isSaving}
              onClick={onSaveCouponSettings}
              className="w-full flex items-center justify-center gap-2 bg-red-600 hover:bg-red-700 text-white py-2.5 rounded-lg text-sm font-semibold transition-colors shadow-md disabled:opacity-50 mt-2 cursor-pointer"
            >
              <Save size={16} /> {isSaving ? "Salvando..." : "Salvar Configurações do Pop-up"}
            </button>
          </div>

          <div className="bg-gray-950 p-6 rounded-xl border border-gray-800 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-4">
                <span className="text-xs font-semibold uppercase tracking-wider text-gray-400 flex items-center gap-1.5">
                  <Eye size={14} /> Prévia como o cliente verá
                </span>
                <span
                  className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                    couponsEnabled && settingsForm.promo_popup_active
                      ? "bg-green-500/20 text-green-400"
                      : "bg-gray-800 text-gray-400"
                  }`}
                >
                  {!couponsEnabled
                    ? "Cupons Desativados"
                    : settingsForm.promo_popup_active
                      ? "Ativo no Site"
                      : "Desativado"}
                </span>
              </div>

              <div className="relative p-6 rounded-2xl bg-gradient-to-b from-gray-900 via-gray-900 to-black border border-red-500/30 shadow-2xl text-center">
                <div className="w-12 h-12 rounded-full bg-red-600/20 text-red-400 border border-red-500/30 flex items-center justify-center mx-auto mb-3">
                  <Ticket size={24} />
                </div>
                <p className="text-xs font-bold uppercase tracking-widest text-amber-400">
                  {settingsForm.promo_popup_title || "Primeira Compra"}
                </p>
                <h3 className="text-2xl font-black text-white mt-1 mb-2">
                  Ganhe{" "}
                  <span className="text-red-500">
                    {settingsForm.promo_popup_discount || "10% OFF"}
                  </span>
                </h3>
                <p className="text-xs text-gray-400 max-w-xs mx-auto mb-4">
                  Use o cupom{" "}
                  <span className="font-mono font-bold text-amber-300">{popupCode}</span>{" "}
                  {settingsForm.promo_popup_description ||
                    "no seu primeiro pedido pelo site e ganhe desconto exclusivo."}
                </p>
                <div className="inline-flex items-center justify-center gap-2 bg-red-600 text-white px-5 py-2 rounded-xl text-xs font-bold uppercase tracking-wider shadow-lg shadow-red-600/30">
                  Aplicar Cupom no Meu Pedido
                </div>
              </div>
            </div>

            <p className="text-[11px] text-gray-500 text-center mt-4">
              O pop-up é exibido automaticamente para novos visitantes e aplica o cupom direto no
              carrinho com 1 clique.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
