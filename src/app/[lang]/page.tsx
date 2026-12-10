import Link from "@/components/app-link";
import type { ReactNode } from "react";
import { getI18n } from "@/lib/locale";
import { site, whatsappLink } from "@/lib/site";
import { cargoFormPath, type CargoKind, type CargoMode } from "@/lib/cargo";
import { PageTransition } from "@/components/page-transition";
import { ArrowRightIcon, BagIcon, MailIcon, PinIcon, PlaneIcon, ShipIcon, StoreIcon, WhatsAppIcon } from "@/components/icons";

const MODES: CargoMode[] = ["air", "sea"];
const KINDS: CargoKind[] = ["order", "freight"];

/** Home: what MNN does, then air and sea cargo, each with an order form and a freight form. */
export default async function HomePage() {
  const { locale, t } = await getI18n();
  const h = t.home;
  const hub = t.cargo.hub;

  return (
    <PageTransition>
      {/* ---------- Hero ---------- */}
      <section className="relative overflow-hidden bg-navy-800 text-white">
        <PlaneIcon className="pointer-events-none absolute -right-10 -top-6 size-72 -rotate-12 text-white/5 lg:size-96" />
        <ShipIcon className="pointer-events-none absolute -bottom-16 right-1/4 hidden size-72 text-white/5 lg:block" />
        <div className="relative mx-auto max-w-7xl px-4 py-12 sm:py-16 lg:py-20">
          <p className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold">
            <PinIcon className="size-3.5 text-leaf-500" /> {site.area}, Dar es Salaam
          </p>
          <h1 className="mt-4 max-w-2xl text-3xl font-extrabold leading-tight sm:text-4xl lg:text-5xl">{h.title}</h1>
          <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-navy-100 sm:text-base">{h.intro}</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <a href="#services" className="inline-flex items-center gap-2 bg-leaf-600 px-5 py-3 text-xs font-bold uppercase tracking-wide text-white hover:bg-leaf-700">
              {h.getQuote} <ArrowRightIcon />
            </a>
            <a href={whatsappLink(t.msg.quote)} className="inline-flex items-center gap-2 bg-white/15 px-5 py-3 text-xs font-bold uppercase tracking-wide text-white hover:bg-white/25">
              <WhatsAppIcon className="size-4" /> WhatsApp
            </a>
          </div>
        </div>
      </section>

      {/* ---------- Service points ---------- */}
      <section className="border-b border-line bg-white">
        <ul className="reveal mx-auto grid max-w-7xl grid-cols-1 gap-6 px-4 py-8 sm:grid-cols-2 lg:grid-cols-4">
          {h.features.map(([title, text], i) => (
            <li key={title} className="flex items-start gap-4">
              <span className="shrink-0 text-leaf-600">
                {[<PlaneIcon key="p" className="size-9" />, <ShipIcon key="s" className="size-9" />, <BagIcon key="b" className="size-9" />, <MailIcon key="m" className="size-9" />][i]}
              </span>
              <span>
                <span className="block font-semibold text-ink">{title}</span>
                <span className="mt-0.5 block text-sm leading-relaxed text-muted">{text}</span>
              </span>
            </li>
          ))}
        </ul>
      </section>

      {/* ---------- Air and sea: choose a form ---------- */}
      <div id="services" className="mx-auto max-w-5xl scroll-mt-4 space-y-10 px-4 py-10 lg:py-14">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-leaf-600">{hub.kicker}</p>
          <h2 className="mt-1 text-2xl font-extrabold text-ink sm:text-3xl">{hub.title}</h2>
          <p className="mt-2 max-w-2xl text-muted">{hub.intro}</p>
        </div>

        {MODES.map((mode) => {
          const ModeIcon = mode === "sea" ? ShipIcon : PlaneIcon;
          return (
            <section key={mode} id={mode} aria-labelledby={`${mode}-title`} className="scroll-mt-4">
              <div className="flex items-center gap-3">
                <span className="grid size-10 place-items-center rounded-full bg-navy-700 text-white">
                  <ModeIcon className="size-5" />
                </span>
                <div>
                  <h2 id={`${mode}-title`} className="text-xl font-extrabold text-ink">{hub[mode].title}</h2>
                  <p className="text-sm text-muted">{hub[mode].text}</p>
                </div>
              </div>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                {KINDS.map((kind) => {
                  const text = t.cargo[mode][kind];
                  return (
                    <Link
                      key={kind}
                      href={`/${locale}${cargoFormPath(mode, kind)}`}
                      className="group flex flex-col rounded-2xl border border-line bg-white p-5 transition hover:border-leaf-500 hover:shadow-lg hover:shadow-navy-900/5 sm:p-6"
                    >
                      <span className="grid size-12 place-items-center rounded-xl bg-leaf-50 text-leaf-600">
                        {kind === "order" ? <BagIcon className="size-7" /> : <ModeIcon className="size-7" />}
                      </span>
                      <h3 className="mt-4 text-lg font-extrabold text-ink">{text.title}</h3>
                      <p className="mt-1 flex-1 text-sm leading-relaxed text-muted">{text.text}</p>
                      <span className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-leaf-700">
                        {text.cta} <ArrowRightIcon className="size-4 transition group-hover:translate-x-1" />
                      </span>
                    </Link>
                  );
                })}
              </div>
            </section>
          );
        })}

        <section aria-labelledby="steps-title">
          <h2 id="steps-title" className="text-lg font-extrabold text-ink">{hub.stepsTitle}</h2>
          <ol className="mt-4 grid gap-4 sm:grid-cols-3">
            {hub.steps.map(([title, text], i) => (
              <li key={title} className="rounded-2xl border border-line bg-white p-4">
                <span className="grid size-8 place-items-center rounded-full bg-navy-700 text-sm font-bold text-white">{i + 1}</span>
                <h3 className="mt-3 font-bold text-ink">{title}</h3>
                <p className="mt-1 text-sm text-muted">{text}</p>
              </li>
            ))}
          </ol>
        </section>
      </div>

      {/* ---------- Bottom banners ---------- */}
      <section className="mx-auto grid max-w-7xl gap-4 px-4 pb-14 md:grid-cols-2 lg:gap-6">
        <Banner className="bg-navy-800" icon={<WhatsAppIcon className="size-16" />} kicker={h.whatsappKicker} title={site.phoneDisplay} text={h.whatsappText}>
          <a href={whatsappLink(t.msg.quote)} className="inline-flex items-center gap-2 bg-leaf-600 px-5 py-3 text-xs font-bold uppercase tracking-wide text-white hover:bg-leaf-700">
            <WhatsAppIcon className="size-4" /> {t.header.askOn}
          </a>
        </Banner>
        <Banner className="bg-leaf-700" icon={<StoreIcon className="size-16" />} kicker={h.visitKicker} title={h.visitTitle} text={t.address}>
          <a
            href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(site.mapQuery)}&hl=${locale}`}
            className="inline-flex items-center gap-2 bg-white/15 px-5 py-3 text-xs font-bold uppercase tracking-wide text-white hover:bg-white/25"
          >
            <PinIcon className="size-4" /> {h.visitCta}
          </a>
        </Banner>
      </section>
    </PageTransition>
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
    <div className={`reveal relative flex min-h-64 flex-col justify-center gap-3 overflow-hidden p-7 text-white sm:p-10 ${className}`}>
      <span className="absolute -right-6 -top-6 text-white/10 [&>svg]:size-48">{icon}</span>
      <p className="relative text-sm font-medium text-white/80">{kicker}</p>
      <h2 className="relative text-2xl font-extrabold leading-tight text-leaf-100 sm:text-3xl">{title}</h2>
      <p className="relative max-w-sm text-sm leading-relaxed text-white/80">{text}</p>
      <div className="relative mt-2">{children}</div>
    </div>
  );
}
