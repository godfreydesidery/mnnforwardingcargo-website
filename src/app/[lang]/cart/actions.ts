"use server";

import { headers } from "next/headers";
import { createPublicClient } from "@/lib/supabase/public";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { isSecretKeyConfigured } from "@/lib/supabase/secret";
import { checkCheckout, orderReference, toShopOrder, type CheckoutError } from "@/lib/shop-orders";
import { createCheckoutSession, isStripeConfigured } from "@/lib/stripe";
import { site } from "@/lib/site";

export type CheckoutState = { ok: true; url: string } | { ok: false; error: CheckoutError } | undefined;

/** The address the visitor is on (so testing on another address comes back there), else the live one. */
async function origin() {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  if (!host) return site.url;
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

/**
 * Saves the cart as an unpaid order (priced by the database) and opens Stripe's payment
 * page for it. The order is marked paid later, once Stripe confirms (src/lib/payments.ts).
 */
export async function startCheckout(_prev: CheckoutState, formData: FormData): Promise<CheckoutState> {
  // Hidden field that people never see. Bots fill it in, and nothing is saved.
  if (String(formData.get("website") ?? "").trim()) return { ok: false, error: "generic" };

  const checked = checkCheckout(formData);
  if ("error" in checked) return { ok: false, error: checked.error };
  if (!isSupabaseConfigured || !isStripeConfigured || !isSecretKeyConfigured) return { ok: false, error: "notConfigured" };

  const d = checked.data;
  const { data, error } = await createPublicClient().rpc("start_mnn_checkout", {
    p_items: d.items,
    p_name: d.name,
    p_phone: d.phone,
    p_email: d.email,
    p_locale: d.locale,
    p_notes: d.notes,
  });
  if (error || !data) {
    const message = error?.message ?? "nothing returned";
    if (message.includes("unavailable")) return { ok: false, error: "unavailable" };
    if (message.includes("invalid cart")) return { ok: false, error: "cart" };
    if (message.includes("too many requests")) return { ok: false, error: "rateLimit" };
    console.error(`Could not save checkout: ${message}`);
    return { ok: false, error: "generic" };
  }

  const order = toShopOrder(data);
  const session = await createCheckoutSession(order, await origin());
  if (!session?.url) {
    console.error(`Could not open a Stripe payment for ${orderReference(order.id)}.`);
    return { ok: false, error: "generic" };
  }
  return { ok: true, url: session.url };
}
