import type { Metadata } from "next";
import { getI18n } from "@/lib/locale";
import { PageTransition } from "@/components/page-transition";
import { cargoFormPath, type CargoKind, type CargoMode } from "@/lib/cargo";
import { CargoPageHeader } from "./page-header";
import { OrderForm } from "./order-form";
import { FreightForm } from "./freight-form";

// The four form pages (/air-cargo/order, /air-cargo/freight, /sea-cargo/order,
// /sea-cargo/freight) are the same page with a different mode and kind.

export async function cargoFormMetadata(mode: CargoMode, kind: CargoKind): Promise<Metadata> {
  const { t } = await getI18n();
  const text = t.cargo[mode][kind];
  const path = cargoFormPath(mode, kind);
  return {
    title: text.title,
    description: text.metaDescription,
    alternates: { languages: { sw: `/sw${path}`, en: `/en${path}` } },
  };
}

export async function CargoFormPage({ mode, kind }: { mode: CargoMode; kind: CargoKind }) {
  const { locale, t } = await getI18n();
  const text = t.cargo[mode][kind];
  return (
    <PageTransition>
      <CargoPageHeader locale={locale} t={t} mode={mode} title={text.title} intro={text.intro} />
      <div className="mx-auto max-w-3xl px-4 py-6 sm:py-8">
        {kind === "order" ? (
          <OrderForm mode={mode} locale={locale} t={t.cargo} />
        ) : (
          <FreightForm mode={mode} locale={locale} t={t.cargo} />
        )}
      </div>
    </PageTransition>
  );
}
