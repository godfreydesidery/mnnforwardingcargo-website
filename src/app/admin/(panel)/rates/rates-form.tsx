"use client";

import { useActionState } from "react";
import { Spinner } from "@/components/spinner";
import type { AirRates } from "@/lib/air-rates";
import { saveAirRates } from "../../actions";
import { inputClass, primaryButton } from "../../ui";

const box = "space-y-4 rounded-2xl border border-line bg-white p-4 sm:p-6";

export function RatesForm({ rates }: { rates: AirRates }) {
  const [state, action, saving] = useActionState(saveAirRates, undefined);
  const number = (name: keyof AirRates, label: string, unit: string) => (
    <label className="block">
      <span className="mb-1 block text-sm font-semibold text-ink">{label}</span>
      <span className="flex items-center gap-2">
        {unit === "£" && <span className="font-bold text-muted">£</span>}
        <input name={name} type="number" inputMode="decimal" min={0.01} max={10000} step="0.01" required defaultValue={String(rates[name])} className={inputClass} />
        {unit !== "£" && <span className="font-bold text-muted">{unit}</span>}
      </span>
    </label>
  );
  const date = (name: "departure_date" | "arrival_date", label: string) => (
    <label className="block">
      <span className="mb-1 block text-sm font-semibold text-ink">{label}</span>
      <input name={name} type="date" defaultValue={rates[name] ?? ""} className={inputClass} />
    </label>
  );

  return (
    <form action={action} className="space-y-5">
      <section className={box}>
        <h2 className="font-bold text-ink">Rates per kg</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          {number("rate_dar", "Dar es Salaam", "£")}
          {number("rate_zanzibar", "Zanzibar", "£")}
          {number("rate_express", "Express (24 hours)", "£")}
        </div>
      </section>

      <section className={box}>
        <h2 className="font-bold text-ink">Minimum weight charged</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          {number("min_uk", "From the UK", "kg")}
          {number("min_usa", "From the USA", "kg")}
          {number("min_express", "Express", "kg")}
        </div>
      </section>

      <section className={box}>
        <h2 className="font-bold text-ink">Next flight</h2>
        <p className="text-sm text-muted">Leave the dates empty if the next flight isn’t planned yet: the website then just says “Flights every week”.</p>
        <div className="grid gap-4 sm:grid-cols-3">
          {date("departure_date", "Departs")}
          {date("arrival_date", "Arrives")}
          <label className="block">
            <span className="mb-1 block text-sm font-semibold text-ink">Last drop-off (UK time)</span>
            <input name="closing_at" type="datetime-local" defaultValue={rates.closing_at?.slice(0, 16) ?? ""} className={inputClass} />
          </label>
        </div>
      </section>

      <section className={box}>
        <h2 className="font-bold text-ink">Drop-off points in the UK</h2>
        <label className="block">
          <span className="mb-1 block text-sm text-muted">One per line. Customers pick one in the quote form.</span>
          <textarea name="dropoff_points" rows={4} defaultValue={rates.dropoff_points.join("\n")} className={`${inputClass} h-auto py-3`} />
        </label>
      </section>

      {state?.error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm font-medium text-red-800">{state.error}</p>}
      {state?.ok && !saving && <p role="status" className="rounded-xl bg-leaf-50 p-3 text-sm font-semibold text-leaf-700">{state.ok}</p>}

      <button type="submit" disabled={saving} className={primaryButton}>
        {saving ? <><Spinner /> Saving…</> : "Save air rates"}
      </button>
    </form>
  );
}
