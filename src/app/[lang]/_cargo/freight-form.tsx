"use client";

import { useRef, useState } from "react";
import { formatFreight, formatKg, freightTotals, MAX_ITEMS, MAX_PIECE_KG, MAX_SIZE_CM, type CargoMode } from "@/lib/cargo";
import type { Locale } from "@/lib/i18n";
import { CargoForm, Req, type CargoText } from "./cargo-form";
import { addButton, card, fieldLabel, hint, input, removeButton } from "@/components/form-ui";

type Row = { id: number; description: string; pieces: string; length: string; width: string; height: string; weight: string };
type Field = Exclude<keyof Row, "id">;

const emptyRow = (id: number): Row => ({ id, description: "", pieces: "1", length: "", width: "", height: "", weight: "" });

/** Air or Sea Cargo Freight: route (and for sea, the container) and cargo details, for a shipping quote. */
export function FreightForm({ mode, locale, t }: { mode: CargoMode; locale: Locale; t: CargoText }) {
  const fr = t.freight;
  const m = t[mode];
  const nextId = useRef(2);
  const [rows, setRows] = useState<Row[]>(() => [emptyRow(1)]);

  const set = (id: number, field: Field, value: string) =>
    setRows((list) => list.map((r) => (r.id === id ? { ...r, [field]: value } : r)));
  const addRow = () => setRows((list) => (list.length >= MAX_ITEMS ? list : [...list, emptyRow(nextId.current++)]));
  const removeRow = (id: number) => setRows((list) => (list.length === 1 ? [emptyRow(nextId.current++)] : list.filter((r) => r.id !== id)));

  const totals = freightTotals(
    rows.map((r) => ({
      pieces: Number(r.pieces),
      length: Number(r.length),
      width: Number(r.width),
      height: Number(r.height),
      weight: Number(r.weight),
    })),
    mode,
  );
  const items = rows.map((r) => ({
    description: r.description,
    pieces: r.pieces,
    length: r.length,
    width: r.width,
    height: r.height,
    weight: r.weight,
  }));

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
    <CargoForm mode={mode} kind="freight" locale={locale} t={t} items={items} onReset={() => setRows([emptyRow(nextId.current++)])}>
      <section className={card}>
        <h2 className="text-lg font-bold text-ink">{fr.routeTitle}</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className={fieldLabel}>{fr.from} <Req label={t.form.required} /></span>
            <input name="from" list="cargo-places" required minLength={2} maxLength={120} placeholder={m.fromPlaceholder} className={input} />
          </label>
          <label className="block">
            <span className={fieldLabel}>{fr.to} <Req label={t.form.required} /></span>
            <input name="to" list="cargo-places" required minLength={2} maxLength={120} defaultValue={fr.toDefault} className={input} />
          </label>
        </div>
        <p className={hint}>{m.routeHint}</p>
        <datalist id="cargo-places">
          {m.places.map((place) => <option key={place} value={place} />)}
        </datalist>
      </section>

      {mode === "sea" && (
        <fieldset className={card}>
          <legend className="float-left w-full text-lg font-bold text-ink">
            {fr.containerTitle} <Req label={t.form.required} />
          </legend>
          <p className="clear-left pt-1 text-sm text-muted">{fr.containerHint}</p>
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            {fr.containers.map(([value, name, text]) => (
              <label
                key={value}
                className="flex cursor-pointer items-start gap-3 rounded-xl border border-line bg-paper/60 p-3 hover:border-leaf-500 has-[:checked]:border-leaf-600 has-[:checked]:bg-leaf-50 has-[:checked]:ring-1 has-[:checked]:ring-leaf-600"
              >
                <input type="radio" name="container" value={value} required className="mt-1 size-4 accent-leaf-600" />
                <span>
                  <span className="block font-semibold text-ink">{name}</span>
                  <span className="block text-sm text-muted">{text}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>
      )}

      <section className={card}>
        <h2 className="text-lg font-bold text-ink">{fr.cargoTitle}</h2>
        <p className="mt-1 text-sm text-muted">{fr.cargoHint}</p>
        <ol className="mt-4 space-y-4">
          {rows.map((row, i) => (
            <li key={row.id} className="rounded-xl border border-line bg-paper/60 p-3 sm:p-4">
              <div className="mb-3 flex items-center justify-between gap-3">
                <span className="text-xs font-bold uppercase tracking-wider text-muted">
                  {fr.item} {i + 1}
                </span>
                {(rows.length > 1 || row.description) && (
                  <button type="button" onClick={() => removeRow(row.id)} className={removeButton}>
                    {fr.removeRow}
                  </button>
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
          <button type="button" onClick={addRow} className={`${addButton} mt-4`}>
            + {fr.addRow}
          </button>
        )}

        <div className="mt-6 rounded-xl bg-navy-50 p-4" aria-live="polite">
          <h3 className="text-sm font-bold uppercase tracking-wider text-navy-800">{fr.totalsTitle}</h3>
          <dl className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              [fr.totalPieces, String(totals.pieces)],
              [fr.actualWeight, formatKg(totals.actual)],
              [m.volume, formatFreight(totals.volume, mode)],
              [m.chargeable, formatFreight(totals.chargeable, mode)],
            ].map(([label, value], n) => (
              <div key={label} className={n === 3 ? "rounded-lg bg-white p-2.5 ring-2 ring-leaf-500" : "rounded-lg bg-white p-2.5"}>
                <dt className="text-xs text-muted">{label}</dt>
                <dd className="text-lg font-extrabold text-ink">{value}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 text-xs leading-relaxed text-navy-800/80">{m.totalsNote}</p>
        </div>
      </section>
    </CargoForm>
  );
}
