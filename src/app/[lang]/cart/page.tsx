import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "@/components/app-link";
import { PageTransition } from "@/components/page-transition";
import { getProducts } from "@/lib/catalog";
import { getI18n } from "@/lib/locale";
import { canBuy, photoUrl } from "@/lib/products";
import { CartView, type CartProduct } from "./cart-view";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.cart.title, robots: { index: false } };
}

/** The cart (kept in the browser) and the checkout. Only products that can be paid for online are passed in. */
export default async function CartPage() {
  const [{ locale, t }, all] = await Promise.all([getI18n(), getProducts()]);
  const products: CartProduct[] = all.filter(canBuy).map((p) => ({
    id: p.id,
    slug: p.slug,
    name: p.name,
    kind: p.kind,
    price: p.price as number,
    old_price: p.old_price,
    unit: p.unit,
    weight_kg: p.weight_kg,
    image: p.images[0] ? photoUrl(p.images[0]) : null,
  }));

  return (
    <PageTransition>
      <div className="border-b border-line bg-white">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:py-8">
          <nav aria-label={t.breadcrumb} className="text-sm text-muted">
            <Link href={`/${locale}`} className="hover:text-leaf-700">{t.nav.home}</Link> <span aria-hidden="true">/</span> {t.cart.title}
          </nav>
          <p className="mt-3 text-xs font-bold uppercase tracking-wider text-leaf-600">{t.home.kicker}</p>
          <h1 className="mt-1 text-2xl font-extrabold text-ink sm:text-3xl">{t.cart.title}</h1>
        </div>
      </div>
      <div className="mx-auto max-w-7xl px-4 py-6 sm:py-8">
        {/* The view reads ?cancelled from the address, which is only known in the browser. */}
        <Suspense fallback={<p className="py-10 text-center text-muted" aria-busy="true">{t.cart.loading}</p>}>
          <CartView
            products={products}
            locale={locale}
            t={t.cart}
            form={t.cargo.form}
            titles={{ order: t.shop.order.title, ready: t.shop.ready.title }}
          />
        </Suspense>
      </div>
    </PageTransition>
  );
}
