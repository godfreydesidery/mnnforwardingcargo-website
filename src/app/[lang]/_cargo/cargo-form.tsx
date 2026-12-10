"use client";

import { useActionState, useEffect, useRef, useState, startTransition, type ReactNode } from "react";
import { Spinner } from "@/components/spinner";
import { WhatsAppIcon } from "@/components/icons";
import { whatsappLink } from "@/lib/site";
import type { CargoError, CargoKind, CargoMode } from "@/lib/cargo";
import type { Dictionary, Locale } from "@/lib/i18n";
import { submitCargoRequest } from "./actions";
import { card, fieldLabel, input, primaryButton } from "@/components/form-ui";

export type CargoText = Dictionary["cargo"];

// Which field to jump to when the server says something is wrong.
const FIELD_FOR_ERROR: Partial<Record<CargoError, string>> = {
  name: "name",
  phone: "phone",
  email: "email",
  route: "from",
  container: "container",
  notes: "notes",
};

type Props = {
  mode: CargoMode;
  kind: CargoKind;
  locale: Locale;
  t: CargoText;
  items: unknown[];
  /** True while photos are still uploading: sending waits. */
  busy?: boolean;
  /** Called when the customer starts another request, to clear the items. */
  onReset?: () => void;
  children: ReactNode;
};

/**
 * The parts all cargo forms (air and sea, order and freight) share: contact details, the send button,
 * error messages and the "request received" screen. The items section is
 * passed in as children, and its rows as `items` (sent as JSON).
 */
export function CargoForm(props: Props) {
  // "Send another request" mounts a fresh form, which clears the fields and the last answer.
  const [round, setRound] = useState(0);
  const reset = () => {
    props.onReset?.();
    setRound((n) => n + 1);
  };
  return <Form key={round} {...props} onReset={reset} />;
}

function Form({ mode, kind, locale, t, items, busy, onReset, children }: Props) {
  const [state, action, sending] = useActionState(submitCargoRequest, undefined);
  const formRef = useRef<HTMLFormElement>(null);
  const errorRef = useRef<HTMLParagraphElement>(null);
  const successRef = useRef<HTMLDivElement>(null);
  const f = t.form;

  useEffect(() => {
    if (state?.ok) {
      successRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      successRef.current?.focus({ preventScroll: true });
    } else if (state?.error) {
      const field = FIELD_FOR_ERROR[state.error];
      const target = field ? formRef.current?.elements.namedItem(field) : null;
      // A group of radio buttons comes back as a list: focus the first one.
      const element = target instanceof RadioNodeList ? target[0] : target;
      if (element instanceof HTMLElement) element.focus();
      else errorRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, [state]); // runs when a new answer comes back from the server

  if (state?.ok) {
    const s = t.success;
    return (
      <div ref={successRef} tabIndex={-1} role="status" className={`${card} scroll-mt-4 text-center focus:outline-none`}>
        <div className="mx-auto grid size-14 place-items-center rounded-full bg-leaf-50 text-leaf-600">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="size-7" aria-hidden="true">
            <path d="m5 12 5 5L20 7" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
        <h2 className="mt-4 text-xl font-extrabold text-ink">{s.title}</h2>
        <p className="mt-4 text-xs font-bold uppercase tracking-wider text-muted">{s.reference}</p>
        <p className="mt-1 text-3xl font-black tracking-wide text-navy-700">{state.reference}</p>
        <p className="mx-auto mt-4 max-w-md text-sm leading-relaxed text-muted">{s.text}</p>
        <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <a
            href={whatsappLink(`${t[mode].whatsappMessage} ${state.reference}.`)}
            className="inline-flex items-center gap-2 rounded-xl bg-leaf-600 px-5 py-3 text-sm font-bold text-white hover:bg-leaf-700"
          >
            <WhatsAppIcon className="size-4" /> {s.whatsapp}
          </a>
          <button type="button" onClick={onReset} className="text-sm font-semibold text-navy-600 hover:underline">
            {s.another}
          </button>
        </div>
      </div>
    );
  }

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    // Sent by hand (not <form action>) so a failed send keeps everything typed in.
    event.preventDefault();
    if (busy || sending) return;
    const formData = new FormData(event.currentTarget);
    formData.set("mode", mode);
    formData.set("kind", kind);
    formData.set("items", JSON.stringify(items));
    formData.set("locale", locale);
    startTransition(() => action(formData));
  }

  const error = state && !state.ok ? t.errors[state.error] : "";

  return (
    <form ref={formRef} onSubmit={onSubmit} className="space-y-5">
      {children}

      <section className={card}>
        <h2 className="text-lg font-bold text-ink">{f.contactTitle}</h2>
        <p className="mt-1 text-sm text-muted">{f.contactHint}</p>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className="block sm:col-span-2">
            <span className={fieldLabel}>{f.name} <Req label={f.required} /></span>
            <input name="name" required minLength={2} maxLength={120} autoComplete="name" className={input} />
          </label>
          <label className="block">
            <span className={fieldLabel}>{f.phone} <Req label={f.required} /></span>
            <input
              name="phone"
              type="tel"
              required
              inputMode="tel"
              autoComplete="tel"
              pattern="\+?[0-9\s\(\)\-]{7,20}"
              placeholder={f.phonePlaceholder}
              className={input}
            />
          </label>
          <label className="block">
            <span className={fieldLabel}>{f.email} <Req label={f.required} /></span>
            <input name="email" type="email" required maxLength={200} autoComplete="email" placeholder={f.emailPlaceholder} className={input} />
          </label>
          <label className="block sm:col-span-2">
            <span className={fieldLabel}>{f.notes}</span>
            <textarea name="notes" rows={3} maxLength={2000} placeholder={f.notesPlaceholder} className={`${input} h-auto py-3`} />
          </label>
        </div>
        {/* Left empty by people (it is hidden); bots fill it in. */}
        <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
          <label>
            Website <input name="website" tabIndex={-1} autoComplete="off" />
          </label>
        </div>
      </section>

      {error && (
        <p ref={errorRef} role="alert" className="rounded-xl bg-red-50 p-3 text-sm font-medium text-red-800">
          {error}
        </p>
      )}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <button type="submit" disabled={sending || busy} className={`${primaryButton} w-full sm:w-auto`}>
          {sending ? <><Spinner /> {f.sending}</> : busy ? <><Spinner /> {f.waitPhotos}</> : f.submit}
        </button>
        <p className="text-xs text-muted">{f.privacy}</p>
      </div>
    </form>
  );
}

/** The red star after a required field's label. */
export function Req({ label }: { label: string }) {
  return (
    <span className="text-red-700" title={label}>
      *<span className="sr-only"> ({label})</span>
    </span>
  );
}
