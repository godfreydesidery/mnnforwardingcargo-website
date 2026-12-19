import type { Metadata } from "next";
import { getI18n } from "@/lib/locale";
import { ShopPage } from "../_shop/shop-page";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return {
    title: t.shop.order.title,
    description: t.shop.order.metaDescription,
    alternates: { languages: { sw: "/sw/by-order", en: "/en/by-order" } },
  };
}

export default function ByOrderPage() {
  return <ShopPage kind="order" />;
}
