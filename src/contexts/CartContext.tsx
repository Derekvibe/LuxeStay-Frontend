'use client';

import React, { createContext, useCallback, useContext, useMemo, useState, useSyncExternalStore } from 'react';
import type { MenuItem } from '@/lib/types';

/**
 * Room-service cart. Only item ids and quantities are kept; the server
 * re-prices everything when the order is placed, so a tampered cart can't
 * change what the guest pays.
 */

export interface CartLine {
  item: Pick<MenuItem, 'id' | 'name' | 'price' | 'imageUrl'>;
  quantity: number;
}

interface CartValue {
  lines: CartLine[];
  count: number;
  subtotal: number;
  add: (item: CartLine['item']) => void;
  setQuantity: (id: string, quantity: number) => void;
  clear: () => void;
  open: boolean;
  setOpen: (open: boolean) => void;
}

const KEY = 'room-service-cart';
const MAX_QTY = 20;

const CartContext = createContext<CartValue | undefined>(undefined);

/*
 * The cart is kept in this browser tab (sessionStorage). It is read through a
 * small store so the server (which has no cart) and the browser agree while
 * the page loads, and the saved cart appears straight after.
 */
const EMPTY: CartLine[] = [];
const listeners = new Set<() => void>();
let current: CartLine[] | null = null;

function readCart(): CartLine[] {
  if (current) return current;
  try {
    const parsed = JSON.parse(sessionStorage.getItem(KEY) ?? '[]');
    current = Array.isArray(parsed) ? parsed : EMPTY;
  } catch {
    current = EMPTY;
  }
  return current;
}

function writeCart(next: CartLine[]) {
  current = next;
  try {
    sessionStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* storage may be unavailable (private mode) */
  }
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const lines = useSyncExternalStore(subscribe, readCart, () => EMPTY);
  const setLines = useCallback((update: (prev: CartLine[]) => CartLine[]) => writeCart(update(readCart())), []);
  const [open, setOpen] = useState(false);

  const add = useCallback((item: CartLine['item']) => {
    setLines((prev) => {
      const found = prev.find((l) => l.item.id === item.id);
      if (found) {
        return prev.map((l) =>
          l.item.id === item.id ? { ...l, quantity: Math.min(MAX_QTY, l.quantity + 1) } : l,
        );
      }
      return [...prev, { item, quantity: 1 }];
    });
  }, [setLines]);

  const setQuantity = useCallback((id: string, quantity: number) => {
    setLines((prev) =>
      quantity <= 0
        ? prev.filter((l) => l.item.id !== id)
        : prev.map((l) => (l.item.id === id ? { ...l, quantity: Math.min(MAX_QTY, quantity) } : l)),
    );
  }, [setLines]);

  const clear = useCallback(() => setLines(() => []), [setLines]);

  const value = useMemo<CartValue>(
    () => ({
      lines,
      count: lines.reduce((n, l) => n + l.quantity, 0),
      subtotal: lines.reduce((n, l) => n + l.quantity * l.item.price, 0),
      add,
      setQuantity,
      clear,
      open,
      setOpen,
    }),
    [lines, add, setQuantity, clear, open],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
};

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within a CartProvider');
  return ctx;
}
