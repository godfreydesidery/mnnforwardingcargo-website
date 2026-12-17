import type { MetadataRoute } from "next";
import { locales } from "@/lib/i18n";
import { site } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = ["", "/air-cargo", "/sea-cargo", "/contact"];

  // Each page in both languages, each pointing to its translation.
  return paths.flatMap((path) => {
    const languages = Object.fromEntries(locales.map((l) => [l, `${site.url}/${l}${path}`]));
    return locales.map((l) => ({ url: `${site.url}/${l}${path}`, alternates: { languages } }));
  });
}
