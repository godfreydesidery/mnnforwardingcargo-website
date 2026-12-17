"use client";

import { useRef, useState, type ReactNode } from "react";
import {
  AIR_DESTINATIONS,
  AIR_ORIGINS,
  AIR_SERVICES,
  formatKg,
  freightTotals,
  MAX_ITEMS,
  MAX_PIECE_KG,
  MAX_SIZE_CM,
  type AirDestination,
  type AirOrigin,
  type AirService,
} from "@/lib/cargo";
import { airEstimate, formatGbp, type AirRates } from "@/lib/air-rates";
import type { Locale } from "@/lib/i18n";
import { CargoForm, Req, type CargoText } from "./cargo-form";
import { addButton, card, fieldLabel, hint, input, removeButton } from "@/components/form-ui";

type Row = { id: number; description: string; pieces: string; length: string; width: string; height: string; weight: string };
type Field = Exclude<keyof Row, "id">;

const emptyRow = (id: number): Row => ({ id, description: "", pieces: "1", length: "", width: "", height: "", weight: "" });

// Values of the drop-off choice that aren't one of the admin's drop-off points (saved in English, for the admin).
const COLLECT = "Collection requested";
const UNSURE = "Not decided yet";

/** Air Cargo quote: UK or USA to Dar es Salaam or Zanzibar, standard or express, with a price estimate. */
export function AirForm({ locale, t, rates }: { locale: Locale; t: CargoText; rates: AirRates }) {
  const a = t.air;
  const fr = t.freight;
  const nextId = useRef(2);
  const [rows, setRows] = useState<Row[]>(() => [emptyRow(1)]);
  const [origin, setOrigin] = useState<AirOrigin>("uk");
  const [destination, setDestination] = useState<AirDestination>("dar");
  const [service, setService] = useState<AirService>("standard");

  const set = (id: number, field: Field, value: string) =>
    setRows((list) => list.map((r) => (r.id === id ? { ...r, [field]: value } : r)));
  const addRow = () => setRows((list) => (list.length >= MAX_ITEMS ? list : [...list, emptyRow(nextId.current++)]));
  const removeRow = (id: number) => setRows((list) => (list.length === 1 ? [emptyRow(nextId.current++)] : list.filter((r) => r.id !== id)));
  const reset = () => {
    setRows([emptyRow(nextId.current++)]);
    setOrigin("uk");
    setDestination("dar");
    setService("standard");
  };

  const totals = freightTotals(
    rows.map((r) => ({ pieces: Number(r.pieces), length: Number(r.length), width: Number(r.width), height: Number(r.height), weight: Number(r.weight) })),
    "air",
  );
  const estimate = airEstimate(rates, origin, destination, service, totals.chargeable);
  const items = rows.map((r) => ({ description: r.description, pieces: r.pieces, length: r.length, width: r.width, height: r.height, weight: r.weight }));

  const number = (row: Row, field: Field, label: string, opts: { whole?: boolean; max: number }) => (
    <label className="block">
      <span className={`${fieldLabel} text-[13px]`}>{label} <Req label={t.form.required} /></span>
      <input
        value={row[field]}
        onChange={(e) => set(row.id, field, e.target.value)}
        type="number"
        inputMode={opts.whole ? "numeric" : "decimal"}
        min={opts.whole ? 1 : 0.01}
        max={opts.max}
        step={opts.whole ? 1 : "any"}
        required
        className={input}
      />
    </label>
  );

  return (
    <CargoForm mode="air" locale={locale} t={t} items={items} onReset={reset}>
      <section className={card}>
        <h2 className="text-lg font-bold text-ink">{a.routeTitle}</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Choice legend={a.origin} required={t.form.required}>
            {AIR_ORIGINS.map((o) => (
              <Option key={o} name="origin" value={o} checked={origin === o} onChange={() => setOrigin(o)} title={a.origins[o]} />
            ))}
          </Choice>
          <Choice legend={a.destination} required={t.form.required}>
            {AIR_DESTINATIONS.map((d) => (
              <Option key={d} name="destination" value={d} checked={destination === d} onChange={() => setDestination(d)} title={a.destinations[d]} />
            ))}
          </Choice>
        </div>
        <div className="mt-4">
          <Choice legend={a.service} required={t.form.required}>
            {AIR_SERVICES.map((s) => (
              <Option
                key={s}
                name="service"
                value={s}
                checked={service === s}
                onChange={() => setService(s)}
                title={a.services[s][0]}
                text={`${a.services[s][1]} ${formatGbp(s === "express" ? rates.rate_express : destination === "zanzibar" ? rates.rate_zanzibar : rates.rate_dar)} ${a.perKg}.`}
              />
            ))}
          </Choice>
        </div>
        {origin === "uk" && (
          <label className="mt-4 block">
            <span className={fieldLabel}>{a.dropoff}</span>
            <select name="dropoff" defaultValue={rates.dropoff_points[0] ?? UNSURE} className={input}>
              {rates.dropoff_points.map((p) => <option key={p} value={p}>{p}</option>)}
              <option value={COLLECT}>{a.dropoffCollect}</option>
              <option value={UNSURE}>{a.dropoffUnsure}</option>
            </select>
            <span className={hint}>{a.dropoffHint}</span>
          </label>
        )}
      </section>

      <section className={card}>
        <h2 className="text-lg font-bold text-ink">{fr.cargoTitle}</h2>
        <p className="mt-1 text-sm text-muted">{fr.cargoHint}</p>
        <ol className="mt-4 space-y-4">
          {rows.map((row, i) => (
            <li key={row.id} className="rounded-xl border border-line bg-paper/60 p-3 sm:p-4">
              <div className="mb-3 flex items-center justify-between gap-3">
                <span className="text-xs font-bold uppercase tracking-wider text-muted">{fr.item} {i + 1}</span>
                {(rows.length > 1 || row.description) && (
                  <button type="button" onClick={() => removeRow(row.id)} className={removeButton}>{fr.removeRow}</button>
                )}
              </div>
              <div className="grid gap-3 sm:grid-cols-[1fr_8rem]">
                <label className="block">
                  <span className={fieldLabel}>{fr.description} <Req label={t.form.required} /></span>
                  <input
                    value={row.description}
                    onChange={(e) => set(row.id, "description", e.target.value)}
                    required
                    maxLength={200}
                    placeholder={fr.descriptionPlaceholder}
                    className={input}
                  />
                </label>
                {number(row, "pieces", fr.pieces, { whole: true, max: 100000 })}
              </div>
              <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {number(row, "length", fr.length, { max: MAX_SIZE_CM })}
                {number(row, "width", fr.width, { max: MAX_SIZE_CM })}
                {number(row, "height", fr.height, { max: MAX_SIZE_CM })}
                {number(row, "weight", fr.weight, { max: MAX_PIECE_KG })}
              </div>
            </li>
          ))}
        </ol>
        {rows.length < MAX_ITEMS && (
          <button type="button" onClick={addRow} className={`${addButton} mt-4`}>+ {fr.addRow}</button>
        )}

        <div className="mt-6 rounded-xl bg-navy-50 p-4" aria-live="polite">
          <h3 className="text-sm font-bold uppercase tracking-wider text-navy-800">{fr.totalsTitle}</h3>
          <dl className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              [fr.actualWeight, formatKg(totals.actual)],
              [a.volume, formatKg(totals.volume)],
              [a.chargeable, formatKg(totals.chargeable)],
            ].map(([label, value]) => (
              <div key={label} className="rounded-lg bg-white p-2.5">
                <dt className="text-xs text-muted">{label}</dt>
                <dd className="text-lg font-extrabold text-ink">{value}</dd>
              </div>
            ))}
            <div className="rounded-lg bg-white p-2.5 ring-2 ring-leaf-500">
              <dt className="text-xs text-muted">{a.estimate}</dt>
              <dd className="text-lg font-extrabold text-leaf-700">{formatGbp(estimate.cost)}</dd>
              <dd className="text-[11px] leading-tight text-muted">
                {estimate.minimumApplied ? a.minimumApplied.replace("{kg}", formatKg(estimate.minimum)) : a.estimateHint.replace("{rate}", formatGbp(estimate.rate))}
              </dd>
            </div>
          </dl>
          <p className="mt-3 text-xs leading-relaxed text-navy-800/80">{a.totalsNote}</p>
        </div>
      </section>
    </CargoForm>
  );
}

/** A labelled group of option cards (radio buttons). */
export function Choice({ legend, required, children }: { legend: string; required: string; children: ReactNode }) {
  return (
    <fieldset>
      <legend className={fieldLabel}>{legend} <Req label={required} /></legend>
      <div className="grid gap-2 sm:grid-cols-2">{children}</div>
    </fieldset>
  );
}

/** One option card: a radio button with a title and an optional line of text. */
export function Option({
  name,
  value,
  checked,
  onChange,
  title,
  text,
}: {
  name: string;
  value: string;
  checked: boolean;
  onChange: () => void;
  title: string;
  text?: string;
}) {
  return (
    <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-line bg-paper/60 p-3 hover:border-leaf-500 has-[:checked]:border-leaf-600 has-[:checked]:bg-leaf-50 has-[:checked]:ring-1 has-[:checked]:ring-leaf-600">
      <input type="radio" name={name} value={value} checked={checked} onChange={onChange} required className="mt-1 size-4 accent-leaf-600" />
      <span>
        <span className="block font-semibold text-ink">{title}</span>
        {text && <span className="block text-sm text-muted">{text}</span>}
      </span>
    </label>
  );
}
