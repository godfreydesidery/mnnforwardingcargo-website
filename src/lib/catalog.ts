import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { createPublicClient } from "./supabase/public";
import { isSupabaseConfigured } from "./supabase/env";
import { PRODUCT_COLUMNS, type Product } from "./products";

/** A database row; numeric columns may arrive as text. */
const num = (value: unknown) => (value == null ? null : Number(value));
export const toProduct = (row: Record<string, unknown>) =>
  ({ ...row, price: num(row.price), old_price: num(row.old_price), weight_kg: num(row.weight_kg) }) as Product;

/**
 * Every product shown on the website, newest first. Cached, and refreshed the moment
 * the admin saves (the admin actions call updateTag("mnn-products")). If the database
 * can't be read, the shop shows as empty for about a minute instead of crashing.
 */
export async function getProducts(): Promise<Product[]> {
  "use cache";
  cacheTag("mnn-products");
  if (!isSupabaseConfigured) {
    cacheLife("hours");
    return [];
  }
  const { data, error } = await createPublicClient()
    .from("mnn_products")
    .select(PRODUCT_COLUMNS)
    .eq("is_visible", true)
    .order("created_at", { ascending: false });
  if (error) {
    console.error(`Could not load products: ${error.message}`);
    cacheLife("minutes");
    return [];
  }
  cacheLife("hours");
  return data.map(toProduct);
}

export async function getProductBySlug(slug: string): Promise<Product | null> {
  return (await getProducts()).find((p) => p.slug === slug) ?? null;
}
