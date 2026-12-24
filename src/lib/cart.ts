// The cart lives in the visitor's browser (localStorage): product ids and quantities only.
// Names, photos and prices always come from the live products, and the database prices
// the order again at checkout, so nothing stored here can change what is charged.
// Browser code only.

import { useSyncExternalStore } from "react";
import { cleanCartLines, MAX_LINES, MAX_QTY, type CartLine } from "./shop-orders";

const KEY = "mnn-cart";
const listeners = new Set<() => void>();
let cachedRaw: string | null | undefined;
let cached: CartLine[] = [];

function read(): CartLine[] {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(KEY);
  } catch {
    // Storage blocked (private mode in some browsers): an empty cart.
  }
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    try {
      cached = cleanCartLines(JSON.parse(raw ?? "[]"));
    } catch {
      cached = [];
    }
  }
  return cached;
}

function write(lines: CartLine[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(lines));
  } catch {
    // Nothing to do: the cart just won't be remembered.
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  // Keeps several open tabs in step.
  const onStorage = (event: StorageEvent) => {
    if (event.key === KEY) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

const clampQty = (qty: number) => Math.min(MAX_QTY, Math.max(1, Math.round(qty)));

/** The cart's lines, or null on the server and during the first render (the cart isn't known there). */
export function useCart(): CartLine[] | null {
  return useSyncExternalStore(subscribe, read, () => null);
}

export function addToCart(id: string, qty: number) {
  const lines = read();
  const existing = lines.find((line) => line.id === id);
  if (existing) {
    write(lines.map((line) => (line.id === id ? { id, qty: clampQty(line.qty + qty) } : line)));
  } else if (lines.length < MAX_LINES) {
    write([...lines, { id, qty: clampQty(qty) }]);
  }
}

export function setCartQty(id: string, qty: number) {
  write(read().map((line) => (line.id === id ? { id, qty: clampQty(qty) } : line)));
}

export function removeFromCart(ids: string[]) {
  write(read().filter((line) => !ids.includes(line.id)));
}

// Set when products that are no longer for sale were taken out of the cart, so the cart page can say so.
let tookOut = false;

/** Takes out products that are no longer for sale, and remembers to tell the visitor. */
export function takeOutUnavailable(ids: string[]) {
  if (ids.length === 0) return;
  tookOut = true;
  removeFromCart(ids);
}

/** True after takeOutUnavailable() removed something (until the page is reloaded). */
export function useTookOutUnavailable(): boolean {
  return useSyncExternalStore(subscribe, () => tookOut, () => false);
}

export function clearCart() {
  write([]);
}
