import { Suspense } from "react";
import { Logo } from "./logo";
import { Disclosure } from "./disclosure";
import { LangSwitch, NavLinks, PlainLangSwitch, PlainNavLinks } from "./nav-links";
import { MenuIcon, PhoneIcon, WhatsAppIcon } from "./icons";
import { CartLink } from "./cart-link";
import { site, whatsappLink } from "@/lib/site";
import { getI18n } from "@/lib/locale";
import type { Locale } from "@/lib/i18n";

// Three rows:
//   1. orange announcement bar (message, call, language)
//   2. logo, the WhatsApp button and the cart
//   3. dark menu bar with the page links and the phone number
// On phones rows 2–3 collapse into logo + cart + menu button.
export async function SiteHeader() {
  const { locale, t } = await getI18n();
  const h = t.header;

  return (
    <header>
      {/* 1. Announcement bar */}
      <div className="bg-leaf-600 text-white">
        <div className="mx-auto flex h-10 max-w-7xl items-center justify-between gap-3 px-4 text-[13px]">
          <p className="truncate">
            <span className="hidden md:inline">{h.topMessage}</span>
            <a href={whatsappLink(t.msg.question)} className="inline-flex items-center gap-1.5 font-medium md:hidden">
              <WhatsAppIcon className="size-4" /> {site.phoneDisplay}
            </a>
          </p>
          <div className="flex shrink-0 items-center gap-4">
            <a href={`tel:${site.phone}`} className="hidden items-center gap-1.5 font-medium hover:underline md:inline-flex">
              <PhoneIcon className="size-4" /> {h.callUs}
            </a>
            <Suspense fallback={<PlainLangSwitch locale={locale} />}>
              <LangSwitch locale={locale} />
            </Suspense>
          </div>
        </div>
      </div>

      {/* 2. Logo and WhatsApp button */}
      <div className="bg-white">
        <div className="mx-auto flex max-w-7xl items-center gap-4 px-4 py-3 lg:py-4">
          <Logo href={`/${locale}`} label={t.logoLabel} />
          <a
            href={whatsappLink(t.msg.question)}
            className="ml-auto hidden items-center gap-3 rounded-lg border border-line px-4 py-2 hover:border-leaf-500 md:flex"
          >
            <span className="grid size-10 place-items-center rounded-full bg-leaf-50 text-leaf-600"><WhatsAppIcon /></span>
            <span className="leading-tight">
              <span className="block text-xs text-muted">{h.askOn}</span>
              <span className="block font-bold text-ink">{site.phoneDisplay}</span>
            </span>
          </a>
          <CartLink href={`/${locale}/cart`} label={h.cart} className="ml-auto md:ml-0" />
          <MobileMenu locale={locale} t={t} />
        </div>
      </div>

      {/* 3. Menu bar */}
      <div className="hidden bg-white md:block">
        <div className="mx-auto max-w-7xl px-4">
          <div className="flex h-[52px] items-stretch bg-navy-900">
            <nav className="flex items-stretch">
              <Suspense fallback={<PlainNavLinks locale={locale} labels={t.nav} variant="bar" />}>
                <NavLinks locale={locale} labels={t.nav} variant="bar" />
              </Suspense>
            </nav>
            <a href={`tel:${site.phone}`} className="ml-auto hidden items-center gap-2 px-5 text-sm text-white lg:flex">
              <PhoneIcon className="size-4 text-leaf-500" />
              {h.callUsOn} <span className="font-bold text-leaf-500">{site.phoneDisplay}</span>
            </a>
          </div>
        </div>
      </div>
    </header>
  );
}

function MobileMenu({ locale, t }: { locale: Locale; t: Awaited<ReturnType<typeof getI18n>>["t"] }) {
  return (
    <Disclosure
      className="md:hidden"
      summaryClassName="grid size-11 place-items-center rounded-lg border border-line text-ink"
      summary={<><MenuIcon className="size-6" /><span className="sr-only">{t.header.menu}</span></>}
      panelClassName="absolute inset-x-0 z-40 mt-3 max-h-[80vh] overflow-y-auto border-y border-line bg-white px-4 py-3 shadow-xl"
    >
      <nav className="grid gap-1">
        <Suspense fallback={<PlainNavLinks locale={locale} labels={t.nav} variant="menu" />}>
          <NavLinks locale={locale} labels={t.nav} variant="menu" />
        </Suspense>
      </nav>
      <a href={whatsappLink(t.msg.question)} className="mt-4 flex items-center justify-center gap-2 rounded-lg bg-leaf-600 py-3 font-semibold text-white">
        <WhatsAppIcon /> {t.header.askOn}
      </a>
    </Disclosure>
  );
}
