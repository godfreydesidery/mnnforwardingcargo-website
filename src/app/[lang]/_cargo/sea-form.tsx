"use client";

import { useRef, useState } from "react";
import {
  CONTAINER_SIZES,
  containerCounts,
  formatCbm,
  formatKg,
  freightTotals,
  MAX_CONTAINERS,
  MAX_ITEMS,
  MAX_PALLET_HEIGHT_CM,
  MAX_PALLET_KG,
  MAX_PIECE_KG,
  PALLET_FOOTPRINT,
  PALLET_SIZES,
  SEA_LOADS,
  type ContainerSize,
  type PalletSize,
  type SeaLoad,
} from "@/lib/cargo";
import type { Locale } from "@/lib/i18n";
import { CargoForm, Req, type CargoText } from "./cargo-form";
import { Choice, Option } from "./air-form";
import { addButton, card, fieldLabel, hint, input, removeButton } from "@/components/form-ui";

type ContainerRow = { id: number; container: ContainerSize; count: string; description: string; weight: string };
type PalletRow = { id: number; pallet: PalletSize; pieces: string; length: string; width: string; height: string; weight: string; description: string };

const emptyContainer = (id: number): ContainerRow => ({ id, container: "20ft", count: "1", description: "", weight: "" });
const emptyPallet = (id: number): PalletRow => ({ id, pallet: "uk", pieces: "1", length: "", width: "", height: "", weight: "", description: "" });

/** A pallet line's footprint: fixed for standard pallets, typed in for "custom". */
const footprint = (r: PalletRow) =>
  r.pallet === "custom" ? { length: Number(r.length), width: Number(r.width) } : PALLET_FOOTPRINT[r.pallet];

