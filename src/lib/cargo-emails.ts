// The two emails sent when a quote form (air or sea) is submitted:
//   1. to MNN: every detail, with Reply-To set to the customer, so "Reply" answers them
//   2. to the customer: a confirmation in their language, with Reply-To set to MNN
// Pure functions (no sending here), so they are easy to check. Sending is in email.ts.

import {
  cargoReference,
  cargoTitle,
  CONTAINER_LABELS,
  containerSummary,
  formatCbm,
  formatKg,
  freightTotals,
  LOAD_LABELS,
  PALLET_LABELS,
  SERVICE_LABELS,
  type CargoSubmission,
  type ContainerItem,
  type FreightItem,
  type PalletItem,
} from "./cargo";
import { airEstimate, formatGbp, type AirRates } from "./air-rates";
import { dictionaries } from "./i18n";
import { site } from "./site";
import { cell, esc, GREEN, headCell, layout, MUTED, NAVY, oneLine, referenceBox, sectionTitle, table, type Email } from "./email-layout";

export type { Email };

export type SavedRequest = CargoSubmission & { id: number };

const size = (i: FreightItem) => `${i.length} × ${i.width} × ${i.height}`;

/** Air only: the price estimate the customer saw on the form. */
function estimateFor(r: SavedRequest, rates: AirRates | null) {
  if (r.mode !== "air" || !rates || !r.destination || !r.service) return null;
  const totals = freightTotals(r.items as FreightItem[], "air");
  return { totals, ...airEstimate(rates, r.destination, r.service, totals.chargeable) };
}

