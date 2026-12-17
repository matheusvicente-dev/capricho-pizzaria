const brlFormatter = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

export function formatBRL(value: number): string {
  const safe = Number.isFinite(value) ? value : 0;
  return brlFormatter.format(safe).replace(/\u00a0/g, " ");
}

export function getErrorMessage(error: unknown, fallback = "Erro inesperado"): string {
  if (error instanceof Error && error.message.trim()) {
    return error.message;
  }
  if (typeof error === "string" && error.trim()) {
    return error;
  }
  if (typeof error === "object" && error !== null && "message" in error) {
    const message = (error as { message: unknown }).message;
    if (typeof message === "string" && message.trim()) {
      return message;
    }
  }
  return fallback;
}

/**
 * Mesma regra do banco (public.normalize_br_phone): só dígitos, sem zeros de discagem na frente e
 * sem o 55 do Brasil. "(12) 98123-4567", "012 98123-4567" e "+55 12 98123-4567" viram o mesmo número.
 */
export function normalizeBrPhone(phone?: string | null): string {
  let digits = (phone || "").replace(/\D/g, "").replace(/^0+/, "");
  if (digits.length > 11 && digits.startsWith("55")) digits = digits.slice(2).replace(/^0+/, "");
  return digits;
}

/** Celular ou fixo do Brasil com DDD: 10 ou 11 dígitos depois de normalizar. */
export function isValidBrPhone(phone?: string | null): boolean {
  const length = normalizeBrPhone(phone).length;
  return length === 10 || length === 11;
}
