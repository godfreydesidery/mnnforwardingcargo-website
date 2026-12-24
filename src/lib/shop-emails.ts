// The two emails sent when an Organic Farm Shop order has been paid:
//   1. to MNN: every detail, with Reply-To set to the customer
//   2. to the customer: a receipt in their language, with Reply-To set to MNN
// Pure functions (no sending here). Sending is in email.ts.

import { dictionaries } from "./i18n";
import { formatKg, formatMoney, KIND_LABELS } from "./products";
import { itemsSummary, orderReference, type OrderItem, type ShopOrder } from "./shop-orders";
import { site } from "./site";
import { cell, esc, GREEN, layout, MUTED, NAVY, oneLine, referenceBox, sectionTitle, table, type Email } from "./email-layout";

const rows = (pairs: [string, string][]) =>
  table("", pairs.map(([k, v]) => `<tr>${cell(`<span style="color:${MUTED};">${esc(k)}</span>`, "width:120px;")}${cell(v)}</tr>`).join(""));

/** "Avocados (10 kg box)". */
const itemName = (i: OrderItem) => {
  const details = [i.weight_kg != null ? formatKg(i.weight_kg) : "", i.unit].filter(Boolean).join(" ");
  return details ? `${i.name} (${details})` : i.name;
};

const money = (o: ShopOrder, value: number | null) => (value == null ? "–" : formatMoney(value, o.currency));

/** The products as a table: name (and kind), quantity, line total. */
function itemsTable(o: ShopOrder, kindLabel: (i: OrderItem) => string) {
  return table(
    "",
    o.items
      .map(
        (i) =>
          `<tr>${cell(`<strong>${esc(itemName(i))}</strong><br><span style="color:${MUTED};font-size:13px;">${esc(kindLabel(i))} · ${esc(money(o, i.price))}</span>`)}${cell(
            `× ${i.qty}`,
            "width:60px;",
          )}${cell(`<strong>${esc(money(o, i.total))}</strong>`, "width:90px;text-align:right;")}</tr>`,
      )
      .join(""),
  );
}

const itemLines = (o: ShopOrder, kindLabel: (i: OrderItem) => string) =>
  o.items.map((i) => `${i.qty} × ${oneLine(itemName(i))} (${kindLabel(i)}): ${money(o, i.total)}`);

/** 1. To MNN (English, like the admin panel). */
export function orderTeamEmail(o: ShopOrder, to: string[]): Email {
  const ref = orderReference(o.id);
  const heading = `New paid order ${ref}`;
  const adminLink = `${site.url}/admin/orders/${o.id}`;
  const kind = (i: OrderItem) => KIND_LABELS[i.kind];
  const totals: [string, string][] = [["Total paid", `<strong style="color:${GREEN};">${esc(money(o, o.total))}</strong>`]];
  if (o.total_weight_kg != null) totals.push(["For Order weight", esc(formatKg(o.total_weight_kg))]);

  const body = `${referenceBox("Organic Farm Shop order, paid by card", ref)}
${sectionTitle("Products")}${itemsTable(o, kind)}
${rows(totals)}
${sectionTitle("Customer")}${rows([
    ["Name", esc(o.name)],
    ["Phone", `<a href="tel:${esc(o.phone.replace(/[^\d+]/g, ""))}" style="color:${NAVY};">${esc(o.phone)}</a>`],
    ["Email", `<a href="mailto:${esc(o.email)}" style="color:${NAVY};">${esc(o.email)}</a>`],
    ["Language", o.locale === "sw" ? "Swahili" : "English"],
  ])}
${o.notes ? sectionTitle("Customer’s note") + `<p style="margin:0;white-space:pre-line;">${esc(o.notes)}</p>` : ""}
<p style="margin:24px 0 0;"><a href="${esc(adminLink)}" style="display:inline-block;background:${GREEN};color:#ffffff;text-decoration:none;font-weight:bold;padding:12px 20px;border-radius:8px;">Open in admin</a></p>
<p style="margin:12px 0 0;font-size:13px;color:${MUTED};">Press Reply to answer ${esc(o.name)} directly. Delivery is not included in the price: arrange it with the customer.</p>`;

  const text = [
    heading,
    "",
    ...itemLines(o, kind),
    `Total paid: ${money(o, o.total)}`,
    o.total_weight_kg != null ? `For Order weight: ${formatKg(o.total_weight_kg)}` : "",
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
    subject: `${heading}: ${oneLine(itemsSummary(o.items)).slice(0, 120)}`,
    html: layout("en", heading, body, `Sent by the ${esc(site.name)} website.`, "Organic Farm Shop"),
    text,
    replyTo: [o.email],
  };
}

/**
 * 2. To the customer, in their language. It leaves out the note, so the checkout can't
 * be used to send someone else an email with a stranger's message.
 */
export function orderCustomerEmail(o: ShopOrder, replyTo: string[]): Email {
  const dict = dictionaries[o.locale];
  const e = dict.orderEmail;
  const ref = orderReference(o.id);
  const firstName = oneLine(o.name).split(" ")[0].slice(0, 40);
  const kind = (i: OrderItem) => dict.shop[i.kind].title;
  const totals: [string, string][] = [[e.total, money(o, o.total)]];
  if (o.total_weight_kg != null) totals.push([e.weight, formatKg(o.total_weight_kg)]);

  const body = `<p style="margin:0 0 12px;">${esc(dict.cargoEmail.greeting(firstName))}</p>
<p style="margin:0 0 16px;">${esc(e.intro)}</p>
${referenceBox(e.reference, ref)}
${sectionTitle(e.orderTitle)}${itemsTable(o, kind)}
${rows(totals.map(([k, v]) => [k, `<strong>${esc(v)}</strong>`]))}
<p style="margin:8px 0 0;font-size:13px;color:${MUTED};">${esc(dict.cart.deliveryNote)}</p>
${sectionTitle(dict.cargoEmail.nextTitle)}
<ol style="margin:0;padding-left:20px;">${e.next.map((s) => `<li style="margin:0 0 4px;">${esc(s)}</li>`).join("")}</ol>
<p style="margin:20px 0 0;">${esc(dict.cargoEmail.questions(site.phoneDisplay))}</p>
<p style="margin:16px 0 0;">${esc(e.signoff)}<br><span style="color:${MUTED};font-size:13px;">${esc(site.legalName)} · ${esc(dict.address)}</span></p>`;

  const text = [
    dict.cargoEmail.greeting(firstName),
    "",
    e.intro,
    "",
    `${e.reference}: ${ref}`,
    "",
    ...itemLines(o, kind),
    ...totals.map(([k, v]) => `${k}: ${v}`),
    dict.cart.deliveryNote,
    "",
    `${dict.cargoEmail.nextTitle}:`,
    ...e.next.map((s, n) => `${n + 1}. ${s}`),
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
    html: layout(o.locale, e.subject(ref), body, esc(e.notYou), "Organic Farm Shop"),
    text,
    replyTo,
  };
}
