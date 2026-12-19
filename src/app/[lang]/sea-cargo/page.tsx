import type { Metadata } from "next";
import { getI18n } from "@/lib/locale";
import { PageTransition } from "@/components/page-transition";
import { CargoPageHeader } from "../_cargo/page-header";
import { CargoSteps } from "../_cargo/steps";
import { SeaForm } from "../_cargo/sea-form";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return {
    title: t.cargo.sea.title,
    description: t.cargo.sea.metaDescription,
    alternates: { languages: { sw: "/sw/sea-cargo", en: "/en/sea-cargo" } },
  };
}

/** Sea Cargo: the quote form for full containers or pallets. */
export default async function SeaCargoPage() {
  const { locale, t } = await getI18n();
  return (
    <PageTransition>
      <CargoPageHeader locale={locale} t={t} title={t.cargo.sea.title} intro={t.cargo.sea.intro} />
      <div className="mx-auto max-w-3xl px-4 py-6 sm:py-8">
        <SeaForm locale={locale} t={t.cargo} />
        <p className="mt-5 rounded-xl bg-red-50 px-3 py-2.5 text-sm font-semibold text-red-800">{t.cargo.dangerous}</p>
      </div>
      <CargoSteps t={t} />
    </PageTransition>
  );
}
