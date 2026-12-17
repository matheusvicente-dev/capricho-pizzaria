import type { PublicCoupon, StoreSettings } from "@/data/queries";
import { formatBRL } from "@/lib/core/format";

export interface AutoHoursConfig {
  enabled: boolean;
  openTime: string; // Ex: "18:00"
  closeTime: string; // Ex: "23:30"
  closedDays: number[]; // 0 = Domingo, 1 = Segunda, ..., 6 = Sábado
}

const AUTO_HOURS_STORAGE_KEY = "capricho_auto_hours_v1";
const COUPON_STORAGE_KEY = "capricho_applied_coupon_v1";

export const WEEKDAYS = [
  { value: 0, label: "Dom", full: "Domingo" },
  { value: 1, label: "Seg", full: "Segunda-feira" },
  { value: 2, label: "Ter", full: "Terça-feira" },
  { value: 3, label: "Qua", full: "Quarta-feira" },
  { value: 4, label: "Qui", full: "Quinta-feira" },
  { value: 5, label: "Sex", full: "Sexta-feira" },
  { value: 6, label: "Sáb", full: "Sábado" },
];

export function getAutoHoursConfig(settings?: StoreSettings | null): AutoHoursConfig {
  if (settings && typeof settings.auto_hours_enabled === "boolean") {
    return {
      enabled: settings.auto_hours_enabled,
      openTime: settings.open_time || "18:00",
      closeTime: settings.close_time || "23:30",
      closedDays: Array.isArray(settings.closed_days) ? settings.closed_days : [1],
    };
  }

  if (typeof window !== "undefined") {
    try {
      const raw = localStorage.getItem(AUTO_HOURS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          enabled: Boolean(parsed.enabled),
          openTime: parsed.openTime || "18:00",
          closeTime: parsed.closeTime || "23:30",
          closedDays: Array.isArray(parsed.closedDays) ? parsed.closedDays : [1],
        };
      }
    } catch {
      // Ignora erro de parse
    }
  }

  return {
    enabled: false,
    openTime: "18:00",
    closeTime: "23:30",
    closedDays: [1], // Segunda-feira por padrão
  };
}

export function saveAutoHoursConfig(config: AutoHoursConfig): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(AUTO_HOURS_STORAGE_KEY, JSON.stringify(config));
    window.dispatchEvent(new CustomEvent("capricho_hours_updated"));
  } catch {
    // Ignora erro
  }
}

function timeToMinutes(timeStr: string): number {
  const [h, m] = timeStr.split(":").map((n) => parseInt(n, 10) || 0);
  return h * 60 + m;
}

export interface StoreAvailability {
  isOpen: boolean;
  reason: string;
  scheduleLabel: string;
  manualOverride: "open" | "closed" | null;
}

