import type { Metadata } from "next";
import { getI18n } from "@/lib/locale";
import { getAirRates } from "@/lib/air-rates-server";
import { PageTransition } from "@/components/page-transition";
import { CargoPageHeader } from "../_cargo/page-header";
import { AirInfo } from "../_cargo/air-info";
import { CargoSteps } from "../_cargo/steps";
import { AirForm } from "../_cargo/air-form";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return {
    title: t.cargo.air.title,
    description: t.cargo.air.metaDescription,
    alternates: { languages: { sw: "/sw/air-cargo", en: "/en/air-cargo" } },
  };
}

/** Air Cargo: rates and the next flight, then the quote form. */
export default async function AirCargoPage() {
  const [{ locale, t }, rates] = await Promise.all([getI18n(), getAirRates()]);
  return (
    <PageTransition>
      <CargoPageHeader locale={locale} t={t} title={t.cargo.air.title} intro={t.cargo.air.intro} />
      <div className="mx-auto grid max-w-5xl gap-6 px-4 py-6 sm:py-8 lg:grid-cols-[1fr_19rem] lg:items-start">
        <aside className="lg:sticky lg:top-4 lg:order-2">
          <AirInfo rates={rates} locale={locale} t={t} />
        </aside>
        <div className="lg:order-1">
          <h2 id="quote" className="mb-4 scroll-mt-4 text-xl font-extrabold text-ink">{t.cargo.air.formTitle}</h2>
          <AirForm locale={locale} t={t.cargo} rates={rates} />
        </div>
      </div>
      <CargoSteps t={t} />
    </PageTransition>
  );
}
