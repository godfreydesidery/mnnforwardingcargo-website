// The two emails sent when a cargo form (air or sea, order or freight) is submitted:
//   1. to MNN: every detail, with Reply-To set to the customer, so "Reply" answers them
//   2. to the customer: a confirmation in their language, with Reply-To set to MNN
// Pure functions (no sending here), so they are easy to check. Sending is in email.ts.

import {
  cargoReference,
  cargoTitle,
  CONTAINER_LABELS,
  formatFreight,
  formatKg,
  freightTotals,
  type CargoSubmission,
  type FreightItem,
  type OrderItem,
} from "./cargo";
import { dictionaries } from "./i18n";
import { site } from "./site";
import { cell, esc, GREEN, headCell, layout, MUTED, NAVY, oneLine, referenceBox, sectionTitle, table, type Email } from "./email-layout";

export type { Email };

export type SavedRequest = CargoSubmission & { id: number };

const size = (i: FreightItem) => `${i.length} × ${i.width} × ${i.height}`;

// ---------------------------------------------------------------------------
// 1. To MNN (English, like the admin panel)
// ---------------------------------------------------------------------------
export function teamEmail(r: SavedRequest, to: string[]): Email {
  const ref = cargoReference(r.kind, r.id, r.mode);
  const adminLink = `${site.url}/admin/requests/${r.id}`;
  const isOrder = r.kind === "order";
  const totals = isOrder ? null : freightTotals(r.items as FreightItem[], r.mode);
  const heading = `New ${r.mode} ${isOrder ? "cargo order" : "freight request"} ${ref}`;
  const container = r.container ? CONTAINER_LABELS[r.container] : "";
  const volumeLabel = r.mode === "sea" ? "Total volume" : "Volume weight";

  const subject = isOrder
    ? `${heading}: ${oneLine(r.name)} (${r.items.length} item${r.items.length === 1 ? "" : "s"})`
    : `${heading}: ${oneLine(r.from ?? "")} → ${oneLine(r.to ?? "")}, ${formatFreight(totals!.chargeable, r.mode)}${container ? `, ${container}` : ""}`;

  const contactRows = [
    ["Name", esc(r.name)],
    ["Phone", `<a href="tel:${esc(r.phone.replace(/[^\d+]/g, ""))}" style="color:${NAVY};">${esc(r.phone)}</a>`],
    ["Email", `<a href="mailto:${esc(r.email)}" style="color:${NAVY};">${esc(r.email)}</a>`],
    ["Language", r.locale === "sw" ? "Swahili" : "English"],
  ]
    .map(([k, v]) => `<tr>${cell(`<span style="color:${MUTED};">${k}</span>`, "width:90px;")}${cell(v)}</tr>`)
    .join("");

  let items: string;
  let itemsText: string;
  if (isOrder) {
    const list = r.items as OrderItem[];
    items =
      sectionTitle(`Items to buy (${list.length})`) +
      table(
        headCell("Item") + headCell("Qty", "text-align:right;"),
        list
          .map((i, n) => {
            const extra = [
              i.link ? `<a href="${esc(i.link)}" style="color:${NAVY};word-break:break-all;">${esc(i.link)}</a>` : "",
              i.photos.length ? `<span style="color:${MUTED};">${i.photos.length} photo${i.photos.length === 1 ? "" : "s"}: open in admin to see</span>` : "",
            ].filter(Boolean);
            return `<tr>${cell(`<strong>${n + 1}. ${esc(i.name)}</strong>${extra.map((e) => `<br>${e}`).join("")}`)}${cell(`<strong>${i.qty}</strong>`, "text-align:right;white-space:nowrap;")}</tr>`;
          })
          .join(""),
      );
    itemsText = list
      .map((i, n) => `${n + 1}. ${oneLine(i.name)} × ${i.qty}${i.link ? `\n   ${i.link}` : ""}${i.photos.length ? `\n   ${i.photos.length} photo(s), see admin` : ""}`)
      .join("\n");
  } else {
    const list = r.items as FreightItem[];
    items =
      sectionTitle("Cargo") +
      `<p style="margin:0 0 10px;font-size:17px;font-weight:bold;color:${NAVY};">${esc(r.from)} &rarr; ${esc(r.to)}</p>` +
      (container ? `<p style="margin:0 0 10px;">Container: <strong>${esc(container)}</strong></p>` : "") +
      table(
        headCell("Item") + headCell("Pcs", "text-align:right;") + headCell("L × W × H cm", "text-align:right;") + headCell("kg / pc", "text-align:right;"),
        list
          .map(
            (i) =>
              `<tr>${cell(esc(i.description))}${cell(String(i.pieces), "text-align:right;")}${cell(size(i), "text-align:right;white-space:nowrap;")}${cell(String(i.weight), "text-align:right;")}</tr>`,
          )
          .join(""),
      ) +
      `<p style="margin:12px 0 0;font-size:14px;">Pieces: <strong>${totals!.pieces}</strong> · Total weight: <strong>${formatKg(totals!.actual)}</strong> · ${volumeLabel}: <strong>${formatFreight(totals!.volume, r.mode)}</strong><br>Chargeable${r.mode === "sea" ? " (W/M)" : ""}: <strong style="color:${GREEN};">${formatFreight(totals!.chargeable, r.mode)}</strong> <span style="color:${MUTED};">(customer’s own measurements)</span></p>`;
    itemsText =
      `${oneLine(r.from ?? "")} → ${oneLine(r.to ?? "")}\n` +
      (container ? `Container: ${container}\n` : "") +
      list.map((i) => `- ${oneLine(i.description)}: ${i.pieces} pcs, ${size(i)} cm, ${i.weight} kg each`).join("\n") +
      `\nPieces ${totals!.pieces} · total ${formatKg(totals!.actual)} · ${volumeLabel.toLowerCase()} ${formatFreight(totals!.volume, r.mode)} · chargeable ${formatFreight(totals!.chargeable, r.mode)}`;
  }

  const notes = r.notes ? sectionTitle("Customer’s note") + `<p style="margin:0;white-space:pre-line;">${esc(r.notes)}</p>` : "";

  const body = `${referenceBox(cargoTitle(r.mode, r.kind), ref)}
${sectionTitle("Customer")}${table("", contactRows)}
${items}
${notes}
<p style="margin:24px 0 0;"><a href="${esc(adminLink)}" style="display:inline-block;background:${GREEN};color:#ffffff;text-decoration:none;font-weight:bold;padding:12px 20px;border-radius:8px;">Open in admin</a></p>
<p style="margin:12px 0 0;font-size:13px;color:${MUTED};">Press Reply to answer ${esc(r.name)} directly.</p>`;

  const text = [
    heading,
    "",
    `Name: ${oneLine(r.name)}`,
    `Phone: ${oneLine(r.phone)}`,
    `Email: ${r.email}`,
    `Language: ${r.locale === "sw" ? "Swahili" : "English"}`,
    "",
    itemsText,
    r.notes ? `\nNote:\n${r.notes}` : "",
    "",
    `Open in admin: ${adminLink}`,
    `Press Reply to answer ${oneLine(r.name)} directly.`,
  ].join("\n");

  return {
    to,
    subject,
    html: layout("en", heading, body, `Sent by the ${esc(site.name)} website.`),
    text,
    replyTo: [r.email],
  };
}

