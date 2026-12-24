"use client";

import Image from "next/image";
import { startTransition, useActionState, useRef, useState } from "react";
import Link from "@/components/app-link";
import { Spinner } from "@/components/spinner";
import { photoUrl, PRODUCT_PHOTO_BUCKET, type Product } from "@/lib/products";
import { resizePhoto } from "@/lib/resize-photo";
import { createBrowserSupabase } from "@/lib/supabase/browser";
import { saveProduct } from "../../actions";
import { inputClass, primaryButton, secondaryButton } from "../../ui";

const MAX_PHOTOS = 6;
const box = "rounded-2xl border border-line bg-white p-4 sm:p-6";
const label = "mb-1 block text-sm font-semibold text-ink";

const KIND_CHOICES = [
  { value: "order", title: "For Order", text: "Fresh produce flown in when customers order it, e.g. avocados. Sold by weight; the price includes the flight." },
  { value: "ready", title: "Buy Now", text: "Products you already have here, ready to sell now." },
] as const;

export function ProductForm({ product }: { product?: Product }) {
  const [state, action, saving] = useActionState(saveProduct, undefined);
  const [images, setImages] = useState<string[]>(product?.images ?? []);
  const [uploading, setUploading] = useState(0);
  const [uploadError, setUploadError] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);
  const saved = product?.images ?? [];
  const inShillings = product?.currency === "TZS";

  async function onFiles(files: FileList | null) {
    if (!files?.length) return;
    const room = MAX_PHOTOS - images.length;
    const picked = Array.from(files).slice(0, room);
    setUploadError(files.length > room ? `You can add up to ${MAX_PHOTOS} photos.` : "");
    const storage = createBrowserSupabase().storage.from(PRODUCT_PHOTO_BUCKET);

    setUploading((n) => n + picked.length);
    await Promise.all(
      picked.map(async (file) => {
        try {
          const path = `products/${crypto.randomUUID()}.jpg`;
          const { error } = await storage.upload(path, await resizePhoto(file), { contentType: "image/jpeg", cacheControl: "31536000" });
          if (error) throw error;
          setImages((list) => [...list, path]);
        } catch (e) {
          setUploadError(`Upload failed: ${e instanceof Error ? e.message : "please try again"}`);
        } finally {
          setUploading((n) => n - 1);
        }
      }),
    );
    if (fileInput.current) fileInput.current.value = "";
  }

  function removeImage(path: string) {
    setImages((list) => list.filter((p) => p !== path));
    // New, unsaved uploads are deleted straight away; saved photos are deleted when you save.
    if (!saved.includes(path)) void createBrowserSupabase().storage.from(PRODUCT_PHOTO_BUCKET).remove([path]);
  }

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    // Sent by hand (not <form action>) so an error keeps everything typed in.
    event.preventDefault();
    if (saving || uploading) return;
    const formData = new FormData(event.currentTarget);
    formData.set("id", product?.id ?? "");
    formData.set("images", JSON.stringify(images));
    startTransition(() => action(formData));
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      <section className={box}>
        <h2 id="kind-title" className="mb-3 font-bold text-ink">Where it goes in the shop *</h2>
        <div role="radiogroup" aria-labelledby="kind-title" className="grid gap-3 sm:grid-cols-2">
          {KIND_CHOICES.map((k) => (
            <label key={k.value} className="flex cursor-pointer gap-3 rounded-xl border border-line p-3.5 has-[:checked]:border-leaf-500 has-[:checked]:bg-leaf-50">
              <input type="radio" name="kind" value={k.value} required defaultChecked={product?.kind === k.value} className="mt-1 size-4 accent-leaf-600" />
              <span>
                <span className="block font-bold text-ink">{k.title}</span>
                <span className="block text-sm text-muted">{k.text}</span>
              </span>
            </label>
          ))}
        </div>
      </section>

      <section className={box}>
        <h2 className="font-bold text-ink">Photos *</h2>
        <p className="mb-4 text-sm text-muted">The first photo is the main one. Take a photo or choose from your gallery.</p>
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-6">
          {images.map((path, i) => (
            <div key={path}>
              <div className={`relative aspect-square overflow-hidden rounded-xl border-2 bg-white ${i === 0 ? "border-leaf-500" : "border-line"}`}>
                <Image src={photoUrl(path)} alt={`Photo ${i + 1}`} fill sizes="160px" className="object-cover" />
              </div>
              <div className="mt-1 flex justify-between gap-1 text-xs font-semibold">
                {i === 0 ? (
                  <span className="text-leaf-700">Main</span>
                ) : (
                  <button type="button" onClick={() => setImages((list) => [path, ...list.filter((p) => p !== path)])} className="text-navy-600 hover:underline">Make main</button>
                )}
                <button type="button" onClick={() => removeImage(path)} className="text-red-700 hover:underline">Remove</button>
              </div>
            </div>
          ))}
          {Array.from({ length: uploading }, (_, i) => (
            <div key={`up-${i}`} className="grid aspect-square animate-pulse place-items-center rounded-xl bg-navy-50 text-xs font-semibold text-navy-700">Uploading…</div>
          ))}
          {images.length + uploading < MAX_PHOTOS && (
            <label className="relative grid aspect-square cursor-pointer place-items-center rounded-xl border-2 border-dashed border-line text-center text-sm font-semibold text-navy-700 focus-within:border-navy-600 hover:border-navy-600">
              <span>+ Add<br />photo</span>
              <input ref={fileInput} type="file" accept="image/*" multiple className="sr-only" onChange={(e) => onFiles(e.target.files)} />
            </label>
          )}
        </div>
        {uploadError && <p role="alert" className="mt-3 text-sm font-medium text-red-700">{uploadError}</p>}
      </section>

      <section className={`${box} space-y-4`}>
        <label className="block">
          <span className={label}>Product name *</span>
          <input name="name" required maxLength={200} defaultValue={product?.name} className={inputClass} placeholder="e.g. Avocado (Parachichi)" />
        </label>
        {inShillings && (
          <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">
            This product was priced in shillings ({product?.price ?? "no price"}). Customers now pay by card in pounds, so enter its price in £.
          </p>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className={label}>Price (£)</span>
            <input name="price" inputMode="decimal" maxLength={30} defaultValue={inShillings ? "" : (product?.price ?? "")} className={inputClass} placeholder="Empty = “Ask for the price”" />
            <span className="mt-1 block text-xs text-muted">For Order: everything included, the flight too. Without a price it can’t be paid for online.</span>
          </label>
          <label className="block">
            <span className={label}>Price before the sale (£), optional</span>
            <input name="old_price" inputMode="decimal" maxLength={30} defaultValue={inShillings ? "" : (product?.old_price ?? "")} className={inputClass} placeholder="e.g. 50" />
            <span className="mt-1 block text-xs text-muted">Higher than the price = shown as a sale, with this price crossed out. Empty = no sale.</span>
          </label>
          <label className="block">
            <span className={label}>Price is for one… (optional)</span>
            <input name="unit" maxLength={40} defaultValue={product?.unit} className={inputClass} placeholder="e.g. box, bag, piece" />
          </label>
          <label className="block">
            <span className={label}>Weight of one (kg)</span>
            <input name="weight_kg" inputMode="decimal" maxLength={10} defaultValue={product?.weight_kg ?? ""} className={inputClass} placeholder="e.g. 10" />
            <span className="mt-1 block text-xs text-muted">Required for For Order, e.g. 10 for a 10 kg box. Optional for Buy Now.</span>
          </label>
        </div>
        <label className="block">
          <span className={label}>Description (English)</span>
          <textarea name="description" rows={4} maxLength={5000} defaultValue={product?.description} className={`${inputClass} h-auto py-3`} />
        </label>
        <label className="block">
          <span className={label}>Maelezo (Kiswahili), optional</span>
          <textarea name="description_sw" rows={4} maxLength={5000} defaultValue={product?.description_sw ?? ""} className={`${inputClass} h-auto py-3`} placeholder="If empty, the English description is shown." />
        </label>
      </section>

      <section className={`${box} space-y-3`}>
        {(
          [
            ["is_visible", "Show on the website", product?.is_visible ?? true],
            ["available", "Can be ordered now", product?.available ?? true],
          ] as const
        ).map(([name, text, checked]) => (
          <label key={name} className="flex items-center gap-3 text-[15px] font-medium text-ink">
            <input type="checkbox" name={name} defaultChecked={checked} className="size-5 accent-leaf-600" /> {text}
          </label>
        ))}
      </section>

      {state?.error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm font-medium text-red-800">{state.error}</p>}
      <div className="flex gap-3">
        <button type="submit" disabled={saving || uploading > 0} className={`${primaryButton} flex-1 sm:flex-none`}>
          {saving ? <><Spinner /> Saving…</> : uploading > 0 ? <><Spinner /> Wait for photos…</> : "Save product"}
        </button>
        <Link href="/admin/products" className={`${secondaryButton} h-12 px-5`}>Cancel</Link>
      </div>
    </form>
  );
}
