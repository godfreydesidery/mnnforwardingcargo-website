"use server";

import { after } from "next/server";
import { createPublicClient } from "@/lib/supabase/public";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { cargoReference, checkSubmission, type CargoError, type CargoMode } from "@/lib/cargo";
import { customerEmail, teamEmail } from "@/lib/cargo-emails";
import { getAirRates } from "@/lib/air-rates-server";
import { emailSettings, sendEmail } from "@/lib/email";

export type CargoFormState = { ok: true; reference: string } | { ok: false; error: CargoError } | undefined;

/** Saves an air or sea cargo quote request and returns its reference number. */
export async function submitCargoRequest(_prev: CargoFormState, formData: FormData): Promise<CargoFormState> {
  const mode = formData.get("mode") as CargoMode;
  if (mode !== "air" && mode !== "sea") return { ok: false, error: "generic" };

  // Hidden field that people never see. Bots fill it in; they get a polite answer and nothing is saved.
  if (String(formData.get("website") ?? "").trim()) return { ok: true, reference: cargoReference("freight", 0, mode) };

  const checked = checkSubmission(mode, formData);
  if ("error" in checked) return { ok: false, error: checked.error };
  if (!isSupabaseConfigured) return { ok: false, error: "notConfigured" };

  const d = checked.data;
  const { data: id, error } = await createPublicClient().rpc("submit_cargo_request", {
    p_kind: "freight",
    p_name: d.name,
    p_phone: d.phone,
    p_email: d.email,
    p_locale: d.locale,
    p_from: d.from,
    p_to: d.to,
    p_items: d.items,
    p_notes: d.notes,
    p_photos: [],
    p_mode: d.mode,
    p_container: null,
    p_service: d.service,
    p_dropoff: d.dropoff,
    p_load_type: d.load,
  });

  if (error || typeof id !== "number") {
    console.error(`Could not save ${mode} quote request: ${error?.message ?? "no id returned"}`);
    return { ok: false, error: error?.message.includes("too many requests") ? "rateLimit" : "generic" };
  }
  const reference = cargoReference("freight", id, mode);

  // Emails go out after the customer has their answer, so a slow or failed email never holds up or loses a request.
  after(async () => {
    const saved = { ...d, id };
    const rates = mode === "air" ? await getAirRates() : null;
    await Promise.all([
      sendEmail(teamEmail(saved, emailSettings.to, rates), `team notice for ${reference}`),
      sendEmail(customerEmail(saved, emailSettings.to, rates), `customer confirmation for ${reference}`),
    ]);
  });

  return { ok: true, reference };
}
