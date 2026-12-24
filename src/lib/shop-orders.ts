// Organic Farm Shop orders. Customers fill a cart (For Order and Buy Now products
// together), then pay by card on Stripe. The order is saved unpaid when the payment
// starts and marked paid once Stripe confirms it (src/lib/payments.ts).
// Older orders hold one product each and were paid by arrangement (payment_status "none").
// Used by the checkout, the emails and the admin panel.

import type { CargoStatus } from "./cargo";
import type { Currency, ProductKind } from "./products";

/** One product in an order, as it was when the order was placed. */
export type OrderItem = {
  product_id: string | null;
  name: string;
  kind: ProductKind;
  unit: string;
  /** Kg in one unit (e.g. a 10 kg box). */
  weight_kg: number | null;
  price: number | null;
  qty: number;
  total: number | null;
};

/** "none" = from before card payment; "unpaid" = payment started, not finished; "paid" = Stripe confirmed it. */
export type PaymentStatus = "none" | "unpaid" | "paid";

export type ShopOrder = {
  id: number;
  status: CargoStatus;
  currency: Currency;
  items: OrderItem[];
  total: number | null;
  /** Kg of For Order products, when they have a weight. */
  total_weight_kg: number | null;
  payment_status: PaymentStatus;
  paid_at: string | null;
  name: string;
  phone: string;
  email: string;
  locale: "en" | "sw";
  notes: string;
  admin_notes: string;
  created_at: string;
};

// product_id … price, qty: the columns of older one-product orders, folded into items by toShopOrder.
export const SHOP_ORDER_COLUMNS =
  "id, status, currency, items, total, total_weight_kg, payment_status, paid_at, product_id, product_name, kind, unit, price, qty, name, phone, email, locale, notes, admin_notes, created_at";

const num = (value: unknown) => (value == null ? null : Number(value));

/** A database row (numeric columns may arrive as text). Older one-product orders get that product as their only item. */
export function toShopOrder(row: Record<string, unknown>): ShopOrder {
  let items = Array.isArray(row.items)
    ? (row.items as Record<string, unknown>[]).map((i) => ({
        product_id: (i.product_id as string | null) ?? null,
        name: String(i.name ?? ""),
        kind: i.kind === "order" ? "order" : "ready",
        unit: String(i.unit ?? ""),
        weight_kg: num(i.weight_kg),
        price: num(i.price),
        qty: Number(i.qty),
        total: num(i.total),
      }) satisfies OrderItem)
    : [];
  if (items.length === 0 && row.product_name) {
    items = [
      {
        product_id: (row.product_id as string | null) ?? null,
        name: String(row.product_name),
        kind: row.kind === "order" ? "order" : "ready",
        unit: String(row.unit ?? ""),
        weight_kg: null,
        price: num(row.price),
        qty: Number(row.qty),
        total: num(row.total),
      },
    ];
  }
  return {
    id: Number(row.id),
    status: (row.status as CargoStatus) ?? "new",
    currency: row.currency === "TZS" ? "TZS" : "GBP",
    items,
    total: num(row.total),
    total_weight_kg: num(row.total_weight_kg),
    payment_status: (row.payment_status as PaymentStatus) ?? "none",
    paid_at: (row.paid_at as string | null) ?? null,
    name: String(row.name ?? ""),
    phone: String(row.phone ?? ""),
    email: String(row.email ?? ""),
    locale: row.locale === "sw" ? "sw" : "en",
    notes: String(row.notes ?? ""),
    admin_notes: String(row.admin_notes ?? ""),
    created_at: String(row.created_at ?? ""),
  };
}

/** "OF-1001" (Organic Farm Shop). Older orders were shown as "MS-1001": same number. */
export const orderReference = (id: number) => `OF-${id}`;

/** Turns "OF-1001", "MS-1001", "of1001" or "1001" into 1001 (for the admin search box). */
export function idFromOrderReference(text: string) {
  const match = text.trim().match(/^(?:(?:of|ms)[-\s]?)?(\d{1,15})$/i);
  return match ? Number(match[1]) : null;
}

/** "3 × Avocados, 10 kg box" style one-line summary, for lists and messages. */
export const itemsSummary = (items: OrderItem[]) => items.map((i) => `${i.qty} × ${i.name}`).join(", ");

export const MAX_QTY = 1000;
export const MAX_LINES = 50;

/** Each problem is a key into the checkout's error messages (t.cart.errors). */
export type CheckoutError = "name" | "phone" | "email" | "notes" | "cart" | "unavailable" | "rateLimit" | "notConfigured" | "generic";

export type CartLine = { id: string; qty: number };

export type CheckoutSubmission = {
  items: CartLine[];
  name: string;
  phone: string;
  email: string;
  notes: string;
  locale: "en" | "sw";
};

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

/** Keeps only well-formed cart lines: known id shape, whole quantity 1–1000, each product once. */
export function cleanCartLines(value: unknown): CartLine[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  const lines: CartLine[] = [];
  for (const entry of value) {
    const id = typeof entry?.id === "string" ? entry.id : "";
    const qty = Number(entry?.qty);
    if (!UUID.test(id) || seen.has(id) || !Number.isInteger(qty) || qty < 1 || qty > MAX_QTY) continue;
    seen.add(id);
    lines.push({ id, qty });
  }
  return lines.slice(0, MAX_LINES);
}

const text = (value: unknown, max: number) => String(value ?? "").trim().slice(0, max);

/** Reads and checks a checkout. The database checks again and sets every price. */
export function checkCheckout(formData: FormData): { data: CheckoutSubmission } | { error: CheckoutError } {
  let raw: unknown;
  try {
    raw = JSON.parse(String(formData.get("items") ?? "[]"));
  } catch {
    return { error: "cart" };
  }
  const items = cleanCartLines(raw);
  const name = text(formData.get("name"), 120);
  const phone = text(formData.get("phone"), 30);
  const email = text(formData.get("email"), 200).toLowerCase();
  const notes = String(formData.get("notes") ?? "").trim();

  if (items.length === 0 || !Array.isArray(raw) || items.length !== raw.length) return { error: "cart" };
  if (name.length < 2) return { error: "name" };
  if (!/^\+?[\d\s()-]{7,20}$/.test(phone) || phone.replace(/\D/g, "").length < 7) return { error: "phone" };
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { error: "email" };
  if (notes.length > 2000) return { error: "notes" };

  return { data: { items, name, phone, email, notes, locale: formData.get("locale") === "sw" ? "sw" : "en" } };
}