/** Data local "AAAA-MM-DD": o override manual vale só até a meia-noite desse dia. */
export function localDateKey(date: Date = new Date()): string {
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${m}-${d}`;
}

export function buildStoreAvailabilityUpdate(
  settings: Partial<StoreSettings> | null | undefined,
  action: "open" | "closed" | "auto",
  now: Date = new Date(),
): Partial<StoreSettings> {
  const autoEnabled = getAutoHoursConfig(settings as StoreSettings | null | undefined).enabled;
  const currentMedia = { ...(settings?.site_media ?? {}), manualOverrideDate: localDateKey(now) };

  if (action === "open") {
    return {
      is_open: true,
      site_media: {
        ...currentMedia,
        manualOverride: autoEnabled ? "open" : null,
      },
    };
  }

  if (action === "closed") {
    return {
      is_open: false,
      site_media: {
        ...currentMedia,
        manualOverride: autoEnabled ? "closed" : null,
      },
    };
  }

  return {
    is_open: true,
    site_media: {
      ...currentMedia,
      manualOverride: null,
    },
  };
}

export function checkStoreAvailability(
  settings?: StoreSettings | null,
  now: Date = new Date(),
): StoreAvailability {
  const scheduleLabel = settings?.opening_hours || "Terça a Domingo das 18h às 23:30h";
  const storedOverride = settings?.site_media?.manualOverride ?? null;
  // Override de outro dia expirou: volta a valer o horário automático (inclusive o is_open=false que veio com ele).
  const overrideExpired =
    storedOverride !== null && settings?.site_media?.manualOverrideDate !== localDateKey(now);
  const override = overrideExpired ? null : storedOverride;

  // 1. Se a loja estiver fechada manualmente (is_open === false ou override "closed")
  if (settings && ((settings.is_open === false && !overrideExpired) || override === "closed")) {
    return {
      isOpen: false,
      reason: `Fechada no momento • Horário de atendimento: ${scheduleLabel}`,
      scheduleLabel,
      manualOverride: "closed",
    };
  }

  // 2. Se o Admin abriu manualmente ignorando o horário automático
  if (override === "open") {
    return {
      isOpen: true,
      reason: `Aberta manualmente • ${scheduleLabel}`,
      scheduleLabel,
      manualOverride: "open",
    };
  }

  // 3. Se o bloqueio automático por horário estiver ativado
  const autoConfig = getAutoHoursConfig(settings);
  if (autoConfig.enabled) {
    const dayOfWeek = now.getDay();
    if (autoConfig.closedDays.includes(dayOfWeek)) {
      const dayName = WEEKDAYS.find((d) => d.value === dayOfWeek)?.full || "hoje";
      return {
        isOpen: false,
        reason: `Fechada hoje (${dayName}) • Horário: ${scheduleLabel}`,
        scheduleLabel,
        manualOverride: null,
      };
    }

    const currentMinutes = now.getHours() * 60 + now.getMinutes();
    const openMins = timeToMinutes(autoConfig.openTime);
    const closeMins = timeToMinutes(autoConfig.closeTime);

    const isWithinTime =
      closeMins >= openMins
        ? currentMinutes >= openMins && currentMinutes <= closeMins
        : currentMinutes >= openMins || currentMinutes <= closeMins; // Caso passe da meia-noite (ex: 18:00 às 01:00)

    if (!isWithinTime) {
      return {
        isOpen: false,
        reason: `Fechada agora • Abrimos às ${autoConfig.openTime}h (${scheduleLabel})`,
        scheduleLabel,
        manualOverride: null,
      };
    }
  }

  return {
    isOpen: true,
    reason: `Aberta agora • ${scheduleLabel}`,
    scheduleLabel,
    manualOverride: null,
  };
}

// ============================================================================
// Utilitários de Cupom de Desconto no Carrinho
// ============================================================================

export function getSavedCouponCode(): string {
  if (typeof window === "undefined") return "";
  return (
    sessionStorage.getItem(COUPON_STORAGE_KEY) || localStorage.getItem(COUPON_STORAGE_KEY) || ""
  );
}

export function saveAppliedCouponCode(code: string): void {
  if (typeof window === "undefined") return;
  const clean = code.trim().toUpperCase();
  if (clean) {
    sessionStorage.setItem(COUPON_STORAGE_KEY, clean);
    localStorage.setItem(COUPON_STORAGE_KEY, clean);
  } else {
    sessionStorage.removeItem(COUPON_STORAGE_KEY);
    localStorage.removeItem(COUPON_STORAGE_KEY);
  }
  window.dispatchEvent(new CustomEvent("capricho_coupon_updated", { detail: clean }));
}

export function isCouponsEnabled(settings?: Partial<StoreSettings> | null): boolean {
  return settings?.site_media?.couponsEnabled !== false;
}

export interface CouponValidationResult {
  valid: boolean;
  code: string;
  discountAmount: number;
  discountLabel: string;
  message: string;
}

function validateRegisteredCoupon(
  coupon: PublicCoupon,
  subtotal: number,
  now: Date,
  customerUsesCount?: number | null,
): CouponValidationResult {
  if (!coupon.active) {
    return {
      valid: false,
      code: coupon.code,
      discountAmount: 0,
      discountLabel: "",
      message: "Este cupom está desativado.",
    };
  }
  if (coupon.expires_at && new Date(coupon.expires_at).getTime() < now.getTime()) {
    return {
      valid: false,
      code: coupon.code,
      discountAmount: 0,
      discountLabel: "",
      message: "Este cupom expirou.",
    };
  }
  if (coupon.max_uses !== null && coupon.uses_count >= coupon.max_uses) {
    return {
      valid: false,
      code: coupon.code,
      discountAmount: 0,
      discountLabel: "",
      message: "Este cupom atingiu o limite máximo de usos.",
    };
  }
  if (
    coupon.max_uses_per_customer != null &&
    coupon.max_uses_per_customer > 0 &&
    typeof customerUsesCount === "number" &&
    customerUsesCount >= coupon.max_uses_per_customer
  ) {
    return {
      valid: false,
      code: coupon.code,
      discountAmount: 0,
      discountLabel: "",
      message:
        coupon.max_uses_per_customer === 1
          ? "Você já utilizou este cupom com este telefone."
          : `Você já atingiu o limite de ${coupon.max_uses_per_customer} usos deste cupom.`,
    };
  }
  const minOrder = Number(coupon.min_order_value || 0);
  if (subtotal < minOrder) {
    return {
      valid: false,
      code: coupon.code,
      discountAmount: 0,
      discountLabel: "",
      message: `Pedido mínimo de ${formatBRL(minOrder)} para usar este cupom.`,
    };
  }

  const val = Number(coupon.discount_value || 0);
  const discountAmount =
    coupon.discount_type === "percent"
      ? Math.min(subtotal, Math.round(subtotal * (val / 100) * 100) / 100)
      : Math.min(subtotal, Math.round(val * 100) / 100);
  const discountLabel =
    coupon.discount_type === "percent" ? `${val}% OFF` : `${formatBRL(val)} OFF`;

  return {
    valid: true,
    code: coupon.code,
    discountAmount,
    discountLabel,
    message: `Cupom ${coupon.code} (${discountLabel}) aplicado com sucesso!`,
  };
}

export function validateAndCalculateCoupon(
  inputCode: string,
  subtotal: number,
  settings?: StoreSettings | null,
  coupons?: PublicCoupon[] | null,
  now: Date = new Date(),
  customerUsesCount?: number | null,
): CouponValidationResult {
  const cleanInput = inputCode.trim().toUpperCase();
  if (!isCouponsEnabled(settings)) {
    return {
      valid: false,
      code: cleanInput,
      discountAmount: 0,
      discountLabel: "",
      message: "Cupons de desconto estão desativados no momento.",
    };
  }
  if (!cleanInput) {
    return {
      valid: false,
      code: "",
      discountAmount: 0,
      discountLabel: "",
      message: "Digite um código de cupom.",
    };
  }

  const matchedCoupon = coupons?.find((c) => c.code.trim().toUpperCase() === cleanInput);
  if (matchedCoupon) {
    return validateRegisteredCoupon(matchedCoupon, subtotal, now, customerUsesCount);
  }

  const configuredCode = (settings?.promo_popup_code || "").trim().toUpperCase();
  const discountRaw = (settings?.promo_popup_discount || "10% OFF").trim();

  if (!settings?.promo_popup_active || !configuredCode || cleanInput !== configuredCode) {
    return {
      valid: false,
      code: cleanInput,
      discountAmount: 0,
      discountLabel: "",
      message: "Cupom inválido ou expirado.",
    };
  }

  // Interpreta se o texto do desconto é porcentagem (ex: "10% OFF", "15%") ou valor em R$ (ex: "R$ 15", "15,00")
  let discountAmount = 0;
  const percentMatch = discountRaw.match(/(\d+(?:[.,]\d+)?)\s*%/);
  if (percentMatch) {
    const pct = parseFloat(percentMatch[1].replace(",", "."));
    discountAmount = Math.round(subtotal * (pct / 100) * 100) / 100;
  } else {
    const valueMatch = discountRaw.match(/(\d+(?:[.,]\d+)?)/);
    if (valueMatch) {
      const fixed = parseFloat(valueMatch[1].replace(",", "."));
      discountAmount = Math.min(subtotal, fixed);
    } else {
      // Fallback 10%
      discountAmount = Math.round(subtotal * 0.1 * 100) / 100;
    }
  }

  return {
    valid: true,
    code: configuredCode,
    discountAmount,
    discountLabel: discountRaw,
    message: `Cupom ${configuredCode} (${discountRaw}) aplicado! Vale só no primeiro pedido deste telefone.`,
  };
}
