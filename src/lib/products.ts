// Mkulima Shop products: shared types, prices and photo links. Plain values only,
// so the website, the order form and the admin panel can all use them.

import { formatGbp } from "./air-rates";
import { supabaseUrl } from "./supabase/env";

/**
 * "ready" = in the online shop now (Shop now).
 * "order" = brought in when a customer orders it (Products by order): fruit and
 * other goods that don't keep long.
 */
export type ProductKind = "ready" | "order";
export const PRODUCT_KINDS: ProductKind[] = ["ready", "order"];
/** English names, for the admin panel and MNN's emails. */
export const KIND_LABELS: Record<ProductKind, string> = { ready: "Ready now", order: "By order" };

/** The owner picks the currency for each product. */
export type Currency = "GBP" | "TZS";
export const CURRENCIES: Currency[] = ["GBP", "TZS"];
export const CURRENCY_LABELS: Record<Currency, string> = { GBP: "£ (pounds)", TZS: "TSh (shillings)" };

export type Product = {
  id: string;
  slug: string;
  name: string;
  kind: ProductKind;
  currency: Currency;
  /** Empty = "Ask for the price". */
  price: number | null;
  /** What the price is for, e.g. "kg" or "box". May be empty. */
  unit: string;
  description: string;
  description_sw: string | null;
  images: string[];
  available: boolean;
  is_visible: boolean;
  created_at: string;
};

export const PRODUCT_COLUMNS =
  "id, slug, name, kind, currency, price, unit, description, description_sw, images, available, is_visible, created_at";

export const PRODUCT_PHOTO_BUCKET = "mnn-product-photos";

export const photoUrl = (path: string) => `${supabaseUrl}/storage/v1/object/public/${PRODUCT_PHOTO_BUCKET}/${path}`;

const tsh = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });

/** "£12.50" or "TSh 8,000". */
export const formatMoney = (value: number, currency: Currency) => (currency === "TZS" ? `TSh ${tsh.format(value)}` : formatGbp(value));

/** "TSh 8,000 / kg", or the "ask for the price" text (in the visitor's language) when there is no price. */
export function formatPrice(p: Pick<Product, "price" | "currency" | "unit">, askPrice: string) {
  if (p.price == null) return askPrice;
  return `${formatMoney(p.price, p.currency)}${p.unit ? ` / ${p.unit}` : ""}`;
}

/** The description in the visitor's language (English when there is no Swahili one). */
export const productDescription = (p: Pick<Product, "description" | "description_sw">, locale: "en" | "sw") =>
  (locale === "sw" && p.description_sw) || p.description;

/**
 * Reads a price typed by the owner: "8000", "8,000" or "12.50". Returns null when it
 * is not clearly a price (e.g. "12,50" or "8.000"), so it can't be saved 100 times too big or small.
 */
export function parsePrice(raw: string, currency: Currency): number | null {
  const value = raw.replace(/\s/g, "");
  if (!/^(\d+|\d{1,3}(,\d{3})+)(\.\d{1,2})?$/.test(value)) return null;
  const n = Number(value.replace(/,/g, ""));
  if (n <= 0 || n > 999_999_999) return null;
  if (currency === "TZS" && !Number.isInteger(n)) return null;
  return n;
}
