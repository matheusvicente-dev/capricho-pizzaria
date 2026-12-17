// ============================================================================
// Gerador Oficial de PIX Copia e Cola (Padrão EMVCo / Banco Central do Brasil)
// Calcula o payload BRCode com valor exato do pedido e checksum CRC16-CCITT
// ============================================================================

export interface PixPayloadOptions {
  pixKey: string; // CPF, CNPJ, Telefone (+55...), E-mail ou EVP
  merchantName?: string; // Máx 25 caracteres sem acento
  merchantCity?: string; // Máx 15 caracteres sem acento
  amount?: number; // Valor exato do pedido (ex: 85.90)
  txid?: string; // Identificador do pedido (ex: PEDIDO1005)
  description?: string;
}

function stripAccents(str: string): string {
  return str
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9\s]/g, "")
    .toUpperCase()
    .trim();
}

function formatEmvField(id: string, value: string): string {
  const len = value.length.toString().padStart(2, "0");
  return `${id}${len}${value}`;
}

// Cálculo oficial do CRC16-CCITT (Polinômio 0x1021, Inicial 0xFFFF) exigido pelo BACEN
function computeCRC16(payload: string): string {
  let crc = 0xffff;
  for (let i = 0; i < payload.length; i++) {
    crc ^= payload.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) {
      if ((crc & 0x8000) !== 0) {
        crc = ((crc << 1) ^ 0x1021) & 0xffff;
      } else {
        crc = (crc << 1) & 0xffff;
      }
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

// Normaliza a chave PIX (adiciona +55 se for telefone brasileiro de 10/11 dígitos)
export function normalizePixKey(rawKey: string): string {
  const trimmed = rawKey.trim();
  if (!trimmed) return "";
  if (trimmed.includes("@")) return trimmed.toLowerCase();
  if (
    /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(trimmed)
  ) {
    return trimmed.toLowerCase();
  }
  const digits = trimmed.replace(/\D/g, "");
  // Se começar com +55 ou for celular com DDD
  if (trimmed.startsWith("+")) return `+${digits}`;
  if (digits.length === 11 || digits.length === 10) {
    // Verifica se parece celular (3º dígito 9)
    if (digits.length === 11 && digits[2] === "9") {
      return `+55${digits}`;
    }
  }
  return digits || trimmed;
}

export function generatePixCopyPaste(options: PixPayloadOptions): string {
  const key = normalizePixKey(options.pixKey);
  if (!key) return "";

  const name =
    stripAccents(options.merchantName || "CAPRICHO PIZZARIA").slice(0, 25) || "CAPRICHO PIZZARIA";
  const city =
    stripAccents(options.merchantCity || "CARAGUATATUBA").slice(0, 15) || "CARAGUATATUBA";
  const txid =
    stripAccents(options.txid || "CAPRICHO")
      .replace(/\s+/g, "")
      .slice(0, 25) || "***";

  // 00: Payload Format Indicator
  const pfi = formatEmvField("00", "01");

  // 26: Merchant Account Information - PIX
  const gui = formatEmvField("00", "br.gov.bcb.pix");
  const keyField = formatEmvField("01", key);
  const descField = options.description
    ? formatEmvField("02", stripAccents(options.description).slice(0, 25))
    : "";
  const mai = formatEmvField("26", `${gui}${keyField}${descField}`);

  // 52: Merchant Category Code (0000 = Geral / Alimentação)
  const mcc = formatEmvField("52", "0000");

  // 53: Transaction Currency (986 = BRL Real Brasileiro)
  const currency = formatEmvField("53", "986");

  // 54: Transaction Amount (opcional, mas incluímos o valor exato do pedido)
  const amountField =
    options.amount && options.amount > 0 ? formatEmvField("54", options.amount.toFixed(2)) : "";

  // 58: Country Code
  const country = formatEmvField("58", "BR");

  // 59: Merchant Name
  const merchantName = formatEmvField("59", name);

  // 60: Merchant City
  const merchantCity = formatEmvField("60", city);

  // 62: Additional Data Field Template (TXID)
  const additionalData = formatEmvField("62", formatEmvField("05", txid));

  // 63: CRC16 (ID "63" + tamanho "04" + 4 caracteres hex)
  const basePayload = `${pfi}${mai}${mcc}${currency}${amountField}${country}${merchantName}${merchantCity}${additionalData}6304`;
  const crc = computeCRC16(basePayload);

  return `${basePayload}${crc}`;
}

// Gera URL de imagem do QR Code (API pública rápida + fallback SVG)
export function getPixQrCodeUrl(brcode: string, size = 240): string {
  if (!brcode) return "";
  return `https://api.qrserver.com/v1/create-qr-code/?size=${size}x${size}&margin=8&data=${encodeURIComponent(brcode)}`;
}

// Configuração local/nuvem da chave PIX e titular
export interface PixConfig {
  pixKey: string;
  merchantName: string;
  merchantCity: string;
}

export interface PixSettingsInput {
  pix_key?: string | null;
  pix_merchant_name?: string | null;
  pix_merchant_city?: string | null;
  whatsapp_number?: string | null;
  site_media?: { pix?: Partial<PixConfig> | null } | null;
}

const PIX_STORAGE_KEY = "capricho_pix_config_v1";

export function getPixConfig(settings?: PixSettingsInput | null): PixConfig {
  if (settings?.pix_key) {
    return {
      pixKey: String(settings.pix_key),
      merchantName: String(settings.pix_merchant_name || "CAPRICHO PIZZARIA"),
      merchantCity: String(settings.pix_merchant_city || "CARAGUATATUBA"),
    };
  }

  const cloudPix = settings?.site_media?.pix;
  if (cloudPix?.pixKey && String(cloudPix.pixKey).trim()) {
    return {
      pixKey: String(cloudPix.pixKey).trim(),
      merchantName: String(cloudPix.merchantName || "CAPRICHO PIZZARIA"),
      merchantCity: String(cloudPix.merchantCity || "CARAGUATATUBA"),
    };
  }

  if (typeof window !== "undefined") {
    try {
      const raw = localStorage.getItem(PIX_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed.pixKey) return parsed;
      }
    } catch {
      // ignora
    }
  }

  // Usa o WhatsApp da loja como chave PIX padrão caso ainda não tenha outra definida
  const fallbackKey = settings?.whatsapp_number || "12997739886";
  return {
    pixKey: fallbackKey,
    merchantName: "CAPRICHO PIZZARIA",
    merchantCity: "CARAGUATATUBA",
  };
}

export function savePixConfig(config: PixConfig): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(PIX_STORAGE_KEY, JSON.stringify(config));
    window.dispatchEvent(new CustomEvent("capricho_pix_updated"));
  } catch {
    // ignora
  }
}
