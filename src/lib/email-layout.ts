// Shared look for the website's emails: a dark header, white card and small
// footer, built with tables and inline styles so it shows well in Gmail and phones.

import { site } from "./site";

export type Email = { to: string[]; subject: string; html: string; text: string; replyTo: string[] };

export const NAVY = "#1f2836";
/** Accent: MNN's orange, deep enough for white text on buttons. */
export const GREEN = "#bf5700";
export const MUTED = "#5b6780";
export const LINE = "#e3e8f0";

/** Makes customer-typed text safe to put in HTML. */
export function esc(value: unknown) {
  return String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

/** One line of text: no line breaks, so a typed value can't fake extra lines in the plain-text email. */
export const oneLine = (value: string) => value.replace(/\s+/g, " ").trim();

/** The shared email frame: dark header (brand name + tagline), white card, small footer. */
export function layout(lang: string, heading: string, body: string, footer: string, tagline = site.tagline) {
  return `<!DOCTYPE html>
<html lang="${lang}">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${esc(heading)}</title></head>
<body style="margin:0;padding:0;background:#f6f8fb;font-family:Arial,Helvetica,sans-serif;color:#13203a;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f6f8fb;padding:24px 12px;">
<tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border-radius:12px;overflow:hidden;border:1px solid ${LINE};">
<tr><td style="background:${NAVY};padding:18px 24px;color:#ffffff;font-size:18px;font-weight:bold;">${esc(site.shortName)} <span style="color:#ffb066;font-weight:normal;">${esc(tagline)}</span></td></tr>
<tr><td style="padding:24px;font-size:15px;line-height:1.55;">
<h1 style="margin:0 0 16px;font-size:20px;color:#13203a;">${esc(heading)}</h1>
${body}
</td></tr>
</table>
<p style="max-width:600px;margin:16px auto 0;font-size:12px;line-height:1.5;color:${MUTED};">${footer}</p>
</td></tr>
</table>
</body>
</html>`;
}

export function referenceBox(label: string, ref: string) {
  return `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 0 20px;"><tr><td style="background:#fff4e8;border-radius:8px;padding:12px 16px;">
<div style="font-size:12px;text-transform:uppercase;letter-spacing:1px;color:${MUTED};">${esc(label)}</div>
<div style="font-size:24px;font-weight:bold;color:${NAVY};letter-spacing:1px;">${esc(ref)}</div>
</td></tr></table>`;
}

export const sectionTitle = (text: string) => `<h2 style="margin:20px 0 8px;font-size:16px;color:#13203a;">${esc(text)}</h2>`;
export const cell = (content: string, extra = "") => `<td style="padding:8px 6px;border-bottom:1px solid ${LINE};vertical-align:top;${extra}">${content}</td>`;
export const headCell = (content: string, extra = "") =>
  `<th style="padding:6px;border-bottom:2px solid ${LINE};font-size:12px;text-align:left;color:${MUTED};${extra}">${content}</th>`;
export const table = (head: string, rows: string) =>
  `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;font-size:14px;"><tr>${head}</tr>${rows}</table>`;
