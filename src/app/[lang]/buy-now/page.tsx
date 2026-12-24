import type { Metadata } from "next";
import { getI18n } from "@/lib/locale";
import { ShopPage } from "../_shop/shop-page";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return {
    title: t.shop.ready.title,
    description: t.shop.ready.metaDescription,
    alternates: { languages: { sw: "/sw/buy-now", en: "/en/buy-now" } },
  };
}

export default function BuyNowPage() {
  return <ShopPage kind="ready" />;
}
