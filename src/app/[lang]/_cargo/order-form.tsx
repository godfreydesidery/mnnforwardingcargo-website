"use client";

import { useEffect, useRef, useState } from "react";
import { createBrowserSupabase } from "@/lib/supabase/browser";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { resizePhoto } from "@/lib/resize-photo";
import { CARGO_PHOTO_BUCKET, MAX_ITEMS, MAX_PHOTOS_PER_ITEM, type CargoMode } from "@/lib/cargo";
import type { Locale } from "@/lib/i18n";
import { CargoForm, Req, type CargoText } from "./cargo-form";
import { addButton, card, fieldLabel, hint, input, removeButton } from "@/components/form-ui";

type Photo = { path: string; preview: string };
type Row = { id: number; name: string; qty: string; link: string; photos: Photo[]; uploading: number };

const emptyRow = (id: number): Row => ({ id, name: "", qty: "1", link: "", photos: [], uploading: 0 });

/** Air or Sea Cargo Order: the items the customer wants MNN to buy and bring. */
export function OrderForm({ mode, locale, t }: { mode: CargoMode; locale: Locale; t: CargoText }) {
  const o = t.order;
  const nextId = useRef(2);
  const [rows, setRows] = useState<Row[]>(() => [emptyRow(1)]);
  const [photoError, setPhotoError] = useState("");

  // Free the in-browser photo previews when leaving the page.
  const previews = useRef(new Set<string>());
  useEffect(() => {
    const urls = previews.current;
    return () => urls.forEach((url) => URL.revokeObjectURL(url));
  }, []);

  const update = (id: number, change: Partial<Row> | ((row: Row) => Partial<Row>)) =>
    setRows((list) => list.map((r) => (r.id === id ? { ...r, ...(typeof change === "function" ? change(r) : change) } : r)));

  const addRow = () => setRows((list) => (list.length >= MAX_ITEMS ? list : [...list, emptyRow(nextId.current++)]));
  const removeRow = (id: number) => setRows((list) => (list.length === 1 ? [emptyRow(nextId.current++)] : list.filter((r) => r.id !== id)));

  async function addPhotos(row: Row, files: FileList | null) {
    if (!files?.length) return;
    setPhotoError("");
    const room = MAX_PHOTOS_PER_ITEM - row.photos.length - row.uploading;
    const picked = Array.from(files).slice(0, Math.max(0, room));
    if (files.length > room) setPhotoError(t.errors.photoLimit);
    if (!picked.length) return;

    const supabase = createBrowserSupabase();
    update(row.id, (r) => ({ uploading: r.uploading + picked.length }));
    await Promise.all(
      picked.map(async (file) => {
        try {
          const blob = await resizePhoto(file);
          const path = `incoming/${crypto.randomUUID()}.jpg`;
          const { error } = await supabase.storage.from(CARGO_PHOTO_BUCKET).upload(path, blob, { contentType: "image/jpeg" });
          if (error) throw error;
          const preview = URL.createObjectURL(blob);
          previews.current.add(preview);
          update(row.id, (r) => ({ photos: [...r.photos, { path, preview }] }));
        } catch (e) {
          console.error("Photo upload failed", e);
          setPhotoError(t.errors.photos);
        } finally {
          update(row.id, (r) => ({ uploading: r.uploading - 1 }));
        }
      }),
    );
  }

  const removePhoto = (rowId: number, path: string) =>
    update(rowId, (r) => ({ photos: r.photos.filter((p) => p.path !== path) }));

  const items = rows.map((r) => ({ name: r.name, qty: r.qty, link: r.link, photos: r.photos.map((p) => p.path) }));
  const uploading = rows.some((r) => r.uploading > 0);

  return (
    <CargoForm
      mode={mode}
      kind="order"
      locale={locale}
      t={t}
      items={items}
      busy={uploading}
      onReset={() => setRows([emptyRow(nextId.current++)])}
    >
      <section className={card}>
        <h2 className="text-lg font-bold text-ink">{o.itemsTitle}</h2>
        <ol className="mt-4 space-y-4">
          {rows.map((row, i) => (
            <li key={row.id} className="rounded-xl border border-line bg-paper/60 p-3 sm:p-4">
              <div className="mb-3 flex items-center justify-between gap-3">
                <span className="text-xs font-bold uppercase tracking-wider text-muted">
                  {o.item} {i + 1}
                </span>
                {(rows.length > 1 || row.name || row.link || row.photos.length > 0) && (
                  <button type="button" onClick={() => removeRow(row.id)} className={removeButton}>
                    {o.removeItem}
                  </button>
                )}
              </div>
              <div className="grid gap-3 sm:grid-cols-[1fr_8rem]">
                <label className="block">
                  <span className={fieldLabel}>{o.itemName} <Req label={t.form.required} /></span>
                  <input
                    value={row.name}
                    onChange={(e) => update(row.id, { name: e.target.value })}
                    required
                    maxLength={200}
                    placeholder={o.itemNamePlaceholder}
                    className={input}
                  />
                </label>
                <label className="block">
                  <span className={fieldLabel}>{o.qty} <Req label={t.form.required} /></span>
                  <input
                    value={row.qty}
                    onChange={(e) => update(row.id, { qty: e.target.value })}
                    type="number"
                    inputMode="numeric"
                    min={1}
                    max={100000}
                    step={1}
                    required
                    className={input}
                  />
                </label>
                <label className="block sm:col-span-2">
                  <span className={fieldLabel}>{o.link}</span>
                  <input
                    value={row.link}
                    onChange={(e) => update(row.id, { link: e.target.value })}
                    type="url"
                    inputMode="url"
                    maxLength={500}
                    placeholder={o.linkPlaceholder}
                    className={input}
                  />
                  <span className={hint}>{o.linkHint}</span>
                </label>
              </div>

              {isSupabaseConfigured && (
                <div className="mt-3">
                  <span className={fieldLabel}>{o.photos}</span>
                  <div className="flex flex-wrap gap-2">
                    {row.photos.map((photo) => (
                      <div key={photo.path} className="relative size-20 overflow-hidden rounded-lg border border-line bg-white">
                        {/* eslint-disable-next-line @next/next/no-img-element -- local preview of the upload */}
                        <img src={photo.preview} alt={o.photoAlt} className="size-full object-cover" />
                        <button
                          type="button"
                          onClick={() => removePhoto(row.id, photo.path)}
                          aria-label={o.removePhoto}
                          className="absolute right-1 top-1 grid size-6 place-items-center rounded-full bg-ink/75 text-sm leading-none text-white hover:bg-red-700"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                    {Array.from({ length: row.uploading }, (_, n) => (
                      <div key={`up-${n}`} className="grid size-20 animate-pulse place-items-center rounded-lg bg-navy-50 text-[11px] font-semibold text-navy-700">
                        {o.uploading}
                      </div>
                    ))}
                    {row.photos.length + row.uploading < MAX_PHOTOS_PER_ITEM && (
                      <label className="grid size-20 cursor-pointer place-items-center rounded-lg border-2 border-dashed border-line text-center text-xs font-semibold text-navy-700 hover:border-leaf-500 focus-within:border-leaf-500">
                        <span>+ {o.addPhoto}</span>
                        <input
                          type="file"
                          accept="image/*"
                          multiple
                          className="sr-only"
                          onChange={(e) => {
                            addPhotos(row, e.target.files);
                            e.target.value = "";
                          }}
                        />
                      </label>
                    )}
                  </div>
                </div>
              )}
            </li>
          ))}
        </ol>
        {photoError && <p role="alert" className="mt-3 text-sm font-medium text-red-700">{photoError}</p>}
        {rows.length < MAX_ITEMS && (
          <button type="button" onClick={addRow} className={`${addButton} mt-4`}>
            + {o.addItem}
          </button>
        )}
      </section>
    </CargoForm>
  );
}
