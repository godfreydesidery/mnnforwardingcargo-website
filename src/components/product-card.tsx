import Image from "next/image";
import Link from "@/components/app-link";
import { StoreIcon, WhatsAppIcon } from "@/components/icons";
import type { Dictionary, Locale } from "@/lib/i18n";
import { formatKg, formatMoney, formatPrice, onSale, photoUrl, salePercent, type Product } from "@/lib/products";
import { whatsappLink } from "@/lib/site";

export function ProductCard({ product, locale, t }: { product: Product; locale: Locale; t: Dictionary }) {
  const photo = product.images[0];
  return (
    <Link
      href={`/${locale}/products/${product.slug}`}
      className="reveal group flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-white transition hover:border-leaf-500 hover:shadow-lg hover:shadow-navy-900/5"
    >
      <div className="relative grid aspect-square place-items-center overflow-hidden bg-white text-navy-100">
        {photo ? (
          <Image
            src={photoUrl(photo)}
            alt={product.name}
            fill
            sizes="(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw"
            className="object-cover transition duration-300 group-hover:scale-105"
          />
        ) : (
          <StoreIcon className="size-14" />
        )}
        <span
          className={`absolute left-2.5 top-2.5 rounded-full px-2.5 py-1 text-[11px] font-bold ${
            !product.available ? "bg-ink/80 text-white" : product.kind === "order" ? "bg-leaf-600 text-white" : "bg-navy-700 text-white"
          }`}
        >
          {!product.available ? t.product.unavailable : product.kind === "order" ? t.product.byOrder : t.product.ready}
        </span>
        {onSale(product) && (
          <span className="absolute right-2.5 top-2.5 rounded-full bg-red-600 px-2.5 py-1 text-[11px] font-bold text-white">
            {t.product.sale} −{salePercent(product)}%
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-1 p-3.5">
        <h3 className="line-clamp-2 text-[15px] font-semibold leading-snug text-ink group-hover:text-leaf-700">{product.name}</h3>
        <p className="mt-auto flex flex-wrap items-baseline gap-x-2">
          <span className="font-extrabold text-leaf-700">{formatPrice(product, t.product.askPrice)}</span>
          {onSale(product) && <s className="text-sm text-muted">{formatMoney(product.old_price, product.currency)}</s>}
        </p>
        {product.weight_kg != null && <p className="text-xs font-semibold text-muted">{formatKg(product.weight_kg)}</p>}
      </div>
    </Link>
  );
}

export function ProductGrid({ products, locale, t }: { products: Product[]; locale: Locale; t: Dictionary }) {
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
      {products.map((p) => (
        <li key={p.id}>
          <ProductCard product={p} locale={locale} t={t} />
        </li>
      ))}
    </ul>
  );
}

/** Shown instead of the grid while a part of the shop has no products. */
export function EmptyShop({ text, t }: { text: string; t: Dictionary }) {
  return (
    <div className="rounded-2xl border border-dashed border-line bg-white p-8 text-center">
      <p className="mx-auto max-w-md text-muted">{text}</p>
      <a href={whatsappLink(t.msg.question)} className="mt-4 inline-flex items-center gap-2 rounded-xl bg-leaf-600 px-5 py-3 text-sm font-bold text-white hover:bg-leaf-700">
        <WhatsAppIcon className="size-4" /> {t.header.askOn}
      </a>
    </div>
  );
}
