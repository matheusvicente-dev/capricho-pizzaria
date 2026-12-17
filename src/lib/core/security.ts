// Utilitários compartilhados de segurança (IDs opacos, CSV anti-injection, CSP, validação de rastreio)

export const SECURITY_CSP =
  "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' data: https://fonts.gstatic.com; img-src 'self' data: blob: https:; connect-src 'self' https: wss://*.supabase.co; object-src 'none'; frame-ancestors 'self'; form-action 'self'; base-uri 'self'; upgrade-insecure-requests;";

const CSV_FORMULA_PREFIX = /^[=+\-@\t\r]/;

/**
 * Neutraliza CSV/Formula Injection (OWASP) e escapa aspas duplas para inclusão segura em células CSV.
 * Valores iniciados por =, +, -, @, TAB ou CR recebem apóstrofo simples para impedir execução em Excel/Calc.
 */
export function sanitizeCsvCell(value: unknown): string {
  const raw = String(value ?? "").replace(/\r?\n/g, " ");
  const neutralized = CSV_FORMULA_PREFIX.test(raw) ? `'${raw}` : raw;
  return `"${neutralized.replace(/"/g, '""')}"`;
}

/**
 * Gera um identificador opaco criptograficamente forte para pedidos (`ord_<32 hex chars>`).
 * Evita enumeração (IDOR) e nunca depende de `Math.random()`.
 */
export function generateSecureOrderId(): string {
  if (typeof globalThis.crypto?.randomUUID === "function") {
    return `ord_${globalThis.crypto.randomUUID().replace(/-/g, "")}`;
  }
  if (typeof globalThis.crypto?.getRandomValues === "function") {
    const bytes = new Uint8Array(16);
    globalThis.crypto.getRandomValues(bytes);
    const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
    return `ord_${hex}`;
  }
  throw new Error("CSPRNG indisponível para gerar identificador seguro de pedido.");
}

/**
 * Valida se o identificador informado é um código de rastreio opaco (ord_...).
 */
export function isOpaqueOrderId(identifier: string): boolean {
  return /^ord_[a-zA-Z0-9_-]{8,64}$/.test(identifier.trim());
}
