import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "@/components/app-link";
import { WhatsAppIcon } from "@/components/icons";
import { PageTransition } from "@/components/page-transition";
import { card, primaryButton } from "@/components/form-ui";
import { getI18n } from "@/lib/locale";
import { confirmPayment } from "@/lib/payments";
import { orderReference } from "@/lib/shop-orders";
import { whatsappLink } from "@/lib/site";
import { ClearCart } from "./clear-cart";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.paid.title, robots: { index: false } };
}

/** Where Stripe sends customers after paying (?session_id=…). */
export default function PaidPage(props: PageProps<"/[lang]/cart/paid">) {
  return (
    <PageTransition>
      <div className="mx-auto max-w-xl px-4 py-10 sm:py-14">
        <Suspense fallback={<div className={`${card} h-64 animate-pulse`} aria-busy="true" />}>
          <Result searchParams={props.searchParams} />
        </Suspense>
      </div>
    </PageTransition>
  );
}

async function Result({ searchParams }: Pick<PageProps<"/[lang]/cart/paid">, "searchParams">) {
  const [{ locale, t }, params] = await Promise.all([getI18n(), searchParams]);
  const raw = params.session_id;
  const sessionId = (Array.isArray(raw) ? raw[0] : raw) ?? "";
  // Asks Stripe directly, so the order is marked paid even before Stripe's webhook arrives.
  const result = sessionId ? await confirmPayment(sessionId) : null;
  const ref = result ? orderReference(result.order.id) : null;
  const paid = Boolean(result?.paid);

  return (
    <div role="status" className={`${card} text-center`}>
      {paid && <ClearCart />}
      <h1 className="text-2xl font-extrabold text-ink">{paid ? t.paid.title : t.paid.pendingTitle}</h1>
      {ref && (
        <>
          <p className="mt-4 text-xs font-bold uppercase tracking-wider text-muted">{t.paid.reference}</p>
          <p className="mt-1 text-3xl font-black tracking-wide text-navy-700">{ref}</p>
        </>
      )}
      <p className="mx-auto mt-4 max-w-md text-sm leading-relaxed text-muted">{paid ? t.paid.text : t.paid.pendingText}</p>
      <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
        <a
          href={whatsappLink(ref ? `${t.paid.whatsappMessage} ${ref}.` : t.msg.question)}
          className="inline-flex items-center gap-2 rounded-xl border-2 border-leaf-600 px-5 py-3 text-sm font-bold text-leaf-700 hover:bg-leaf-50"
        >
          <WhatsAppIcon className="size-4" /> {t.header.askOn}
        </a>
        <Link href={`/${locale}`} className={primaryButton}>{t.paid.continue}</Link>
      </div>
    </div>
  );
}
