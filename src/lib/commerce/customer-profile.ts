export const CUSTOMER_PROFILE_STORAGE_KEY = "capricho_customer_profile_v1";

export interface SavedCustomerProfile {
  deliveryType: "delivery" | "pickup";
  customerName: string;
  customerPhone: string;
  cep: string;
  street: string;
  number: string;
  complement: string;
  reference: string;
  neighborhoodId: string;
}

export function hasSavedCustomerData(
  profile: Partial<SavedCustomerProfile> | null | undefined,
): boolean {
  if (!profile) return false;
  return Boolean(
    profile.customerName?.trim() ||
    profile.customerPhone?.trim() ||
    profile.cep?.trim() ||
    profile.street?.trim() ||
    profile.number?.trim() ||
    profile.complement?.trim() ||
    profile.reference?.trim() ||
    profile.neighborhoodId?.trim(),
  );
}

export function loadCustomerProfile(): Partial<SavedCustomerProfile> | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(CUSTOMER_PROFILE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SavedCustomerProfile> | null;
    if (!parsed || typeof parsed !== "object") return null;
    return {
      deliveryType: parsed.deliveryType === "pickup" ? "pickup" : "delivery",
      customerName: typeof parsed.customerName === "string" ? parsed.customerName : "",
      customerPhone: typeof parsed.customerPhone === "string" ? parsed.customerPhone : "",
      cep: typeof parsed.cep === "string" ? parsed.cep : "",
      street: typeof parsed.street === "string" ? parsed.street : "",
      number: typeof parsed.number === "string" ? parsed.number : "",
      complement: typeof parsed.complement === "string" ? parsed.complement : "",
      reference: typeof parsed.reference === "string" ? parsed.reference : "",
      neighborhoodId: typeof parsed.neighborhoodId === "string" ? parsed.neighborhoodId : "",
    };
  } catch {
    return null;
  }
}

export function saveCustomerProfile(profile: Partial<SavedCustomerProfile>): void {
  if (typeof window === "undefined") return;
  try {
    const payload: SavedCustomerProfile = {
      deliveryType: profile.deliveryType === "pickup" ? "pickup" : "delivery",
      customerName: profile.customerName ?? "",
      customerPhone: profile.customerPhone ?? "",
      cep: profile.cep ?? "",
      street: profile.street ?? "",
      number: profile.number ?? "",
      complement: profile.complement ?? "",
      reference: profile.reference ?? "",
      neighborhoodId: profile.neighborhoodId ?? "",
    };
    localStorage.setItem(CUSTOMER_PROFILE_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota/access errors
  }
}

export function clearCustomerProfile(): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(CUSTOMER_PROFILE_STORAGE_KEY);
  } catch {
    // Ignore storage access errors
  }
}
