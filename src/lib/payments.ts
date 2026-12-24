import "server-only";
import { after } from "next/server";
import { emailSettings, sendEmail } from "./email";
import { orderCustomerEmail, orderTeamEmail } from "./shop-emails";
import { orderReference, SHOP_ORDER_COLUMNS, toShopOrder, type ShopOrder } from "./shop-orders";
import { getCheckoutSession, toPence } from "./stripe";
import { createSecretClient, isSecretKeyConfigured } from "./supabase/secret";

/**
 * Marks an order paid once Stripe says so. Called from the page customers return to
 * after paying, and from Stripe's webhook (in case they close the page first), so it is
 * safe to call twice: the order is only marked, and the emails only sent, the first time.
 *
 * Nothing from the browser is trusted: the session is read from Stripe with the secret
 * key, and its amount must match the order's total. Returns null if the session or the
 * order can't be found.
 */
export async function confirmPayment(sessionId: string): Promise<{ order: ShopOrder; paid: boolean } | null> {
  if (!isSecretKeyConfigured) {
    console.error("Can't confirm payments: SUPABASE_SECRET_KEY is not set.");
    return null;
  }
  const session = await getCheckoutSession(sessionId);
  const orderId = Number(session?.metadata?.order_id);
  if (!session || !Number.isInteger(orderId)) return null;

  const db = createSecretClient();
  const { data, error } = await db.from("mnn_shop_orders").select(SHOP_ORDER_COLUMNS).eq("id", orderId).maybeSingle();
  if (error || !data) {
    console.error(`Payment ${session.id}: order ${orderId} not found${error ? ` (${error.message})` : ""}.`);
    return null;
  }
  const order = toShopOrder(data);
  if (order.payment_status === "paid") return { order, paid: true };
  if (session.payment_status !== "paid") return { order, paid: false };
  if (session.currency !== "gbp" || order.total == null || session.amount_total !== toPence(order.total)) {
    console.error(`Payment ${session.id} for ${orderReference(order.id)}: amount ${session.amount_total} ${session.currency} does not match the order.`);
    return { order, paid: false };
  }

  // Only the call that changes "unpaid" to "paid" gets the row back, so only one sends the emails.
  const { data: updated, error: updateError } = await db
    .from("mnn_shop_orders")
    .update({ payment_status: "paid", paid_at: new Date().toISOString(), stripe_session_id: session.id })
    .eq("id", orderId)
    .eq("payment_status", "unpaid")
    .select(SHOP_ORDER_COLUMNS)
    .maybeSingle();
  if (updateError) {
    console.error(`Could not mark ${orderReference(order.id)} paid: ${updateError.message}`);
    return null;
  }
  if (!updated) return { order, paid: true };

  const paid = toShopOrder(updated);
  const ref = orderReference(paid.id);
  // After the answer, so a slow or failed email never holds up the customer.
  after(() =>
    Promise.all([
      sendEmail(orderTeamEmail(paid, emailSettings.to), `team notice for ${ref}`),
      sendEmail(orderCustomerEmail(paid, emailSettings.to), `customer receipt for ${ref}`),
    ]),
  );
  return { order: paid, paid: true };
}
