import { confirmPayment } from "@/lib/payments";
import { verifyWebhook } from "@/lib/stripe";

// Stripe calls this after a payment (Stripe Dashboard -> Developers -> Webhooks, the
// address https://<site>/api/stripe/webhook, events checkout.session.completed and
// checkout.session.async_payment_succeeded). It marks the order paid even if the
// customer closed the page before coming back to the website. See README, "Card payments".
const EVENTS = ["checkout.session.completed", "checkout.session.async_payment_succeeded"];

export async function POST(request: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET?.trim();
  if (!secret) return new Response("The webhook is not set up (STRIPE_WEBHOOK_SECRET).", { status: 503 });

  const body = await request.text();
  if (!verifyWebhook(body, request.headers.get("stripe-signature"), secret)) {
    return new Response("Invalid signature.", { status: 400 });
  }

  let event: { type?: string; data?: { object?: { id?: string } } };
  try {
    event = JSON.parse(body);
  } catch {
    return new Response("Invalid body.", { status: 400 });
  }
  const sessionId = event.data?.object?.id;
  if (event.type && EVENTS.includes(event.type) && sessionId) {
    // The session is read again from Stripe, so only its id is taken from the call.
    const result = await confirmPayment(sessionId);
    // Stripe tries again later when the answer is not 2xx.
    if (!result) return new Response("Could not confirm the payment.", { status: 500 });
  }
  return Response.json({ received: true });
}
