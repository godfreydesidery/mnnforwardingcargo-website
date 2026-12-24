"use client";

import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { startTransition, useActionState, useEffect, useMemo, useRef } from "react";
import Link from "@/components/app-link";
import { StoreIcon } from "@/components/icons";
import { QtyInput } from "@/components/qty-input";
import { Req } from "@/components/req";
import { Spinner } from "@/components/spinner";
import { card, fieldLabel, input, primaryButton } from "@/components/form-ui";
import { removeFromCart, setCartQty, takeOutUnavailable, useCart, useTookOutUnavailable } from "@/lib/cart";
import type { Dictionary, Locale } from "@/lib/i18n";
import { formatKg, formatMoney, type ProductKind } from "@/lib/products";
import type { CartLine, CheckoutError } from "@/lib/shop-orders";
import { startCheckout } from "./actions";

/** What the cart needs to know about a product that can be bought now. */
export type CartProduct = {
  id: string;
  slug: string;
  name: string;
  kind: ProductKind;
  price: number;
  old_price: number | null;
  unit: string;
  weight_kg: number | null;
  image: string | null;
};

type Props = {
  products: CartProduct[];
  locale: Locale;
  t: Dictionary["cart"];
  /** Labels shared with the cargo forms (name, phone, email…). */
  form: Dictionary["cargo"]["form"];
  titles: Record<ProductKind, string>;
};

type Row = CartLine & { product: CartProduct };

const FIELDS: CheckoutError[] = ["name", "phone", "email", "notes"];
const KINDS: ProductKind[] = ["order", "ready"];

export function CartView({ products, locale, t, form: f, titles }: Props) {
  const lines = useCart();
  const tookOut = useTookOutUnavailable();
  const cancelled = useSearchParams().has("cancelled");
  const byId = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);

  // Products that are no longer for sale (hidden, sold out, price removed) leave the cart.
  useEffect(() => {
    if (lines) takeOutUnavailable(lines.filter((line) => !byId.has(line.id)).map((line) => line.id));
  }, [lines, byId]);

  if (lines == null) return <p className="py-10 text-center text-muted" aria-busy="true">{t.loading}</p>;

  const rows: Row[] = lines.flatMap((line) => {
    const product = byId.get(line.id);
    return product ? [{ ...line, product }] : [];
  });
  const total = rows.reduce((sum, r) => sum + r.product.price * r.qty, 0);
  const weighed = rows.filter((r) => r.product.kind === "order" && r.product.weight_kg != null);
  const weight = weighed.reduce((sum, r) => sum + (r.product.weight_kg ?? 0) * r.qty, 0);

  const notices = (
    <>
      {cancelled && <p role="status" className="mb-4 rounded-xl bg-amber-50 p-3 text-sm font-medium text-amber-900">{t.cancelled}</p>}
      {tookOut && <p role="status" className="mb-4 rounded-xl bg-amber-50 p-3 text-sm font-medium text-amber-900">{t.removedNote}</p>}
    </>
  );

  if (rows.length === 0) {
    return (
      <>
        {notices}
        <div className="rounded-2xl border border-dashed border-line bg-white p-10 text-center">
          <p className="font-semibold text-ink">{t.empty}</p>
          <div className="mt-4 flex flex-wrap justify-center gap-3">
            <Link href={`/${locale}/for-order`} className={primaryButton}>{titles.order}</Link>
            <Link href={`/${locale}/buy-now`} className="inline-flex h-12 items-center rounded-xl border-2 border-leaf-600 px-6 font-bold text-leaf-700 hover:bg-leaf-50">{titles.ready}</Link>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      {notices}
      <div className="grid items-start gap-6 lg:grid-cols-[1fr_380px]">
        <div className="space-y-5">
          {KINDS.map((kind) => {
            const group = rows.filter((r) => r.product.kind === kind);
            if (group.length === 0) return null;
            return (
              <section key={kind} className={card}>
                <h2 className="text-lg font-bold text-ink">{titles[kind]}</h2>
                <p className="mt-0.5 text-sm text-muted">{kind === "order" ? t.orderNote : t.readyNote}</p>
                <ul className="mt-3 divide-y divide-line">
                  {group.map((r) => <CartRow key={r.id} row={r} locale={locale} t={t} />)}
                </ul>
              </section>
            );
          })}
        </div>

        <div className="space-y-5 lg:sticky lg:top-4">
          <section className={card}>
            <dl className="space-y-2">
              {weighed.length > 0 && (
                <div className="flex justify-between gap-3 text-sm">
                  <dt className="text-muted">{t.totalWeight}</dt>
                  <dd className="font-semibold text-ink">{formatKg(weight)}</dd>
                </div>
              )}
              <div className="flex items-baseline justify-between gap-3">
                <dt className="font-bold text-ink">{t.total}</dt>
                <dd className="text-2xl font-extrabold text-navy-700">{formatMoney(total, "GBP")}</dd>
              </div>
            </dl>
            <p className="mt-2 text-xs text-muted">{t.deliveryNote}</p>
          </section>
          <CheckoutForm lines={rows.map(({ id, qty }) => ({ id, qty }))} locale={locale} t={t} form={f} />
        </div>
      </div>
    </>
  );
}

