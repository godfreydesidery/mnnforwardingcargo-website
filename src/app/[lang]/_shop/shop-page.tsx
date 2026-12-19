import Link from "@/components/app-link";
import { getProducts } from "@/lib/catalog";
import { getI18n } from "@/lib/locale";
import type { ProductKind } from "@/lib/products";
import { PageTransition } from "@/components/page-transition";
import { EmptyShop, ProductGrid } from "@/components/product-card";

/** All the products of one kind: "Shop now" (ready) or "Products by order". */
export async function ShopPage({ kind }: { kind: ProductKind }) {
  const [{ locale, t }, all] = await Promise.all([getI18n(), getProducts()]);
  const products = all.filter((p) => p.kind === kind);
  const text = t.shop[kind];
  return (
    <PageTransition>
      <div className="border-b border-line bg-white">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:py-8">
          <nav aria-label={t.breadcrumb} className="text-sm text-muted">
            <Link href={`/${locale}`} className="hover:text-leaf-700">{t.nav.home}</Link> <span aria-hidden="true">/</span> {text.title}
          </nav>
          <p className="mt-3 text-xs font-bold uppercase tracking-wider text-leaf-600">{t.home.kicker}</p>
          <h1 className="mt-1 text-2xl font-extrabold text-ink sm:text-3xl">{text.title}</h1>
          <p className="mt-2 max-w-2xl text-muted">{text.intro}</p>
        </div>
      </div>
      <div className="mx-auto max-w-7xl px-4 py-6 sm:py-8">
        {products.length ? (
          <ProductGrid products={products} locale={locale} t={t} />
        ) : (
          <EmptyShop text={kind === "order" ? t.home.orderEmpty : t.home.readyEmpty} t={t} />
        )}
      </div>
    </PageTransition>
  );
}
