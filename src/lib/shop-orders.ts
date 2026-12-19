// Mkulima Shop orders: one product per order, sent from its page. No payment on the
// website: MNN confirms the order, the payment and the delivery with the customer.
// Used by the order form, its server action, the emails and the admin panel.

import type { CargoStatus } from "./cargo";
import type { Currency, ProductKind } from "./products";

export type ShopOrder = {
  id: number;
  status: CargoStatus;
  product_id: string | null;
  /** The product as it was when the order was sent. */
  product_name: string;
  kind: ProductKind;
  currency: Currency;
  unit: string;
  price: number | null;
  qty: number;
  total: number | null;
  name: string;
  phone: string;
  email: string;
  locale: "en" | "sw";
  notes: string;
  admin_notes: string;
  created_at: string;
};

export const SHOP_ORDER_COLUMNS =
  "id, status, product_id, product_name, kind, currency, unit, price, qty, total, name, phone, email, locale, notes, admin_notes, created_at";

/** A database row; numeric columns may arrive as text. */
export const toShopOrder = (row: Record<string, unknown>) =>
  ({
    ...row,
    price: row.price == null ? null : Number(row.price),
    total: row.total == null ? null : Number(row.total),
  }) as ShopOrder;

/** "MS-1001" (Mkulima Shop). */
export const orderReference = (id: number) => `MS-${id}`;

/** Turns "MS-1001", "ms1001" or "1001" into 1001 (for the admin search box). */
export function idFromOrderReference(text: string) {
  const match = text.trim().match(/^(?:ms[-\s]?)?(\d{1,15})$/i);
  return match ? Number(match[1]) : null;
}

export const MAX_QTY = 1000;

/** Each problem is a key into the form's error messages (t.order.errors). */
export type OrderError = "name" | "phone" | "email" | "qty" | "notes" | "unavailable" | "rateLimit" | "notConfigured" | "generic";

export type OrderSubmission = {
  productId: string;
  qty: number;
  name: string;
  phone: string;
  email: string;
  notes: string;
  locale: "en" | "sw";
};

const text = (value: unknown, max: number) => String(value ?? "").trim().slice(0, max);

/** Reads and checks a submitted order. The database checks again. */
export function checkOrder(formData: FormData): { data: OrderSubmission } | { error: OrderError } {
  const productId = String(formData.get("product_id") ?? "");
  const qty = Number(formData.get("qty"));
  const name = text(formData.get("name"), 120);
  const phone = text(formData.get("phone"), 30);
  const email = text(formData.get("email"), 200).toLowerCase();
  const notes = String(formData.get("notes") ?? "").trim();

  if (!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(productId)) return { error: "unavailable" };
  if (!Number.isInteger(qty) || qty < 1 || qty > MAX_QTY) return { error: "qty" };
  if (name.length < 2) return { error: "name" };
  if (!/^\+?[\d\s()-]{7,20}$/.test(phone) || phone.replace(/\D/g, "").length < 7) return { error: "phone" };
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { error: "email" };
  if (notes.length > 2000) return { error: "notes" };

  return { data: { productId, qty, name, phone, email, notes, locale: formData.get("locale") === "sw" ? "sw" : "en" } };
}
