import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

import type { Addon } from "@/data/queries";

export type CartSize = "broto" | "grande" | "unica";

export type CartItem = {
  id: string; // Geraremos um ID único baseado nas propriedades para facilitar a remoção
  slug: string;
  name: string;
  size: CartSize;
  price: number;
  qty: number;
  category?: string;
  adicionais?: Addon[];
  obs?: string;
};

type CartContextValue = {
  items: CartItem[];
  add: (item: Omit<CartItem, "qty" | "id">, qty?: number) => void;
  remove: (id: string) => void;
  setQty: (id: string, qty: number) => void;
  clear: () => void;
  count: number;
  total: number;
};

const CartContext = createContext<CartContextValue | null>(null);

/** Agrupa só itens idênticos: o nome leva a borda, o preço pega qualquer outra diferença. */
// eslint-disable-next-line react-refresh/only-export-components
export function cartLineId(item: Omit<CartItem, "qty" | "id">): string {
  return `${item.slug}-${item.size}-${item.name}-${item.price}-${item.obs || ""}-${item.adicionais?.map((a) => a.name).join(",") || ""}`;
}
const STORAGE_KEY = "capricho-cart-v1";

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) setItems(JSON.parse(raw));
    } catch {
      // ignora erro de leitura no localStorage
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // ignora erro de escrita no localStorage
    }
  }, [items, hydrated]);

  const add: CartContextValue["add"] = (item, qty = 1) => {
    const id = cartLineId(item);

    setItems((prev) => {
      const idx = prev.findIndex((i) => i.id === id);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = { ...copy[idx], qty: copy[idx].qty + qty };
        return copy;
      }
      return [...prev, { ...item, id, qty }];
    });
  };

  const remove: CartContextValue["remove"] = (id) =>
    setItems((prev) => prev.filter((i) => i.id !== id));

  const setQty: CartContextValue["setQty"] = (id, qty) =>
    setItems((prev) => prev.map((i) => (i.id === id ? { ...i, qty } : i)).filter((i) => i.qty > 0));

  const clear = () => setItems([]);
  const count = items.reduce((n, i) => n + i.qty, 0);
  const total = items.reduce((s, i) => s + i.qty * i.price, 0);

  return (
    <CartContext.Provider value={{ items, add, remove, setQty, clear, count, total }}>
      {children}
    </CartContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}