function CartRow({ row, locale, t }: { row: Row; locale: Locale; t: Dictionary["cart"] }) {
  const p = row.product;
  const href = `/${locale}/products/${p.slug}`;
  const details = [p.unit && `/ ${p.unit}`, p.weight_kg != null && formatKg(p.weight_kg)].filter(Boolean).join(" · ");
  return (
    <li className="flex gap-3 py-3">
      <Link href={href} className="relative grid size-20 shrink-0 place-items-center overflow-hidden rounded-xl border border-line bg-white text-navy-100">
        {p.image ? <Image src={p.image} alt={p.name} fill sizes="80px" className="object-cover" /> : <StoreIcon className="size-8" />}
      </Link>
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-3">
          <Link href={href} className="font-semibold leading-snug text-ink hover:text-leaf-700">{p.name}</Link>
          <p className="shrink-0 font-extrabold text-ink">{formatMoney(p.price * row.qty, "GBP")}</p>
        </div>
        <p className="text-sm text-muted">
          {formatMoney(p.price, "GBP")} {details}
          {p.old_price != null && p.old_price > p.price && <> · <s>{formatMoney(p.old_price, "GBP")}</s></>}
        </p>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <QtyInput value={row.qty} onChange={(qty) => setCartQty(row.id, qty)} label={`${t.qty}: ${p.name}`} less={t.less} more={t.more} />
          {p.kind === "order" && p.weight_kg != null && <span className="text-sm text-muted">= {formatKg(p.weight_kg * row.qty)}</span>}
          <button type="button" onClick={() => removeFromCart([row.id])} className="ml-auto text-sm font-semibold text-red-700 hover:underline">{t.remove}</button>
        </div>
      </div>
    </li>
  );
}

/** Contact details, then off to Stripe's payment page. */
function CheckoutForm({ lines, locale, t, form: f }: { lines: CartLine[]; locale: Locale; t: Dictionary["cart"]; form: Dictionary["cargo"]["form"] }) {
  const [state, action, sending] = useActionState(startCheckout, undefined);
  const formRef = useRef<HTMLFormElement>(null);
  const leaving = state?.ok === true;

  useEffect(() => {
    if (state?.ok) {
      window.location.assign(state.url);
    } else if (state && FIELDS.includes(state.error)) {
      const field = formRef.current?.elements.namedItem(state.error);
      if (field instanceof HTMLElement) field.focus();
    }
  }, [state]); // runs when a new answer comes back from the server

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    // Sent by hand (not <form action>) so a failed send keeps everything typed in.
    event.preventDefault();
    if (sending || leaving) return;
    const formData = new FormData(event.currentTarget);
    formData.set("items", JSON.stringify(lines));
    formData.set("locale", locale);
    startTransition(() => action(formData));
  }

  return (
    <form ref={formRef} onSubmit={onSubmit} className={`relative ${card}`}>
      <h2 className="text-lg font-bold text-ink">{t.details}</h2>
      <div className="mt-4 space-y-4">
        <label className="block">
          <span className={fieldLabel}>{f.name} <Req label={f.required} /></span>
          <input name="name" required minLength={2} maxLength={120} autoComplete="name" className={input} />
        </label>
        <label className="block">
          <span className={fieldLabel}>{f.phone} <Req label={f.required} /></span>
          <input name="phone" type="tel" required inputMode="tel" autoComplete="tel" pattern="\+?[0-9\s\(\)\-]{7,20}" placeholder={f.phonePlaceholder} className={input} />
        </label>
        <label className="block">
          <span className={fieldLabel}>{f.email} <Req label={f.required} /></span>
          <input name="email" type="email" required maxLength={200} autoComplete="email" placeholder={f.emailPlaceholder} className={input} />
        </label>
        <label className="block">
          <span className={fieldLabel}>{t.notes}</span>
          <textarea name="notes" rows={3} maxLength={2000} className={`${input} h-auto py-3`} />
        </label>
      </div>
      {/* Left empty by people (it is hidden); bots fill it in. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label>
          Website <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      {state && !state.ok && (
        <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm font-medium text-red-800">{t.errors[state.error]}</p>
      )}
      <button type="submit" disabled={sending || leaving} className={`${primaryButton} mt-5 w-full`}>
        {sending || leaving ? <><Spinner /> {t.paying}</> : t.pay}
      </button>
      <p className="mt-3 text-xs text-muted">{t.secure}</p>
      <p className="mt-1 text-xs text-muted">{f.privacy}</p>
    </form>
  );
}
