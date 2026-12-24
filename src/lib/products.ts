// Organic Farm Shop products: shared types, prices and photo links. Plain values only,
// so the website, the order form and the admin panel can all use them.

import { formatGbp } from "./air-rates";
import { supabaseUrl } from "./supabase/env";

/**
 * "ready" = Buy Now: products MNN already has here.
 * "order" = For Order: fresh produce that doesn't keep long (avocados etc.), flown in
 * when customers order it. Sold by weight, e.g. a 10 kg box; the price includes the flight.
 */
export type ProductKind = "ready" | "order";
export const PRODUCT_KINDS: ProductKind[] = ["ready", "order"];
/** English names, for the admin panel and MNN's emails. */
export const KIND_LABELS: Record<ProductKind, string> = { ready: "Buy Now", order: "For Order" };

/**
 * Card payments are in pounds only, so new products are always GBP. TZS is kept so
 * older products and orders still read correctly; such products can't go in the cart.
 */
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
  /** The price before the sale. Higher than price = on sale. */
  old_price: number | null;
  /** Kg in one unit (e.g. a 10 kg box). Required for For Order products. */
  weight_kg: number | null;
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
  "id, slug, name, kind, currency, price, old_price, weight_kg, unit, description, description_sw, images, available, is_visible, created_at";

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

/** True when the product shows a sale: an old price above the current one. */
export const onSale = (p: Pick<Product, "price" | "old_price">): p is typeof p & { price: number; old_price: number } =>
  p.price != null && p.old_price != null && p.old_price > p.price;

/** Whole percent off, e.g. 20. */
export const salePercent = (p: { price: number; old_price: number }) => Math.round((1 - p.price / p.old_price) * 100);

const kgFormat = new Intl.NumberFormat("en-GB", { maximumFractionDigits: 2 });

/** "10 kg", "2.5 kg". */
export const formatKg = (kg: number) => `${kgFormat.format(kg)} kg`;

/** Products that can go in the cart: available, with a price in pounds. */
export const canBuy = (p: Pick<Product, "available" | "price" | "currency">) => p.available && p.price != null && p.currency === "GBP";

/** Reads a weight typed by the owner, in kg: "10", "2.5". Null when it is not a weight. */
export function parseKg(raw: string): number | null {
  const value = raw.replace(/\s/g, "").replace(/kg$/i, "");
  if (!/^\d{1,5}(\.\d{1,2})?$/.test(value)) return null;
  const n = Number(value);
  return n > 0 ? n : null;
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
