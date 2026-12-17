export const VALID_TABS = [
  "produtos",
  "categorias",
  "bairros",
  "complementos",
  "banners",
  "fotos",
  "cupom",
] as const;

export type TabKey = (typeof VALID_TABS)[number];

export interface AdminSearch {
  tab?: TabKey;
  novo?: "combo" | "promo";
}

export interface DeleteConfirmState {
  isOpen: boolean;
  title: string;
  description: string;
  onConfirm: () => void;
}

export function getErrorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (typeof error === "object" && error !== null && "message" in error) {
    return String((error as { message: unknown }).message);
  }
  return String(error);
}

export function slugifyText(value?: string): string | undefined {
  return value
    ?.normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
