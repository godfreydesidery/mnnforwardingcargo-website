import "server-only";
import { site } from "./site";
import type { Email } from "./email-layout";

// Email is sent through Resend (resend.com) with a plain HTTPS call.
// Settings (Vercel → Settings → Environment Variables; see .env.example):
//   RESEND_API_KEY  turns email on. Without it nothing is sent and requests still save.
//   EMAIL_FROM      sender, e.g. "MNN Forwarding <orders@mnnforwardingcargo.com>" (its domain must be verified in Resend)
//   EMAIL_TO        who at MNN gets new requests and shop orders; several allowed, separated by commas
const API_URL = process.env.RESEND_API_URL ?? "https://api.resend.com/emails";

export const emailSettings = {
  enabled: Boolean(process.env.RESEND_API_KEY),
  // Only works once mnnforwardingcargo.com is verified in Resend (README, "Email notifications").
  from: process.env.EMAIL_FROM?.trim() || "MNN Forwarding <orders@mnnforwardingcargo.com>",
  to: (process.env.EMAIL_TO ?? site.email).split(",").map((a) => a.trim()).filter(Boolean),
};

/** Sends one email. Never throws: returns false (and logs why) if it could not be sent. */
export async function sendEmail(email: Email, label: string): Promise<boolean> {
  if (!emailSettings.enabled) {
    console.info(`Email off (no RESEND_API_KEY): skipped ${label}.`);
    return false;
  }
  try {
    const res = await fetch(API_URL, {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: emailSettings.from,
        to: email.to,
        subject: email.subject,
        html: email.html,
        text: email.text,
        reply_to: email.replyTo,
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) {
      console.error(`Could not send ${label}: HTTP ${res.status} ${(await res.text()).slice(0, 300)}`);
      return false;
    }
    return true;
  } catch (error) {
    console.error(`Could not send ${label}: ${error instanceof Error ? error.message : error}`);
    return false;
  }
}
