import type { OrderItem, OrderStatus } from "@/lib/orders";

export interface MenuCatalogItem {
  id: string;
  name: string;
  category: string;
  broto?: number | null;
  grande?: number | null;
  price?: number | null;
}

export type ShowToastFn = (
  title: string,
  message?: string,
  type?: "success" | "info" | "warning",
) => void;

export interface ConfirmActionConfig {
  isOpen: boolean;
  title: string;
  description: string;
  confirmText: string;
  cancelText?: string;
  variant: "danger" | "warning";
  onConfirm: () => void;
}

export const STATUS_CONFIG: Record<
  OrderStatus,
  { label: string; badge: string; border: string; bg: string; dot: string; text: string }
> = {
  recebido: {
    label: "Recebido (Novo)",
    badge: "bg-amber-500/20 text-amber-400 border-amber-500/40",
    border: "border-amber-500/50",
    bg: "bg-amber-950/20",
    dot: "bg-amber-400 animate-ping",
    text: "text-amber-400",
  },
  preparando: {
    label: "Em Preparo (Cozinha)",
    badge: "bg-blue-500/20 text-blue-400 border-blue-500/40",
    border: "border-blue-500/50",
    bg: "bg-blue-950/20",
    dot: "bg-blue-400 animate-pulse",
    text: "text-blue-400",
  },
  pronto: {
    label: "Pronto (Ag. Motoboy)",
    badge: "bg-cyan-500/20 text-cyan-300 border-cyan-500/40",
    border: "border-cyan-500/50",
    bg: "bg-cyan-950/20",
    dot: "bg-cyan-400 animate-bounce",
    text: "text-cyan-400",
  },
  em_entrega: {
    label: "Saiu para Entrega",
    badge: "bg-purple-500/20 text-purple-400 border-purple-500/40",
    border: "border-purple-500/50",
    bg: "bg-purple-950/20",
    dot: "bg-purple-400",
    text: "text-purple-400",
  },
  entregue: {
    label: "Entregue / Concluído",
    badge: "bg-emerald-500/20 text-emerald-400 border-emerald-500/40",
    border: "border-emerald-500/40",
    bg: "bg-emerald-950/10",
    dot: "bg-emerald-400",
    text: "text-emerald-400",
  },
  cancelado: {
    label: "Cancelado",
    badge: "bg-rose-500/20 text-rose-400 border-rose-500/40",
    border: "border-rose-500/40",
    bg: "bg-rose-950/10",
    dot: "bg-rose-400",
    text: "text-rose-400",
  },
};

export const CATEGORIES_META: Record<
  string,
  { label: string; icon: string; badge: string; color: string }
> = {
  salgadas: {
    label: "Pizzas Salgadas",
    icon: "🍕",
    badge: "bg-red-500/15 text-red-400 border-red-500/30",
    color: "text-red-400",
  },
  doces: {
    label: "Pizzas Doces",
    icon: "🍫",
    badge: "bg-amber-500/15 text-amber-400 border-amber-500/30",
    color: "text-amber-400",
  },
  bebidas: {
    label: "Bebidas",
    icon: "🥤",
    badge: "bg-blue-500/15 text-blue-400 border-blue-500/30",
    color: "text-blue-400",
  },
  combos: {
    label: "Combos & Promoções",
    icon: "🎁",
    badge: "bg-purple-500/15 text-purple-400 border-purple-500/30",
    color: "text-purple-400",
  },
  promocoes: {
    label: "Promoções",
    icon: "🏷️",
    badge: "bg-orange-500/15 text-orange-400 border-orange-500/30",
    color: "text-orange-400",
  },
  outros: {
    label: "Outros Produtos",
    icon: "📦",
    badge: "bg-gray-500/15 text-gray-300 border-gray-500/30",
    color: "text-gray-300",
  },
};

export function getCategoryMeta(catKey: string) {
  return (
    CATEGORIES_META[catKey] || {
      label: catKey.charAt(0).toUpperCase() + catKey.slice(1),
      icon: "📦",
      badge: "bg-gray-500/15 text-gray-300 border-gray-500/30",
      color: "text-gray-300",
    }
  );
}

export function formatElapsedTime(isoDate: string): string {
  const diffMinutes = Math.floor((Date.now() - new Date(isoDate).getTime()) / (1000 * 60));
  if (diffMinutes < 1) return "Agora mesmo";
  if (diffMinutes === 1) return "Há 1 minuto";
  if (diffMinutes < 60) return `Há ${diffMinutes} min`;
  const hours = Math.floor(diffMinutes / 60);
  const restMinutes = diffMinutes % 60;
  return `Há ${hours}h ${restMinutes > 0 ? restMinutes + "m" : ""}`;
}

