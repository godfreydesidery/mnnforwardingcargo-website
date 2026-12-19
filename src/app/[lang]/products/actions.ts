"use server";

import { after } from "next/server";
import { createPublicClient } from "@/lib/supabase/public";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { checkOrder, orderReference, toShopOrder, type OrderError } from "@/lib/shop-orders";
import { orderCustomerEmail, orderTeamEmail } from "@/lib/shop-emails";
import { emailSettings, sendEmail } from "@/lib/email";

export type OrderFormState = { ok: true; reference: string } | { ok: false; error: OrderError } | undefined;

/** Saves a Mkulima Shop order (priced by the database) and returns its number. */
export async function submitOrder(_prev: OrderFormState, formData: FormData): Promise<OrderFormState> {
  // Hidden field that people never see. Bots fill it in; they get a polite answer and nothing is saved.
  if (String(formData.get("website") ?? "").trim()) return { ok: true, reference: orderReference(0) };

  const checked = checkOrder(formData);
  if ("error" in checked) return { ok: false, error: checked.error };
  if (!isSupabaseConfigured) return { ok: false, error: "notConfigured" };

  const d = checked.data;
  const { data, error } = await createPublicClient().rpc("submit_mnn_shop_order", {
    p_product_id: d.productId,
    p_qty: d.qty,
    p_name: d.name,
    p_phone: d.phone,
    p_email: d.email,
    p_locale: d.locale,
    p_notes: d.notes,
  });
  if (error || !data) {
    const message = error?.message ?? "nothing returned";
    if (message.includes("unavailable")) return { ok: false, error: "unavailable" };
    if (message.includes("too many requests")) return { ok: false, error: "rateLimit" };
    console.error(`Could not save shop order: ${message}`);
    return { ok: false, error: "generic" };
  }

  const order = toShopOrder(data);
  const reference = orderReference(order.id);
  // Emails go out after the customer has their answer, so a slow or failed email never holds up or loses an order.
  after(() =>
    Promise.all([
      sendEmail(orderTeamEmail(order, emailSettings.to), `team notice for ${reference}`),
      sendEmail(orderCustomerEmail(order, emailSettings.to), `customer confirmation for ${reference}`),
    ]),
  );
  return { ok: true, reference };
}
