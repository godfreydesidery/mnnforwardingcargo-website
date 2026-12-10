import type { MetadataRoute } from "next";
import { locales } from "@/lib/i18n";
import { site } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = ["", "/contact", "/air-cargo/order", "/air-cargo/freight", "/sea-cargo/order", "/sea-cargo/freight"];

  // Each page in both languages, each pointing to its translation.
  return paths.flatMap((path) => {
    const languages = Object.fromEntries(locales.map((l) => [l, `${site.url}/${l}${path}`]));
    return locales.map((l) => ({ url: `${site.url}/${l}${path}`, alternates: { languages } }));
  });
}
