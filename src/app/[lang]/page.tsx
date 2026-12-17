import Image from "next/image";
import Link from "@/components/app-link";
import type { ReactNode } from "react";
import { getI18n } from "@/lib/locale";
import { getAirRates } from "@/lib/air-rates-server";
import { formatGbp } from "@/lib/air-rates";
import { formatDay } from "@/lib/air-rates";
import { mapLink, site, whatsappLink } from "@/lib/site";
import { PageTransition } from "@/components/page-transition";
import { ArrowRightIcon, MailIcon, PinIcon, PlaneIcon, ShipIcon, StoreIcon, TruckIcon, WhatsAppIcon } from "@/components/icons";

/** Home: what MNN does, air and sea cargo, how it works, the Mkulima Shop, contact. */
export default async function HomePage() {
  const [{ locale, t }, rates] = await Promise.all([getI18n(), getAirRates()]);
  const h = t.home;
  const lowest = Math.min(rates.rate_dar, rates.rate_zanzibar);

  return (
    <PageTransition>
      {/* ---------- Hero ---------- */}
      <section className="relative overflow-hidden bg-navy-800 text-white">
        <div className="relative mx-auto grid max-w-7xl items-center gap-8 px-4 py-12 sm:py-16 lg:grid-cols-[1fr_22rem] lg:py-20">
          <div>
            <p className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold">
              <PinIcon className="size-3.5 text-leaf-500" /> {h.kicker}
            </p>
            <h1 className="mt-4 max-w-2xl text-3xl font-extrabold leading-tight sm:text-4xl lg:text-5xl">{h.title}</h1>
            <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-navy-100 sm:text-base">{h.intro}</p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href={`/${locale}/air-cargo`} className="inline-flex items-center gap-2 bg-leaf-600 px-5 py-3 text-xs font-bold uppercase tracking-wide text-white hover:bg-leaf-700">
                <PlaneIcon className="size-4" /> {h.airCta}
              </Link>
              <Link href={`/${locale}/sea-cargo`} className="inline-flex items-center gap-2 bg-white/15 px-5 py-3 text-xs font-bold uppercase tracking-wide text-white hover:bg-white/25">
                <ShipIcon className="size-4" /> {h.seaCta}
              </Link>
              <a href={whatsappLink(t.msg.quote)} className="inline-flex items-center gap-2 bg-white/15 px-5 py-3 text-xs font-bold uppercase tracking-wide text-white hover:bg-white/25">
                <WhatsAppIcon className="size-4" /> WhatsApp
              </a>
            </div>
          </div>
          <div className="mx-auto hidden w-full max-w-xs rounded-3xl bg-white p-6 shadow-2xl shadow-black/30 lg:block">
            <Image src="/logo.png" alt={site.name} width={640} height={549} priority className="h-auto w-full" />
          </div>
        </div>
      </section>

      {/* ---------- Service points ---------- */}
      <section className="border-b border-line bg-white">
        <ul className="reveal mx-auto grid max-w-7xl grid-cols-1 gap-6 px-4 py-8 sm:grid-cols-2 lg:grid-cols-4">
          {h.features.map(([title, text], i) => (
            <li key={title} className="flex items-start gap-4">
              <span className="shrink-0 text-leaf-600">
                {[<PlaneIcon key="p" className="size-9" />, <ShipIcon key="s" className="size-9" />, <TruckIcon key="t" className="size-9" />, <MailIcon key="m" className="size-9" />][i]}
              </span>
              <span>
                <span className="block font-semibold text-ink">{title}</span>
                <span className="mt-0.5 block text-sm leading-relaxed text-muted">{text}</span>
              </span>
            </li>
          ))}
        </ul>
      </section>

      {/* ---------- Air and sea ---------- */}
      <div id="services" className="mx-auto max-w-5xl scroll-mt-4 space-y-10 px-4 py-10 lg:py-14">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-leaf-600">{t.cargo.kicker}</p>
          <h2 className="mt-1 text-2xl font-extrabold text-ink sm:text-3xl">{h.servicesTitle}</h2>
          <p className="mt-2 max-w-2xl text-muted">{h.servicesIntro}</p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <ServiceCard
            id="air"
            href={`/${locale}/air-cargo`}
            icon={<PlaneIcon className="size-7" />}
            title={t.nav.air}
            text={h.airText}
            highlight={h.airFrom(formatGbp(lowest))}
            extra={
              rates.scheduleUpcoming && rates.departure_date
                ? `${t.cargo.air.scheduleTitle}: ${formatDay(rates.departure_date, locale)}`
                : t.cargo.air.weekly
            }
            cta={t.cargo.air.cta}
          />
          <ServiceCard
            id="sea"
            href={`/${locale}/sea-cargo`}
            icon={<ShipIcon className="size-7" />}
            title={t.nav.sea}
            text={h.seaText}
            highlight={h.seaFrom}
            cta={t.cargo.sea.cta}
          />
        </div>

        <section aria-labelledby="steps-title">
          <h2 id="steps-title" className="text-lg font-extrabold text-ink">{t.cargo.stepsTitle}</h2>
          <ol className="mt-4 grid gap-4 sm:grid-cols-3">
            {t.cargo.steps.map(([title, text], i) => (
              <li key={title} className="rounded-2xl border border-line bg-white p-4">
                <span className="grid size-8 place-items-center rounded-full bg-navy-700 text-sm font-bold text-white">{i + 1}</span>
                <h3 className="mt-3 font-bold text-ink">{title}</h3>
                <p className="mt-1 text-sm text-muted">{text}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* ---------- Mkulima Shop (the MTG website) ---------- */}
        <section aria-labelledby="shop-title" className="reveal flex flex-col gap-5 rounded-2xl border-2 border-leaf-500 bg-leaf-50 p-6 sm:flex-row sm:items-center sm:p-8">
          <span className="grid size-16 shrink-0 place-items-center rounded-2xl bg-white text-leaf-600">
            <StoreIcon className="size-9" />
          </span>
          <div className="flex-1">
            <p className="text-xs font-bold uppercase tracking-wider text-leaf-700">{t.shop.kicker}</p>
            <h2 id="shop-title" className="mt-0.5 text-2xl font-extrabold text-ink">{t.shop.title}</h2>
            <p className="mt-1 max-w-xl text-sm leading-relaxed text-muted">{t.shop.text}</p>
          </div>
          <a href={site.shopUrl} className="inline-flex shrink-0 items-center justify-center gap-2 bg-leaf-600 px-5 py-3 text-xs font-bold uppercase tracking-wide text-white hover:bg-leaf-700">
            {t.shop.cta} <ArrowRightIcon />
          </a>
        </section>
      </div>

      {/* ---------- Bottom banners ---------- */}
      <section className="mx-auto grid max-w-7xl gap-4 px-4 pb-14 md:grid-cols-3 lg:gap-6">
        <Banner className="bg-navy-800" icon={<WhatsAppIcon className="size-16" />} kicker={h.whatsappKicker} title={site.phoneDisplay} text={h.whatsappText}>
          <a href={whatsappLink(t.msg.quote)} className="inline-flex items-center gap-2 bg-leaf-600 px-5 py-3 text-xs font-bold uppercase tracking-wide text-white hover:bg-leaf-700">
            <WhatsAppIcon className="size-4" /> {t.header.askOn}
          </a>
        </Banner>
        <Banner className="bg-leaf-700" icon={<StoreIcon className="size-16" />} kicker={h.visitKicker} title={h.visitTitle} text={t.address}>
          <a href={mapLink(site.mapQuery, locale)} className="inline-flex items-center gap-2 bg-white/15 px-5 py-3 text-xs font-bold uppercase tracking-wide text-white hover:bg-white/25">
            <PinIcon className="size-4" /> {h.visitCta}
          </a>
        </Banner>
        <Banner className="bg-navy-700" icon={<PinIcon className="size-16" />} kicker={h.tzKicker} title={h.tzTitle} text={`${h.tzText} · ${site.tzPhoneDisplay}`}>
          <a href={`tel:${site.tzPhone}`} className="inline-flex items-center gap-2 bg-white/15 px-5 py-3 text-xs font-bold uppercase tracking-wide text-white hover:bg-white/25">
            {site.tzPhoneDisplay}
          </a>
        </Banner>
      </section>
    </PageTransition>
  );
}

function ServiceCard({
  id,
  href,
  icon,
  title,
  text,
  highlight,
  extra,
  cta,
}: {
  id: string;
  href: string;
  icon: ReactNode;
  title: string;
  text: string;
  highlight: string;
  extra?: string;
  cta: string;
}) {
  return (
    <Link
      id={id}
      href={href}
      className="group flex scroll-mt-4 flex-col rounded-2xl border border-line bg-white p-5 transition hover:border-leaf-500 hover:shadow-lg hover:shadow-navy-900/5 sm:p-6"
    >
      <span className="grid size-12 place-items-center rounded-xl bg-leaf-50 text-leaf-600">{icon}</span>
      <h3 className="mt-4 text-xl font-extrabold text-ink">{title}</h3>
      <p className="mt-1 text-sm leading-relaxed text-muted">{text}</p>
      <p className="mt-3 text-lg font-extrabold text-leaf-700">{highlight}</p>
      {extra && <p className="text-sm font-semibold text-navy-700">{extra}</p>}
      <span className="mt-5 inline-flex flex-1 items-end gap-2 text-sm font-bold text-leaf-700">
        {cta} <ArrowRightIcon className="mb-0.5 size-4 transition group-hover:translate-x-1" />
      </span>
    </Link>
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
