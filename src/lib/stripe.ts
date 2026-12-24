import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { formatKg } from "./products";
import { orderReference, type ShopOrder } from "./shop-orders";

// Card payments through Stripe Checkout (Stripe's own payment page), with plain HTTPS
// calls like the email code. Settings (Vercel -> Settings -> Environment Variables; see README):
//   STRIPE_SECRET_KEY      turns card payment on (sk_live_... or, for testing, sk_test_...)
//   STRIPE_WEBHOOK_SECRET  whsec_... from the webhook Stripe calls after a payment (/api/stripe/webhook)
const API = "https://api.stripe.com/v1";
const secretKey = process.env.STRIPE_SECRET_KEY?.trim() ?? "";

export const isStripeConfigured = Boolean(secretKey);

/** The parts of a Checkout Session the website uses. */
export type CheckoutSession = {
  id: string;
  url: string | null;
  payment_status: "paid" | "unpaid" | "no_payment_required";
  amount_total: number | null;
  currency: string | null;
  metadata: Record<string, string> | null;
};

async function call(path: string, body?: URLSearchParams): Promise<CheckoutSession | null> {
  try {
    const response = await fetch(`${API}${path}`, {
      method: body ? "POST" : "GET",
      headers: { Authorization: `Bearer ${secretKey}`, ...(body ? { "Content-Type": "application/x-www-form-urlencoded" } : {}) },
      body,
      cache: "no-store",
    });
    const json = await response.json();
    if (!response.ok) {
      console.error(`Stripe ${path} failed (${response.status}): ${json?.error?.message ?? "no message"}`);
      return null;
    }
    return json as CheckoutSession;
  } catch (e) {
    console.error(`Stripe ${path} failed: ${e instanceof Error ? e.message : e}`);
    return null;
  }
}

/** Pence, as Stripe counts. Prices have at most 2 decimals. */
export const toPence = (pounds: number) => Math.round(pounds * 100);

/**
 * Opens a payment for a saved (unpaid) order. Each product is a line on Stripe's page,
 * so the customer sees what they pay for. Returns null if Stripe refused.
 */
export async function createCheckoutSession(order: ShopOrder, origin: string): Promise<CheckoutSession | null> {
  const ref = orderReference(order.id);
  const p = new URLSearchParams({
    mode: "payment",
    "payment_method_types[0]": "card",
    customer_email: order.email,
    client_reference_id: String(order.id),
    "metadata[order_id]": String(order.id),
    "metadata[reference]": ref,
    "payment_intent_data[metadata][order_id]": String(order.id),
    "payment_intent_data[metadata][reference]": ref,
    "payment_intent_data[description]": `Organic Farm Shop order ${ref}`,
    // Stripe fills in {CHECKOUT_SESSION_ID} itself.
    success_url: `${origin}/${order.locale}/cart/paid?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${origin}/${order.locale}/cart?cancelled=1`,
    locale: order.locale === "sw" ? "auto" : "en-GB",
  });
  order.items.forEach((item, n) => {
    const details = [item.weight_kg != null ? formatKg(item.weight_kg) : "", item.unit].filter(Boolean).join(" ");
    p.set(`line_items[${n}][quantity]`, String(item.qty));
    p.set(`line_items[${n}][price_data][currency]`, "gbp");
    p.set(`line_items[${n}][price_data][unit_amount]`, String(toPence(item.price ?? 0)));
    p.set(`line_items[${n}][price_data][product_data][name]`, details ? `${item.name} (${details})` : item.name);
  });
  return call("/checkout/sessions", p);
}

export async function getCheckoutSession(id: string): Promise<CheckoutSession | null> {
  if (!/^cs_[A-Za-z0-9_]{10,250}$/.test(id)) return null;
  return call(`/checkout/sessions/${id}`);
}

/**
 * Checks that a webhook call really comes from Stripe: the Stripe-Signature header is
 * "t=<time>,v1=<signature>,…", where the signature is an HMAC of "<time>.<body>" with the
 * webhook secret. Calls older than 5 minutes are refused, so a copied call can't be replayed.
 */
export function verifyWebhook(body: string, header: string | null, secret: string): boolean {
  if (!header) return false;
  const parts = header.split(",").map((part) => part.split("=") as [string, string]);
  const time = Number(parts.find(([k]) => k === "t")?.[1]);
  const signatures = parts.filter(([k]) => k === "v1").map(([, v]) => v);
  if (!Number.isFinite(time) || signatures.length === 0) return false;
  if (Math.abs(Date.now() / 1000 - time) > 300) return false;

  const expected = Buffer.from(createHmac("sha256", secret).update(`${time}.${body}`).digest("hex"));
  return signatures.some((signature) => {
    const given = Buffer.from(signature);
    return given.length === expected.length && timingSafeEqual(given, expected);
  });
}
