import { createContext, use, useEffect, useState, type ReactNode } from 'react';
import { MAX_QUANTITY } from '../lib/commerce';

export type CartLine = { productId: number; quantity: number };

type CartValue = {
  lines: CartLine[];
  count: number;
  quantityOf: (productId: number) => number;
  add: (productId: number, quantity?: number, max?: number) => void;
  setQuantity: (productId: number, quantity: number) => void;
  remove: (productId: number) => void;
  /** Keep only these products (drops items that are no longer sold). */
  retain: (productIds: number[]) => void;
  clear: () => void;
};

const STORAGE_KEY = 'armora-cart';
const CartContext = createContext<CartValue | null>(null);

function readCart(): CartLine[] {
  try {
    const parsed: unknown = JSON.parse(
      localStorage.getItem(STORAGE_KEY) ?? '[]',
    );
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (line): line is CartLine =>
        Number.isInteger(line?.productId) &&
        Number.isInteger(line?.quantity) &&
        line.quantity > 0,
    );
  } catch {
    return [];
  }
}

const clamp = (quantity: number, max = MAX_QUANTITY) =>
  Math.max(0, Math.min(quantity, max, MAX_QUANTITY));

export function CartProvider({ children }: { children: ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>(readCart);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
    } catch {
      /* The cart still works for this visit without storage. */
    }
  }, [lines]);

  const setQuantity = (productId: number, quantity: number) =>
    setLines((current) => {
      const next = clamp(quantity);
      if (next === 0) return current.filter((l) => l.productId !== productId);
      return current.some((l) => l.productId === productId)
        ? current.map((l) =>
            l.productId === productId ? { ...l, quantity: next } : l,
          )
        : [...current, { productId, quantity: next }];
    });

  const value: CartValue = {
    lines,
    count: lines.reduce((sum, line) => sum + line.quantity, 0),
    quantityOf: (productId) =>
      lines.find((line) => line.productId === productId)?.quantity ?? 0,
    add: (productId, quantity = 1, max = MAX_QUANTITY) =>
      setLines((current) => {
        const existing = current.find((l) => l.productId === productId);
        const next = clamp((existing?.quantity ?? 0) + quantity, max);
        if (next === 0) return current;
        return existing
          ? current.map((l) =>
              l.productId === productId ? { ...l, quantity: next } : l,
            )
          : [...current, { productId, quantity: next }];
      }),
    setQuantity,
    remove: (productId) =>
      setLines((current) => current.filter((l) => l.productId !== productId)),
    retain: (productIds) =>
      setLines((current) => {
        const next = current.filter((l) => productIds.includes(l.productId));
        return next.length === current.length ? current : next;
      }),
    clear: () => setLines([]),
  };

  return <CartContext value={value}>{children}</CartContext>;
}

export function useCart() {
  const value = use(CartContext);
  if (!value) throw new Error('useCart must be used inside CartProvider');
  return value;
}