// ---------------------------------------------------------------------------
// 2. To the customer (their language)
// It repeats only item names, quantities and sizes: no links or notes, so the
// form can't be used to send someone else an email full of a stranger's links.
// ---------------------------------------------------------------------------
export function customerEmail(r: SavedRequest, replyTo: string[]): Email {
  const e = dictionaries[r.locale].cargoEmail;
  const ref = cargoReference(r.kind, r.id, r.mode);
  const sea = r.mode === "sea";
  const firstName = oneLine(r.name).split(" ")[0].slice(0, 40);
  const isOrder = r.kind === "order";

  let summary: string;
  let summaryText: string;
  if (isOrder) {
    const list = r.items as OrderItem[];
    summary =
      sectionTitle(e.orderTitle) +
      table("", list.map((i) => `<tr>${cell(esc(i.name))}${cell(`<strong>${esc(e.qty(i.qty))}</strong>`, "text-align:right;white-space:nowrap;")}</tr>`).join(""));
    summaryText = `${e.orderTitle}:\n` + list.map((i) => `- ${oneLine(i.name)} ${e.qty(i.qty)}`).join("\n");
  } else {
    const list = r.items as FreightItem[];
    const totals = freightTotals(list, r.mode);
    const chargeableLabel = sea ? e.chargeableSea : e.chargeable;
    const chargeable = formatFreight(totals.chargeable, r.mode);
    const container = dictionaries[r.locale].cargo.freight.containers.find(([value]) => value === r.container)?.[1];
    summary =
      sectionTitle(e.freightTitle) +
      `<p style="margin:0 0 10px;font-weight:bold;color:${NAVY};">${esc(r.from)} &rarr; ${esc(r.to)}</p>` +
      (container ? `<p style="margin:0 0 10px;">${esc(e.container)}: <strong>${esc(container)}</strong></p>` : "") +
      table(
        "",
        list
          .map((i) => `<tr>${cell(`<strong>${esc(i.description)}</strong><br><span style="color:${MUTED};">${esc(e.freightLine(i.pieces, size(i), String(i.weight)))}</span>`)}</tr>`)
          .join(""),
      ) +
      `<p style="margin:12px 0 0;">${esc(chargeableLabel)}: <strong>${chargeable}</strong></p>`;
    summaryText =
      `${e.freightTitle}: ${oneLine(r.from ?? "")} → ${oneLine(r.to ?? "")}\n` +
      (container ? `${e.container}: ${container}\n` : "") +
      list.map((i) => `- ${oneLine(i.description)}: ${e.freightLine(i.pieces, size(i), String(i.weight))}`).join("\n") +
      `\n${chargeableLabel}: ${chargeable}`;
  }

  const body = `<p style="margin:0 0 12px;">${esc(e.greeting(firstName))}</p>
<p style="margin:0 0 16px;">${esc(e.intro)}</p>
${referenceBox(e.reference, ref)}
${summary}
${sectionTitle(e.nextTitle)}
<ol style="margin:0;padding-left:20px;">${e.next.map((s) => `<li style="margin:0 0 4px;">${esc(s)}</li>`).join("")}</ol>
<p style="margin:20px 0 0;">${esc(e.questions(site.phoneDisplay))}</p>
<p style="margin:16px 0 0;">${esc(e.signoff)}<br><span style="color:${MUTED};font-size:13px;">${esc(site.name)} · ${esc(dictionaries[r.locale].address)}</span></p>`;

  const text = [
    e.greeting(firstName),
    "",
    e.intro,
    "",
    `${e.reference}: ${ref}`,
    "",
    summaryText,
    "",
    `${e.nextTitle}:`,
    ...e.next.map((s, n) => `${n + 1}. ${s}`),
    "",
    e.questions(site.phoneDisplay),
    "",
    e.signoff,
    site.name,
    "",
    e.notYou,
  ].join("\n");

  return {
    to: [r.email],
    subject: e.subject(ref, sea),
    html: layout(r.locale, e.subject(ref, sea), body, esc(e.notYou)),
    text,
    replyTo,
  };
}
