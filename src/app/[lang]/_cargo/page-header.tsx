import Link from "@/components/app-link";
import type { CargoMode } from "@/lib/cargo";
import type { Dictionary, Locale } from "@/lib/i18n";

/** Breadcrumb (Home / Air cargo / form), title and intro at the top of the form pages. */
export function CargoPageHeader({
  locale,
  t,
  mode,
  title,
  intro,
}: {
  locale: Locale;
  t: Dictionary;
  mode: CargoMode;
  title: string;
  intro: string;
}) {
  return (
    <div className="border-b border-line bg-white">
      <div className="mx-auto max-w-3xl px-4 py-6 sm:py-8">
        <nav aria-label={t.breadcrumb} className="text-sm text-muted">
          <Link href={`/${locale}`} className="hover:text-leaf-700">{t.nav.home}</Link> <span aria-hidden="true">/</span>{" "}
          <Link href={`/${locale}#${mode}`} className="hover:text-leaf-700">{t.nav[mode]}</Link> <span aria-hidden="true">/</span>{" "}
          {title}
        </nav>
        <p className="mt-3 text-xs font-bold uppercase tracking-wider text-leaf-600">{t.cargo.hub.kicker}</p>
        <h1 className="mt-1 text-2xl font-extrabold text-ink sm:text-3xl">{title}</h1>
        <p className="mt-2 max-w-2xl text-muted">{intro}</p>
      </div>
    </div>
  );
}
