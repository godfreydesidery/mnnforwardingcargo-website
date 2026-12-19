// The two emails sent when a Mkulima Shop order comes in:
//   1. to MNN: every detail, with Reply-To set to the customer
//   2. to the customer: a confirmation in their language, with Reply-To set to MNN
// Pure functions (no sending here). Sending is in email.ts.

import { dictionaries } from "./i18n";
import { formatMoney, formatPrice, KIND_LABELS } from "./products";
import { orderReference, type ShopOrder } from "./shop-orders";
import { site } from "./site";
import { cell, esc, GREEN, layout, MUTED, NAVY, oneLine, referenceBox, sectionTitle, table, type Email } from "./email-layout";

export type NewShopOrder = Omit<ShopOrder, "status" | "admin_notes" | "created_at">;

const rows = (pairs: [string, string][]) =>
  table("", pairs.map(([k, v]) => `<tr>${cell(`<span style="color:${MUTED};">${esc(k)}</span>`, "width:120px;")}${cell(v)}</tr>`).join(""));

/** 1. To MNN (English, like the admin panel). */
export function orderTeamEmail(o: NewShopOrder, to: string[]): Email {
  const ref = orderReference(o.id);
  const heading = `New shop order ${ref}`;
  const adminLink = `${site.url}/admin/orders/${o.id}`;
  const price = formatPrice(o, "No price set");
  const total = o.total == null ? "To be agreed" : formatMoney(o.total, o.currency);

  const body = `${referenceBox("Mkulima Shop order", ref)}
${sectionTitle("Product")}${rows([
    ["Product", `<strong>${esc(o.product_name)}</strong>`],
    ["Type", esc(KIND_LABELS[o.kind])],
    ["Quantity", `<strong>${o.qty}</strong>`],
    ["Price", esc(price)],
    ["Total", `<strong style="color:${GREEN};">${esc(total)}</strong>`],
  ])}
${sectionTitle("Customer")}${rows([
    ["Name", esc(o.name)],
    ["Phone", `<a href="tel:${esc(o.phone.replace(/[^\d+]/g, ""))}" style="color:${NAVY};">${esc(o.phone)}</a>`],
    ["Email", `<a href="mailto:${esc(o.email)}" style="color:${NAVY};">${esc(o.email)}</a>`],
    ["Language", o.locale === "sw" ? "Swahili" : "English"],
  ])}
${o.notes ? sectionTitle("Customer’s note") + `<p style="margin:0;white-space:pre-line;">${esc(o.notes)}</p>` : ""}
<p style="margin:24px 0 0;"><a href="${esc(adminLink)}" style="display:inline-block;background:${GREEN};color:#ffffff;text-decoration:none;font-weight:bold;padding:12px 20px;border-radius:8px;">Open in admin</a></p>
<p style="margin:12px 0 0;font-size:13px;color:${MUTED};">Press Reply to answer ${esc(o.name)} directly.</p>`;

  const text = [
    heading,
    "",
    `Product: ${oneLine(o.product_name)} (${KIND_LABELS[o.kind]})`,
    `Quantity: ${o.qty}`,
    `Price: ${price}`,
    `Total: ${total}`,
    "",
    `Name: ${oneLine(o.name)}`,
    `Phone: ${oneLine(o.phone)}`,
    `Email: ${o.email}`,
    `Language: ${o.locale === "sw" ? "Swahili" : "English"}`,
    o.notes ? `\nNote:\n${o.notes}` : "",
    "",
    `Open in admin: ${adminLink}`,
  ].join("\n");

  return {
    to,
    subject: `${heading}: ${o.qty} × ${oneLine(o.product_name)}`,
    html: layout("en", heading, body, `Sent by the ${esc(site.name)} website.`, "Mkulima Shop"),
    text,
    replyTo: [o.email],
  };
}

/**
 * 2. To the customer, in their language. It leaves out the note, so the form can't
 * be used to send someone else an email with a stranger's message.
 */
export function orderCustomerEmail(o: NewShopOrder, replyTo: string[]): Email {
  const dict = dictionaries[o.locale];
  const e = dict.orderEmail;
  const ref = orderReference(o.id);
  const firstName = oneLine(o.name).split(" ")[0].slice(0, 40);
  const facts: [string, string][] = [
    [e.product, o.product_name],
    [dict.order.qty, String(o.qty)],
    [e.price, formatPrice(o, dict.product.askPrice)],
  ];
  if (o.total != null) facts.push([dict.order.total, formatMoney(o.total, o.currency)]);
  const next = e.next[o.kind];

  const body = `<p style="margin:0 0 12px;">${esc(dict.cargoEmail.greeting(firstName))}</p>
<p style="margin:0 0 16px;">${esc(e.intro)}</p>
${referenceBox(e.reference, ref)}
${sectionTitle(e.orderTitle)}${rows(facts.map(([k, v]) => [k, `<strong>${esc(v)}</strong>`]))}
${sectionTitle(dict.cargoEmail.nextTitle)}
<ol style="margin:0;padding-left:20px;">${next.map((s) => `<li style="margin:0 0 4px;">${esc(s)}</li>`).join("")}</ol>
<p style="margin:20px 0 0;">${esc(dict.cargoEmail.questions(site.phoneDisplay))}</p>
<p style="margin:16px 0 0;">${esc(e.signoff)}<br><span style="color:${MUTED};font-size:13px;">${esc(site.legalName)} · ${esc(dict.address)}</span></p>`;

  const text = [
    dict.cargoEmail.greeting(firstName),
    "",
    e.intro,
    "",
    `${e.reference}: ${ref}`,
    "",
    ...facts.map(([k, v]) => `${k}: ${oneLine(v)}`),
    "",
    `${dict.cargoEmail.nextTitle}:`,
    ...next.map((s, n) => `${n + 1}. ${s}`),
    "",
    dict.cargoEmail.questions(site.phoneDisplay),
    "",
    e.signoff,
    site.legalName,
    "",
    e.notYou,
  ].join("\n");

  return {
    to: [o.email],
    subject: e.subject(ref),
    html: layout(o.locale, e.subject(ref), body, esc(e.notYou), "Mkulima Shop"),
    text,
    replyTo,
  };
}
