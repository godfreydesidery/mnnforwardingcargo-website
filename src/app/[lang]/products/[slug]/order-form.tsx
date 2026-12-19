"use client";

import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { WhatsAppIcon } from "@/components/icons";
import { Req } from "@/components/req";
import { Spinner } from "@/components/spinner";
import { card, fieldLabel, hint, input, primaryButton } from "@/components/form-ui";
import type { Dictionary, Locale } from "@/lib/i18n";
import { formatMoney, type Product } from "@/lib/products";
import { MAX_QTY, type OrderError } from "@/lib/shop-orders";
import { whatsappLink } from "@/lib/site";
import { submitOrder } from "../actions";

type Props = {
  product: Pick<Product, "id" | "price" | "currency">;
  locale: Locale;
  t: Dictionary["order"];
  /** Labels shared with the cargo forms (name, phone, email…). */
  form: Dictionary["cargo"]["form"];
  whatsappLabel: string;
};

const FIELDS: OrderError[] = ["name", "phone", "email", "qty", "notes"];

/** Orders one product: quantity and contact details. Nothing is paid here. */
export function OrderForm(props: Props) {
  // "Send another order" mounts a fresh form, which clears the fields and the last answer.
  const [round, setRound] = useState(0);
  return <Form key={round} {...props} onReset={() => setRound((n) => n + 1)} />;
}

function Form({ product, locale, t, form: f, whatsappLabel, onReset }: Props & { onReset: () => void }) {
  const [state, action, sending] = useActionState(submitOrder, undefined);
  const [qty, setQty] = useState("1");
  const formRef = useRef<HTMLFormElement>(null);
  const successRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (state?.ok) {
      successRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      successRef.current?.focus({ preventScroll: true });
    } else if (state && FIELDS.includes(state.error)) {
      const field = formRef.current?.elements.namedItem(state.error);
      if (field instanceof HTMLElement) field.focus();
    }
  }, [state]); // runs when a new answer comes back from the server

  if (state?.ok) {
    return (
      <div ref={successRef} tabIndex={-1} role="status" className={`${card} text-center focus:outline-none`}>
        <h2 className="text-xl font-extrabold text-ink">{t.success}</h2>
        <p className="mt-4 text-xs font-bold uppercase tracking-wider text-muted">{t.reference}</p>
        <p className="mt-1 text-3xl font-black tracking-wide text-navy-700">{state.reference}</p>
        <p className="mx-auto mt-4 max-w-md text-sm leading-relaxed text-muted">{t.successText}</p>
        <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <a
            href={whatsappLink(`${t.whatsappMessage} ${state.reference}.`)}
            className="inline-flex items-center gap-2 rounded-xl bg-leaf-600 px-5 py-3 text-sm font-bold text-white hover:bg-leaf-700"
          >
            <WhatsAppIcon className="size-4" /> {whatsappLabel}
          </a>
          <button type="button" onClick={onReset} className="text-sm font-semibold text-navy-600 hover:underline">{t.another}</button>
        </div>
      </div>
    );
  }

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    // Sent by hand (not <form action>) so a failed send keeps everything typed in.
    event.preventDefault();
    if (sending) return;
    const formData = new FormData(event.currentTarget);
    formData.set("product_id", product.id);
    formData.set("locale", locale);
    startTransition(() => action(formData));
  }

  const count = Number(qty);
  const total = product.price != null && Number.isInteger(count) && count >= 1 && count <= MAX_QTY ? product.price * count : null;

  return (
    <form ref={formRef} onSubmit={onSubmit} className={`relative ${card}`}>
      <h2 className="text-lg font-bold text-ink">{t.title}</h2>
      <p className="mt-1 text-sm text-muted">{t.hint}</p>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className={fieldLabel}>{t.qty} <Req label={f.required} /></span>
          <input name="qty" type="number" inputMode="numeric" required min={1} max={MAX_QTY} step={1} value={qty} onChange={(e) => setQty(e.target.value)} className={input} />
        </label>
        {product.price != null && (
          <div aria-live="polite">
            <span className={fieldLabel}>{t.total}</span>
            <p className="flex h-12 items-center text-xl font-extrabold text-navy-700">{total == null ? "–" : formatMoney(total, product.currency)}</p>
            <p className={hint}>{t.totalHint}</p>
          </div>
        )}
        <label className="block sm:col-span-2">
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
        <label className="block sm:col-span-2">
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
      <button type="submit" disabled={sending} className={`${primaryButton} mt-5 w-full`}>
        {sending ? <><Spinner /> {f.sending}</> : t.submit}
      </button>
      <p className="mt-3 text-xs text-muted">{f.privacy}</p>
    </form>
  );
}