/** Sea Cargo quote: full containers (20ft, 40ft, 40ft High Cube) or pallets. */
export function SeaForm({ locale, t }: { locale: Locale; t: CargoText }) {
  const s = t.sea;
  const fr = t.freight;
  const nextId = useRef(2);
  const [load, setLoad] = useState<SeaLoad>("container");
  const [containers, setContainers] = useState<ContainerRow[]>(() => [emptyContainer(1)]);
  const [pallets, setPallets] = useState<PalletRow[]>(() => [emptyPallet(1)]);

  const reset = () => {
    setLoad("container");
    setContainers([emptyContainer(nextId.current++)]);
    setPallets([emptyPallet(nextId.current++)]);
  };

  const setC = (id: number, change: Partial<ContainerRow>) => setContainers((list) => list.map((r) => (r.id === id ? { ...r, ...change } : r)));
  const setP = (id: number, change: Partial<PalletRow>) => setPallets((list) => list.map((r) => (r.id === id ? { ...r, ...change } : r)));

  const items =
    load === "container"
      ? containers.map((r) => ({ container: r.container, count: r.count, description: r.description, weight: r.weight }))
      : pallets.map((r) => ({ pallet: r.pallet, pieces: r.pieces, ...footprint(r), height: r.height, weight: r.weight, description: r.description }));

  const palletTotals = freightTotals(
    pallets.map((r) => ({ pieces: Number(r.pieces), ...footprint(r), height: Number(r.height), weight: Number(r.weight) })),
    "sea",
  );
  const counts = containerCounts(containers.map((r) => ({ container: r.container, count: Number(r.count) })));

  const number = (value: string, onChange: (v: string) => void, label: string, opts: { whole?: boolean; max: number; required?: boolean }) => (
    <label className="block">
      <span className={`${fieldLabel} text-[13px]`}>{label} {opts.required !== false && <Req label={t.form.required} />}</span>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        type="number"
        inputMode={opts.whole ? "numeric" : "decimal"}
        min={opts.whole ? 1 : 0.01}
        max={opts.max}
        step={opts.whole ? 1 : "any"}
        required={opts.required !== false}
        className={input}
      />
    </label>
  );

  const description = (value: string, onChange: (v: string) => void, placeholder: string) => (
    <label className="block">
      <span className={fieldLabel}>{fr.description} <Req label={t.form.required} /></span>
      <input value={value} onChange={(e) => onChange(e.target.value)} required maxLength={200} placeholder={placeholder} className={input} />
    </label>
  );

  const lineHeader = (n: number, show: boolean, onRemove: () => void) => (
    <div className="mb-3 flex items-center justify-between gap-3">
      <span className="text-xs font-bold uppercase tracking-wider text-muted">{fr.item} {n}</span>
      {show && <button type="button" onClick={onRemove} className={removeButton}>{fr.removeRow}</button>}
    </div>
  );

  return (
    <CargoForm mode="sea" locale={locale} t={t} items={items} onReset={reset}>
      <section className={card}>
        <h2 className="text-lg font-bold text-ink">{s.routeTitle}</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className={fieldLabel}>{s.from} <Req label={t.form.required} /></span>
            <input name="from" list="sea-places" required minLength={2} maxLength={120} defaultValue={s.fromDefault} className={input} />
          </label>
          <label className="block">
            <span className={fieldLabel}>{s.to} <Req label={t.form.required} /></span>
            <input name="to" list="sea-places" required minLength={2} maxLength={120} defaultValue={s.toDefault} className={input} />
          </label>
        </div>
        <p className={hint}>{s.routeHint}</p>
        <datalist id="sea-places">
          {s.places.map((place) => <option key={place} value={place} />)}
        </datalist>
      </section>

      <section className={card}>
        <Choice legend={s.loadTitle} required={t.form.required}>
          {SEA_LOADS.map((l) => (
            <Option key={l} name="load" value={l} checked={load === l} onChange={() => setLoad(l)} title={s.loads[l][0]} text={s.loads[l][1]} />
          ))}
        </Choice>
      </section>

      {load === "container" ? (
        <section className={card}>
          <h2 className="text-lg font-bold text-ink">{s.containersTitle}</h2>
          <p className="mt-1 text-sm text-muted">{s.containersHint}</p>
          <ol className="mt-4 space-y-4">
            {containers.map((row, i) => (
              <li key={row.id} className="rounded-xl border border-line bg-paper/60 p-3 sm:p-4">
                {lineHeader(i + 1, containers.length > 1, () => setContainers((list) => list.filter((r) => r.id !== row.id)))}
                <div className="grid gap-3 sm:grid-cols-[1fr_8rem]">
                  <label className="block">
                    <span className={fieldLabel}>{s.containerSize} <Req label={t.form.required} /></span>
                    <select value={row.container} onChange={(e) => setC(row.id, { container: e.target.value as ContainerSize })} className={input}>
                      {CONTAINER_SIZES.map((c) => <option key={c} value={c}>{s.containers[c]}</option>)}
                    </select>
                  </label>
                  {number(row.count, (v) => setC(row.id, { count: v }), s.containerCount, { whole: true, max: MAX_CONTAINERS })}
                </div>
                <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_14rem]">
                  {description(row.description, (v) => setC(row.id, { description: v }), s.containerDescriptionPlaceholder)}
                  {number(row.weight, (v) => setC(row.id, { weight: v }), s.containerWeight, { max: MAX_PIECE_KG, required: false })}
                </div>
              </li>
            ))}
          </ol>
          {containers.length < CONTAINER_SIZES.length && (
            <button type="button" onClick={() => setContainers((list) => [...list, emptyContainer(nextId.current++)])} className={`${addButton} mt-4`}>
              + {s.addContainer}
            </button>
          )}
          <div className="mt-6 rounded-xl bg-navy-50 p-4" aria-live="polite">
            <h3 className="text-sm font-bold uppercase tracking-wider text-navy-800">{s.totalContainers}</h3>
            <p className="mt-2 text-lg font-extrabold text-ink">
              {Object.entries(counts).map(([size, n]) => `${n} × ${s.containers[size as ContainerSize]}`).join(" · ") || "–"}
            </p>
            <p className="mt-2 text-xs leading-relaxed text-navy-800/80">{s.containerNote}</p>
          </div>
        </section>
      ) : (
        <section className={card}>
          <h2 className="text-lg font-bold text-ink">{s.palletsTitle}</h2>
          <p className="mt-1 text-sm text-muted">{s.palletsHint}</p>
          <ol className="mt-4 space-y-4">
            {pallets.map((row, i) => (
              <li key={row.id} className="rounded-xl border border-line bg-paper/60 p-3 sm:p-4">
                {lineHeader(i + 1, pallets.length > 1, () => setPallets((list) => list.filter((r) => r.id !== row.id)))}
                <div className="grid gap-3 sm:grid-cols-[1fr_8rem]">
                  <label className="block">
                    <span className={fieldLabel}>{s.palletSize} <Req label={t.form.required} /></span>
                    <select value={row.pallet} onChange={(e) => setP(row.id, { pallet: e.target.value as PalletSize })} className={input}>
                      {PALLET_SIZES.map((p) => <option key={p} value={p}>{s.palletSizes[p]}</option>)}
                    </select>
                  </label>
                  {number(row.pieces, (v) => setP(row.id, { pieces: v }), s.palletCount, { whole: true, max: 1000 })}
                </div>
                <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {row.pallet === "custom" && (
                    <>
                      {number(row.length, (v) => setP(row.id, { length: v }), s.palletLength, { max: 400 })}
                      {number(row.width, (v) => setP(row.id, { width: v }), s.palletWidth, { max: 400 })}
                    </>
                  )}
                  {number(row.height, (v) => setP(row.id, { height: v }), s.palletHeight, { max: MAX_PALLET_HEIGHT_CM })}
                  {number(row.weight, (v) => setP(row.id, { weight: v }), s.palletWeight, { max: MAX_PALLET_KG })}
                </div>
                <div className="mt-3">{description(row.description, (v) => setP(row.id, { description: v }), s.palletDescriptionPlaceholder)}</div>
              </li>
            ))}
          </ol>
          {pallets.length < MAX_ITEMS && (
            <button type="button" onClick={() => setPallets((list) => [...list, emptyPallet(nextId.current++)])} className={`${addButton} mt-4`}>
              + {s.addPallet}
            </button>
          )}
          <div className="mt-6 rounded-xl bg-navy-50 p-4" aria-live="polite">
            <h3 className="text-sm font-bold uppercase tracking-wider text-navy-800">{fr.totalsTitle}</h3>
            <dl className="mt-3 grid grid-cols-3 gap-3">
              {[
                [s.totalPallets, String(palletTotals.pieces)],
                [fr.actualWeight, formatKg(palletTotals.actual)],
                [s.totalVolume, formatCbm(palletTotals.volume)],
              ].map(([label, value]) => (
                <div key={label} className="rounded-lg bg-white p-2.5">
                  <dt className="text-xs text-muted">{label}</dt>
                  <dd className="text-lg font-extrabold text-ink">{value}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-3 text-xs leading-relaxed text-navy-800/80">{s.palletNote}</p>
          </div>
        </section>
      )}
    </CargoForm>
  );
}