export function getOrderSlaBadge(isoDate: string, status: OrderStatus) {
  const diffMinutes = Math.max(
    0,
    Math.floor((Date.now() - new Date(isoDate).getTime()) / (1000 * 60)),
  );
  if (status === "entregue" || status === "cancelado" || diffMinutes > 720) {
    return {
      minutes: diffMinutes,
      label: formatElapsedTime(isoDate),
      badgeClass: "text-gray-400 bg-gray-800/70 border-gray-700",
      isLate: false,
    };
  }
  if (diffMinutes <= 20) {
    return {
      minutes: diffMinutes,
      label: `${diffMinutes} min • No Prazo`,
      badgeClass: "text-emerald-300 bg-emerald-500/15 border-emerald-500/30",
      isLate: false,
    };
  }
  if (diffMinutes <= 35) {
    return {
      minutes: diffMinutes,
      label: `${diffMinutes} min • Atenção`,
      badgeClass: "text-amber-300 bg-amber-500/15 border-amber-500/30",
      isLate: false,
    };
  }
  return {
    minutes: diffMinutes,
    label: `${diffMinutes} min • ATRASANDO`,
    badgeClass: "text-rose-200 bg-rose-600/30 border-rose-500/60 animate-pulse font-bold",
    isLate: true,
  };
}

export function calcOrderTotal(
  subtotal: number,
  deliveryType: "delivery" | "pickup",
  deliveryFee: number,
  discount?: number,
): number {
  return Math.max(0, subtotal - (discount || 0)) + (deliveryType === "delivery" ? deliveryFee : 0);
}

export function groupOrderItemsByCategory(items: OrderItem[]) {
  const groups: Record<string, { item: OrderItem; index: number }[]> = {};
  items.forEach((item, index) => {
    const cat = item.category || "salgadas";
    if (!groups[cat]) groups[cat] = [];
    groups[cat].push({ item, index });
  });
  return groups;
}

/**
 * Preço do cardápio para o tamanho pedido. Produto sem broto/grande (bebida, combo, promoção) é
 * tamanho único com o preço dele — antes caía num "60,00" fixo.
 */
export function catalogPrice(
  prod: MenuCatalogItem,
  size?: string,
): { size: "broto" | "grande" | "unica"; price: number } {
  if (prod.category === "bebidas" || (prod.broto == null && prod.grande == null)) {
    return { size: "unica", price: prod.price ?? 0 };
  }
  const s = size === "broto" ? "broto" : "grande";
  return { size: s, price: (s === "broto" ? prod.broto : prod.grande) ?? prod.price ?? 0 };
}

export function updateItemCategory(
  items: OrderItem[],
  index: number,
  newCat: string,
  menuCatalog: MenuCatalogItem[],
): OrderItem[] {
  const next = [...items];
  const firstProd = menuCatalog.find((p) => p.category === newCat);
  const it = next[index];
  if (firstProd) {
    const { size, price } = catalogPrice(firstProd, it.size);
    next[index] = {
      ...it,
      category: newCat,
      name: firstProd.name,
      size,
      price,
    };
  } else {
    next[index] = { ...it, category: newCat };
  }
  return next;
}

export function updateItemProduct(
  items: OrderItem[],
  index: number,
  newProdName: string,
  menuCatalog: MenuCatalogItem[],
): OrderItem[] {
  const next = [...items];
  const prod = menuCatalog.find((p) => p.name === newProdName);
  const it = next[index];
  if (prod) {
    const { size, price } = catalogPrice(prod, it.size);
    next[index] = {
      ...it,
      name: prod.name,
      category: prod.category,
      size,
      price,
    };
  } else {
    next[index] = { ...it, name: newProdName };
  }
  return next;
}

export function updateItemSize(
  items: OrderItem[],
  index: number,
  newSize: "grande" | "broto" | "unica",
  menuCatalog: MenuCatalogItem[],
): OrderItem[] {
  const next = [...items];
  const it = next[index];
  const prod = menuCatalog.find((p) => p.name === it.name);
  let price = it.price;
  if (prod) {
    if (newSize === "broto") price = prod.broto ?? price;
    else if (newSize === "grande") price = prod.grande ?? price;
    else if (newSize === "unica") price = prod.price ?? price;
  }
  next[index] = { ...it, size: newSize, price };
  return next;
}

export function updateItemPrice(items: OrderItem[], index: number, price: number): OrderItem[] {
  const next = [...items];
  next[index] = { ...next[index], price };
  return next;
}

export function updateItemQty(items: OrderItem[], index: number, qty: number): OrderItem[] {
  const next = [...items];
  next[index] = { ...next[index], qty: Math.max(1, qty) };
  return next;
}

export function removeItemAt(items: OrderItem[], index: number): OrderItem[] {
  return items.filter((_, i) => i !== index);
}