// ---------------------------------------------------------------------------
// 1. To MNN (English, like the admin panel)
// ---------------------------------------------------------------------------
export function teamEmail(r: SavedRequest, to: string[], rates: AirRates | null): Email {
  const ref = cargoReference("freight", r.id, r.mode);
  const adminLink = `${site.url}/admin/requests/${r.id}`;
  const heading = `New ${r.mode} cargo quote request ${ref}`;
  const route = `${oneLine(r.from)} → ${oneLine(r.to)}`;

  const contactRows = [
    ["Name", esc(r.name)],
    ["Phone", `<a href="tel:${esc(r.phone.replace(/[^\d+]/g, ""))}" style="color:${NAVY};">${esc(r.phone)}</a>`],
    ["Email", `<a href="mailto:${esc(r.email)}" style="color:${NAVY};">${esc(r.email)}</a>`],
    ["Language", r.locale === "sw" ? "Swahili" : "English"],
  ]
    .map(([k, v]) => `<tr>${cell(`<span style="color:${MUTED};">${k}</span>`, "width:90px;")}${cell(v)}</tr>`)
    .join("");

  // Route, service and collection (air) or load type (sea), as label/value pairs.
  const facts: [string, string][] = [["Route", route]];
  if (r.service) facts.push(["Service", SERVICE_LABELS[r.service]]);
  if (r.dropoff) facts.push(["Collection", "Requested by the customer"]);
  if (r.load) facts.push(["Load", LOAD_LABELS[r.load]]);
  const factsHtml = facts.map(([k, v]) => `<p style="margin:0 0 6px;">${k}: <strong>${esc(v)}</strong></p>`).join("");
  const factsText = facts.map(([k, v]) => `${k}: ${oneLine(v)}`).join("\n");

  let cargo: string;
  let cargoText: string;
  let summary: string;
  if (r.load === "container") {
    const list = r.items as ContainerItem[];
    summary = containerSummary(list);
    cargo = table(
      headCell("Container") + headCell("Qty", "text-align:right;") + headCell("Goods") + headCell("kg / container", "text-align:right;"),
      list
        .map(
          (i) =>
            `<tr>${cell(esc(CONTAINER_LABELS[i.container]))}${cell(`<strong>${i.count}</strong>`, "text-align:right;")}${cell(esc(i.description))}${cell(i.weight ? String(i.weight) : "–", "text-align:right;")}</tr>`,
        )
        .join(""),
    );
    cargoText = list.map((i) => `- ${i.count} × ${CONTAINER_LABELS[i.container]}: ${oneLine(i.description)}${i.weight ? `, about ${i.weight} kg each` : ""}`).join("\n");
  } else {
    const sea = r.mode === "sea";
    const list = r.items as (FreightItem | PalletItem)[];
    const totals = freightTotals(list, r.mode);
    const label = (i: FreightItem | PalletItem) => ("pallet" in i ? `${i.description} (${PALLET_LABELS[i.pallet]})` : i.description);
    const estimate = estimateFor(r, rates);
    summary = sea
      ? `${totals.pieces} pallet${totals.pieces === 1 ? "" : "s"}, ${formatCbm(totals.volume)}`
      : `${formatKg(totals.chargeable)}${estimate ? `, est. ${formatGbp(estimate.cost)}` : ""}`;
    cargo =
      table(
        headCell(sea ? "Pallets" : "Item") + headCell("Pcs", "text-align:right;") + headCell("L × W × H cm", "text-align:right;") + headCell("kg / pc", "text-align:right;"),
        list
          .map(
            (i) =>
              `<tr>${cell(esc(label(i)))}${cell(String(i.pieces), "text-align:right;")}${cell(size(i), "text-align:right;white-space:nowrap;")}${cell(String(i.weight), "text-align:right;")}</tr>`,
          )
          .join(""),
      ) +
      `<p style="margin:12px 0 0;font-size:14px;">Pieces: <strong>${totals.pieces}</strong> · Total weight: <strong>${formatKg(totals.actual)}</strong> · ` +
      (sea
        ? `Volume: <strong style="color:${GREEN};">${formatCbm(totals.volume)}</strong>`
        : `Volume weight: <strong>${formatKg(totals.volume)}</strong><br>Chargeable: <strong style="color:${GREEN};">${formatKg(totals.chargeable)}</strong>`) +
      (estimate
        ? `<br>Estimate shown to the customer: <strong>${formatGbp(estimate.cost)}</strong> (${formatKg(estimate.billedKg)} × ${formatGbp(estimate.rate)}${estimate.minimumApplied ? ", minimum applied" : ""})`
        : "") +
      ` <span style="color:${MUTED};">(customer’s own measurements)</span></p>`;
    cargoText =
      list.map((i) => `- ${oneLine(label(i))}: ${i.pieces} pcs, ${size(i)} cm, ${i.weight} kg each`).join("\n") +
      `\nPieces ${totals.pieces} · total ${formatKg(totals.actual)} · ` +
      (sea ? `volume ${formatCbm(totals.volume)}` : `volume weight ${formatKg(totals.volume)} · chargeable ${formatKg(totals.chargeable)}`) +
      (estimate ? `\nEstimate shown to the customer: ${formatGbp(estimate.cost)}` : "");
  }

  const notes = r.notes ? sectionTitle("Customer’s note") + `<p style="margin:0;white-space:pre-line;">${esc(r.notes)}</p>` : "";

  const body = `${referenceBox(cargoTitle(r.mode, "freight"), ref)}
${sectionTitle("Customer")}${table("", contactRows)}
${sectionTitle("Cargo")}${factsHtml}${cargo}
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
    factsText,
    cargoText,
    r.notes ? `\nNote:\n${r.notes}` : "",
    "",
    `Open in admin: ${adminLink}`,
    `Press Reply to answer ${oneLine(r.name)} directly.`,
  ].join("\n");

  return {
    to,
    subject: `${heading}: ${route}, ${summary}`,
    html: layout("en", heading, body, `Sent by the ${esc(site.name)} website.`),
    text,
    replyTo: [r.email],
  };
}

// ---------------------------------------------------------------------------
// 2. To the customer (their language)
// It repeats only descriptions, quantities and sizes: no notes, so the form
// can't be used to send someone else an email with a stranger's message.
// ---------------------------------------------------------------------------
export function customerEmail(r: SavedRequest, replyTo: string[], rates: AirRates | null): Email {
  const dict = dictionaries[r.locale];
  const e = dict.cargoEmail;
  const ref = cargoReference("freight", r.id, r.mode);
  const sea = r.mode === "sea";
  const firstName = oneLine(r.name).split(" ")[0].slice(0, 40);

  const facts: [string, string][] = [];
  if (r.service) facts.push([e.service, dict.cargo.air.services[r.service][0]]);
  if (r.dropoff) facts.push([e.collection, e.collectionRequested]);

  let lines: string[];
  let total = "";
  if (r.load === "container") {
    lines = (r.items as ContainerItem[]).map((i) => `${e.containerLine(i.count, dict.cargo.sea.containers[i.container])} · ${i.description}`);
  } else if (r.load === "pallet") {
    const list = r.items as PalletItem[];
    lines = list.map((i) => `${i.description} · ${e.palletLine(i.pieces, size(i), String(i.weight))}`);
    total = `${e.volume}: ${formatCbm(freightTotals(list, "sea").volume)}`;
  } else {
    const list = r.items as FreightItem[];
    lines = list.map((i) => `${i.description} · ${e.freightLine(i.pieces, size(i), String(i.weight))}`);
    const estimate = estimateFor(r, rates);
    total = `${e.chargeable}: ${formatKg(freightTotals(list, "air").chargeable)}${estimate ? `\n${e.estimate}: ${formatGbp(estimate.cost)}` : ""}`;
  }

  const summary =
    sectionTitle(e.freightTitle) +
    `<p style="margin:0 0 10px;font-weight:bold;color:${NAVY};">${esc(r.from)} &rarr; ${esc(r.to)}</p>` +
    facts.map(([k, v]) => `<p style="margin:0 0 6px;">${esc(k)}: <strong>${esc(v)}</strong></p>`).join("") +
    table("", lines.map((l) => `<tr>${cell(esc(l))}</tr>`).join("")) +
    (total ? `<p style="margin:12px 0 0;white-space:pre-line;">${esc(total)}</p>` : "");
  const summaryText =
    `${e.freightTitle}: ${oneLine(r.from)} → ${oneLine(r.to)}\n` +
    facts.map(([k, v]) => `${k}: ${oneLine(v)}\n`).join("") +
    lines.map((l) => `- ${oneLine(l)}`).join("\n") +
    (total ? `\n${total}` : "");

  const body = `<p style="margin:0 0 12px;">${esc(e.greeting(firstName))}</p>
<p style="margin:0 0 16px;">${esc(e.intro)}</p>
${referenceBox(e.reference, ref)}
${summary}
${sectionTitle(e.nextTitle)}
<ol style="margin:0;padding-left:20px;">${e.next.map((s) => `<li style="margin:0 0 4px;">${esc(s)}</li>`).join("")}</ol>
<p style="margin:20px 0 0;">${esc(e.questions(site.phoneDisplay))}</p>
<p style="margin:16px 0 0;">${esc(e.signoff)}<br><span style="color:${MUTED};font-size:13px;">${esc(site.legalName)} · ${esc(dict.address)}</span></p>`;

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
    site.legalName,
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
