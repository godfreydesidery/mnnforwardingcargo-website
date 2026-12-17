import { formatDay, formatDayTime, formatGbp } from "@/lib/air-rates";
import type { PublicAirRates } from "@/lib/air-rates-server";
import type { Dictionary, Locale } from "@/lib/i18n";
import { PinIcon, PlaneIcon } from "@/components/icons";

const box = "rounded-2xl border border-line bg-white p-4 sm:p-5";

/** Rates per kg, minimum weights, the next flight and the drop-off points (Air Cargo page). */
export function AirInfo({ rates, locale, t }: { rates: PublicAirRates; locale: Locale; t: Dictionary }) {
  const a = t.cargo.air;
  const rateCards = [
    { label: a.rateDar, value: rates.rate_dar },
    { label: a.rateZanzibar, value: rates.rate_zanzibar },
    { label: a.rateExpress, value: rates.rate_express, note: a.expressNote },
  ];
  const kg = (n: number) => `${n} kg`;

  return (
    <div className="space-y-4">
      <section className={box} aria-labelledby="rates-title">
        <h2 id="rates-title" className="font-bold text-ink">{a.ratesTitle}</h2>
        <ul className="mt-3 space-y-2">
          {rateCards.map((r) => (
            <li key={r.label} className="flex items-baseline justify-between gap-3 rounded-xl bg-leaf-50 px-3 py-2.5">
              <span>
                <span className="block font-semibold text-ink">{r.label}</span>
                {r.note && <span className="block text-xs text-muted">{r.note}</span>}
              </span>
              <span className="shrink-0 text-right">
                <span className="text-xl font-extrabold text-leaf-700">{formatGbp(r.value)}</span>
                <span className="block text-[11px] text-muted">{a.perKg}</span>
              </span>
            </li>
          ))}
        </ul>
        <h3 className="mt-4 text-sm font-bold text-ink">{a.minimumsTitle}</h3>
        <dl className="mt-2 grid grid-cols-3 gap-2 text-center">
          {[
            [a.minUk, rates.min_uk],
            [a.minUsa, rates.min_usa],
            [a.minExpress, rates.min_express],
          ].map(([label, value]) => (
            <div key={label} className="rounded-lg bg-paper p-2">
              <dt className="text-[11px] leading-tight text-muted">{label}</dt>
              <dd className="font-bold text-ink">{kg(value as number)}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className={`${box} bg-navy-800 text-white`} aria-labelledby="flight-title">
        <h2 id="flight-title" className="flex items-center gap-2 font-bold">
          <PlaneIcon className="size-5 text-leaf-500" /> {rates.scheduleUpcoming ? a.scheduleTitle : a.weekly}
        </h2>
        {rates.scheduleUpcoming && (
          <dl className="mt-3 space-y-2 text-sm">
            {[
              [a.departure, rates.departure_date && formatDay(rates.departure_date, locale)],
              [a.arrival, rates.arrival_date && formatDay(rates.arrival_date, locale)],
              [a.closing, rates.closing_at && formatDayTime(rates.closing_at, locale)],
            ]
              .filter(([, value]) => value)
              .map(([label, value]) => (
                <div key={label as string} className="flex justify-between gap-3 border-b border-white/10 pb-2 last:border-0 last:pb-0">
                  <dt className="text-navy-100">{label}</dt>
                  <dd className="text-right font-bold text-leaf-100">{value}</dd>
                </div>
              ))}
          </dl>
        )}
        {rates.scheduleUpcoming && <p className="mt-3 text-xs text-navy-100">{a.weekly}</p>}
      </section>

      {rates.dropoff_points.length > 0 && (
        <section className={box} aria-labelledby="dropoff-title">
          <h2 id="dropoff-title" className="font-bold text-ink">{a.dropoffTitle}</h2>
          <p className="mt-1 text-sm text-muted">{a.dropoffText}</p>
          <ul className="mt-3 space-y-1.5">
            {rates.dropoff_points.map((p) => (
              <li key={p} className="flex items-center gap-2 text-sm font-semibold text-ink">
                <PinIcon className="size-4 shrink-0 text-leaf-600" /> {p}
              </li>
            ))}
          </ul>
        </section>
      )}

      <p className="rounded-xl bg-red-50 px-3 py-2.5 text-sm font-semibold text-red-800">{t.cargo.dangerous}</p>
    </div>
  );
}
