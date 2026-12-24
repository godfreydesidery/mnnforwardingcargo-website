import type { MetadataRoute } from "next";
import { getProducts } from "@/lib/catalog";
import { locales } from "@/lib/i18n";
import { site } from "@/lib/site";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const products = await getProducts();
  const paths = ["", "/for-order", "/buy-now", "/cart", "/air-cargo", "/sea-cargo", "/contact", ...products.map((p) => `/products/${p.slug}`)];

  // Each page in both languages, each pointing to its translation.
  return paths.flatMap((path) => {
    const languages = Object.fromEntries(locales.map((l) => [l, `${site.url}/${l}${path}`]));
    return locales.map((l) => ({ url: `${site.url}/${l}${path}`, alternates: { languages } }));
  });
}
