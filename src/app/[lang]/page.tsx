import Link from "@/components/app-link";
import type { ReactNode } from "react";
import { getProducts } from "@/lib/catalog";
import { getI18n } from "@/lib/locale";
import type { Dictionary, Locale } from "@/lib/i18n";
import type { Product } from "@/lib/products";
import { mapLink, site, whatsappLink } from "@/lib/site";
import { PageTransition } from "@/components/page-transition";
import { EmptyShop, ProductGrid } from "@/components/product-card";
import { Steps } from "@/components/steps";
import { ArrowRightIcon, BagIcon, PinIcon, StoreIcon, TruckIcon, WhatsAppIcon } from "@/components/icons";

/** How many products of each kind the home page shows; the rest are behind "See all". */
const SHOWN = 8;

/**
 * Home: the Mkulima Shop and nothing else. Products by order come first (the "New sale"),
 * then the ones that are ready now. Cargo is left out on purpose: it is only in the menu.
 */
export default async function HomePage() {
  const [{ locale, t }, products] = await Promise.all([getI18n(), getProducts()]);
  const h = t.home;

  return (
    <PageTransition>
      {/* ---------- Hero ---------- */}
      <section className="relative overflow-hidden bg-navy-800 text-white">
        <StoreIcon className="absolute -right-10 top-1/2 hidden size-96 -translate-y-1/2 text-white/5 lg:block" />
        <div className="relative mx-auto max-w-7xl px-4 py-10 sm:py-14 lg:py-16">
          <p className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold">
            <StoreIcon className="size-3.5 text-leaf-500" /> {h.kicker}
          </p>
          <h1 className="mt-4 max-w-2xl text-3xl font-extrabold leading-tight sm:text-4xl lg:text-5xl">{h.title}</h1>
          <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-navy-100 sm:text-base">{h.intro}</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link href={`/${locale}/shop`} className="inline-flex items-center gap-2 bg-leaf-600 px-5 py-3 text-xs font-bold uppercase tracking-wide text-white hover:bg-leaf-700">
              <BagIcon className="size-4" /> {t.shop.ready.title}
            </Link>
            <Link href={`/${locale}/by-order`} className="inline-flex items-center gap-2 bg-white/15 px-5 py-3 text-xs font-bold uppercase tracking-wide text-white hover:bg-white/25">
              <TruckIcon className="size-4" /> {t.shop.order.title}
            </Link>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl space-y-12 px-4 py-10 lg:py-14">
        <Section id="by-order" badge={h.orderBadge} title={t.shop.order.title} intro={t.shop.order.intro} href={`/${locale}/by-order`}
          products={products.filter((p) => p.kind === "order")} empty={h.orderEmpty} locale={locale} t={t} />
        <Section id="shop" title={t.shop.ready.title} intro={t.shop.ready.intro} href={`/${locale}/shop`}
          products={products.filter((p) => p.kind === "ready")} empty={h.readyEmpty} locale={locale} t={t} />
        <Steps id="steps-title" title={h.stepsTitle} steps={h.steps} />
      </div>

      {/* ---------- Bottom banners ---------- */}
      <section className="mx-auto grid max-w-7xl gap-4 px-4 pb-14 md:grid-cols-2 lg:gap-6">
        <Banner className="bg-navy-800" icon={<WhatsAppIcon className="size-16" />} kicker={h.whatsappKicker} title={site.phoneDisplay} text={h.whatsappText}>
          <a href={whatsappLink(t.msg.question)} className="inline-flex items-center gap-2 bg-leaf-600 px-5 py-3 text-xs font-bold uppercase tracking-wide text-white hover:bg-leaf-700">
            <WhatsAppIcon className="size-4" /> {t.header.askOn}
          </a>
        </Banner>
        <Banner className="bg-leaf-700" icon={<PinIcon className="size-16" />} kicker={h.visitKicker} title={h.visitTitle} text={t.address}>
          <a href={mapLink(site.mapQuery, locale)} className="inline-flex items-center gap-2 bg-white/15 px-5 py-3 text-xs font-bold uppercase tracking-wide text-white hover:bg-white/25">
            <PinIcon className="size-4" /> {h.visitCta}
          </a>
        </Banner>
      </section>
    </PageTransition>
  );
}

/** One part of the shop: heading, then its newest products. */
function Section({
  id,
  badge,
  title,
  intro,
  href,
  products,
  empty,
  locale,
  t,
}: {
  id: string;
  badge?: string;
  title: string;
  intro: string;
  href: string;
  products: Product[];
  empty: string;
  locale: Locale;
  t: Dictionary;
}) {
  // Products that can be ordered now come first.
  const shown = [...products.filter((p) => p.available), ...products.filter((p) => !p.available)].slice(0, SHOWN);
  return (
    <section aria-labelledby={`${id}-title`}>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div>
          {badge && <p className="mb-2 inline-block rounded-full bg-leaf-600 px-3 py-1 text-xs font-bold uppercase tracking-wider text-white">{badge}</p>}
          <h2 id={`${id}-title`} className="text-2xl font-extrabold text-ink sm:text-3xl">{title}</h2>
          <p className="mt-1 max-w-2xl text-muted">{intro}</p>
        </div>
        {products.length > shown.length && (
          <Link href={href} className="inline-flex items-center gap-2 text-sm font-bold text-leaf-700 hover:underline">
            {t.home.seeAll} ({products.length}) <ArrowRightIcon />
          </Link>
        )}
      </div>
      {shown.length ? <ProductGrid products={shown} locale={locale} t={t} /> : <EmptyShop text={empty} t={t} />}
    </section>
  );
}

function Banner({
  className,
  icon,
  kicker,
  title,
  text,
  children,
}: {
  className: string;
  icon: ReactNode;
  kicker: string;
  title: string;
  text: string;
  children: ReactNode;
}) {
  return (
    <div className={`reveal relative flex min-h-64 flex-col justify-center gap-3 overflow-hidden p-7 text-white sm:p-8 ${className}`}>
      <span className="absolute -right-6 -top-6 text-white/10 [&>svg]:size-48">{icon}</span>
      <p className="relative text-sm font-medium text-white/80">{kicker}</p>
      <h2 className="relative text-2xl font-extrabold leading-tight text-leaf-100">{title}</h2>
      <p className="relative max-w-sm text-sm leading-relaxed text-white/80">{text}</p>
      <div className="relative mt-2">{children}</div>
    </div>
  );
}
