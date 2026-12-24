import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "@/components/app-link";
import { PageTransition } from "@/components/page-transition";
import { ProductGrid } from "@/components/product-card";
import { WhatsAppIcon } from "@/components/icons";
import { getProductBySlug, getProducts } from "@/lib/catalog";
import { getI18n } from "@/lib/locale";
import { canBuy, formatKg, formatMoney, formatPrice, onSale, photoUrl, productDescription, salePercent } from "@/lib/products";
import { site, whatsappLink } from "@/lib/site";
import { Gallery } from "./gallery";
import { AddToCart } from "./add-to-cart";

export async function generateMetadata(props: PageProps<"/[lang]/products/[slug]">): Promise<Metadata> {
  const [{ slug }, { locale, t }] = await Promise.all([props.params, getI18n()]);
  const product = await getProductBySlug(slug);
  if (!product) return { title: t.product.goneTitle };

  const description = `${formatPrice(product, t.product.askPrice)}. ${productDescription(product, locale)}`.slice(0, 160);
  return {
    title: product.name,
    description,
    alternates: {
      canonical: `/${locale}/products/${slug}`,
      languages: { sw: `/sw/products/${slug}`, en: `/en/products/${slug}` },
    },
    openGraph: {
      title: `${product.name} | Organic Farm Shop`,
      description,
      images: product.images[0] ? [{ url: photoUrl(product.images[0]), alt: product.name }] : undefined,
    },
  };
}

export default async function ProductPage(props: PageProps<"/[lang]/products/[slug]">) {
  const [{ slug }, { locale, t }, products] = await Promise.all([props.params, getI18n(), getProducts()]);
  const product = products.find((p) => p.slug === slug);
  if (!product) notFound();

  const p = t.product;
  const part = t.shop[product.kind];
  const price = formatPrice(product, p.askPrice);
  const description = productDescription(product, locale);
  const more = products.filter((other) => other.id !== product.id && other.kind === product.kind && other.available).slice(0, 4);
  const message = `${t.msg.product} ${product.name}${product.price != null ? ` (${price})` : ""}\n${site.url}/${locale}/products/${product.slug}`;

  return (
    <PageTransition>
      <div className="mx-auto max-w-7xl px-4 py-6 sm:py-10">
        <nav aria-label={t.breadcrumb} className="mb-5 flex flex-wrap items-center gap-1.5 text-sm text-muted">
          <Link href={`/${locale}`} className="hover:text-leaf-700">{t.nav.home}</Link>
          <span aria-hidden="true">/</span>
          <Link href={`/${locale}/${product.kind === "order" ? "for-order" : "buy-now"}`} className="hover:text-leaf-700">{part.title}</Link>
        </nav>

        <div className="grid gap-8 md:grid-cols-2 md:gap-12">
          <div>
            <Gallery images={product.images.map(photoUrl)} name={product.name} showPhotoLabel={p.showPhoto} />
            {description && (
              <section className="mt-6">
                <h2 className="mb-2 font-bold text-ink">{p.about}</h2>
                <p className="whitespace-pre-line leading-relaxed text-muted">{description}</p>
              </section>
            )}
          </div>

          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-leaf-600">{part.title}</p>
            <h1 className="mt-1 text-2xl font-extrabold text-ink sm:text-3xl">{product.name}</h1>
            <div className="mt-3 flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <p className="text-3xl font-extrabold text-leaf-700">{price}</p>
              {onSale(product) && (
                <>
                  <p className="text-lg text-muted"><span className="sr-only">{p.was} </span><s>{formatMoney(product.old_price, product.currency)}</s></p>
                  <span className="rounded-full bg-red-600 px-2.5 py-1 text-xs font-bold text-white">{p.sale} −{salePercent(product)}%</span>
                </>
              )}
            </div>
            {product.weight_kg != null && (
              <p className="mt-2 text-sm text-ink"><span className="text-muted">{p.weight}:</span> <strong>{formatKg(product.weight_kg)}</strong>{product.unit && ` / ${product.unit}`}</p>
            )}
            <p className={`mt-3 inline-block rounded-full px-3 py-1 text-sm font-semibold ${product.available ? "bg-leaf-50 text-leaf-700" : "bg-navy-50 text-muted"}`}>
              {!product.available ? p.unavailable : product.kind === "order" ? p.byOrder : p.ready}
            </p>
            {product.kind === "order" && <p className="mt-3 text-sm text-muted">{p.byOrderNote}</p>}
            {canBuy(product) && product.price != null && (
              <div className="mt-6">
                <AddToCart product={{ id: product.id, kind: product.kind, weight_kg: product.weight_kg, price: product.price }} locale={locale} t={t.cart} />
              </div>
            )}
            <div className="mt-5">
              <a href={whatsappLink(message)} className="inline-flex items-center justify-center gap-2 rounded-xl border-2 border-leaf-600 bg-white px-5 py-3 font-bold text-leaf-700 hover:bg-leaf-50">
                <WhatsAppIcon /> {p.whatsapp}
              </a>
            </div>
          </div>
        </div>

        {more.length > 0 && (
          <section className="mt-14">
            <h2 className="mb-4 text-xl font-extrabold text-ink">{p.more}</h2>
            <ProductGrid products={more} locale={locale} t={t} />
          </section>
        )}
      </div>
    </PageTransition>
  );
}
