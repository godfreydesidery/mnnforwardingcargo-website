"use server";

import { redirect } from "next/navigation";
import { refresh, updateTag } from "next/cache";
import { requireAdmin } from "@/lib/admin";
import { createSessionClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { CARGO_PHOTO_BUCKET, CARGO_STATUSES } from "@/lib/cargo";
import { CURRENCIES, parsePrice, PRODUCT_KINDS, PRODUCT_PHOTO_BUCKET } from "@/lib/products";
import { slugify } from "@/lib/slug";

export type FormState = { error?: string; ok?: string } | undefined;

// ---------------------------------------------------------------------------
// Login
// ---------------------------------------------------------------------------
export async function signIn(_prev: FormState, formData: FormData): Promise<FormState> {
  if (!isSupabaseConfigured) return { error: "The database is not connected yet. See README.md." };

  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  if (!email || !password) return { error: "Enter your email and password." };

  const supabase = await createSessionClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    console.error(`Admin login failed for ${email}: [${error.code ?? error.status}] ${error.message}`);
    return { error: loginErrorMessage(error.code, error.message) };
  }
  redirect("/admin/orders");
}

// Supabase's reason for a failed login, in plain words, so a set-up problem
// (unconfirmed email, email login turned off) isn't mistaken for a typo.
function loginErrorMessage(code: string | undefined, message: string) {
  switch (code) {
    case "invalid_credentials":
      return "Wrong email or password.";
    case "email_not_confirmed":
      return "This email is not confirmed yet. Confirm it in Supabase (Authentication → Users).";
    case "email_provider_disabled":
      return "Email login is turned off in Supabase (Authentication → Sign In / Providers → Email).";
    case "over_request_rate_limit":
    case "over_email_send_rate_limit":
      return "Too many attempts. Wait a few minutes and try again.";
    default:
      return `Login failed: ${message}`;
  }
}

export async function signOut() {
  const supabase = await createSessionClient();
  await supabase.auth.signOut();
  redirect("/admin/login");
}

// ---------------------------------------------------------------------------
// Cargo requests (from the website's air and sea cargo quote forms)
// ---------------------------------------------------------------------------
export async function updateCargoRequest(id: number, _prev: FormState, formData: FormData): Promise<FormState> {
  const { supabase } = await requireAdmin();
  const status = String(formData.get("status") ?? "");
  if (!CARGO_STATUSES.some((s) => s.value === status)) return { error: "Choose a status." };
  const admin_notes = String(formData.get("admin_notes") ?? "").trim().slice(0, 5000);

  const { error } = await supabase.from("cargo_requests").update({ status, admin_notes }).eq("id", id);
  if (error) return { error: `Could not save: ${error.message}` };
  refresh();
  return { ok: "Saved." };
}

export async function deleteCargoRequest(id: number) {
  const { supabase } = await requireAdmin();
  const { data } = await supabase.from("cargo_requests").delete().eq("id", id).select("photos").single();
  if (data?.photos?.length) await supabase.storage.from(CARGO_PHOTO_BUCKET).remove(data.photos);
  redirect("/admin/requests?deleted=1");
}

// ---------------------------------------------------------------------------
// Air rates and the next flight (/admin/rates)
// ---------------------------------------------------------------------------
const RATE_FIELDS = ["rate_dar", "rate_zanzibar", "rate_express", "min_uk", "min_express"] as const;
const RATE_NAMES: Record<(typeof RATE_FIELDS)[number], string> = {
  rate_dar: "the Dar es Salaam rate",
  rate_zanzibar: "the Zanzibar rate",
  rate_express: "the express rate",
  min_uk: "the UK minimum",
  min_express: "the express minimum",
};

export async function saveAirRates(_prev: FormState, formData: FormData): Promise<FormState> {
  const { supabase } = await requireAdmin();
  const values: Record<string, unknown> = {};
  for (const field of RATE_FIELDS) {
    const n = Number(String(formData.get(field) ?? "").replace(",", "."));
    if (!Number.isFinite(n) || n <= 0 || n > 10000) return { error: `Check ${RATE_NAMES[field]}: it must be a number above 0.` };
    values[field] = Math.round(n * 100) / 100;
  }
  const day = (name: string) => {
    const v = String(formData.get(name) ?? "").trim();
    return /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null;
  };
  const departure = day("departure_date");
  const arrival = day("arrival_date");
  values.departure_date = departure;
  values.arrival_date = arrival;
  const closing = String(formData.get("closing_at") ?? "").trim();
  values.closing_at = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(closing) ? closing : null;
  if (departure && arrival && arrival < departure) {
    return { error: "The arrival date is before the departure date." };
  }

  const { error } = await supabase.from("mnn_air_settings").update(values).eq("id", 1);
  if (error) return { error: `Could not save: ${error.message}` };
  updateTag("air-rates");
  refresh();
  return { ok: "Saved. The website shows the new rates now." };
}

// ---------------------------------------------------------------------------
// Mkulima Shop: products (/admin/products)
// ---------------------------------------------------------------------------
const PHOTO_PATH = /^products\/[0-9a-f-]{36}\.jpg$/;

function parseImages(raw: FormDataEntryValue | null): string[] {
  try {
    const value = JSON.parse(String(raw ?? "[]"));
    return Array.isArray(value) ? value.filter((v): v is string => typeof v === "string" && PHOTO_PATH.test(v)).slice(0, 6) : [];
  } catch {
    return [];
  }
}

export async function saveProduct(_prev: FormState, formData: FormData): Promise<FormState> {
  const { supabase } = await requireAdmin();
  const text = (name: string, max: number) => String(formData.get(name) ?? "").trim().slice(0, max);

  const id = text("id", 40) || null;
  const name = text("name", 200);
  const kind = PRODUCT_KINDS.find((k) => k === formData.get("kind"));
  const currency = CURRENCIES.find((c) => c === formData.get("currency"));
  const priceRaw = text("price", 30);
  const images = parseImages(formData.get("images"));

  if (!name) return { error: "Enter the product name." };
  if (!kind) return { error: "Choose where the product goes: Shop now or Products by order." };
  if (!currency) return { error: "Choose the currency." };
  const price = priceRaw ? parsePrice(priceRaw, currency) : null;
  if (priceRaw && price == null) {
    return { error: currency === "TZS" ? "Check the price: whole shillings, e.g. 8000 or 8,000." : "Check the price, e.g. 12 or 12.50." };
  }
  if (images.length === 0) return { error: "Add at least one photo." };

  const fields = {
    name,
    kind,
    currency,
    price,
    unit: text("unit", 40),
    description: text("description", 5000),
    description_sw: text("description_sw", 5000) || null,
    images,
    available: formData.get("available") === "on",
    is_visible: formData.get("is_visible") === "on",
  };

  if (id) {
    const { data: old } = await supabase.from("mnn_products").select("images").eq("id", id).maybeSingle();
    if (!old) return { error: "This product no longer exists." };
    const { error } = await supabase.from("mnn_products").update(fields).eq("id", id);
    if (error) return { error: `Could not save: ${error.message}` };
    const removed = (old.images as string[]).filter((path) => !images.includes(path));
    if (removed.length) await supabase.storage.from(PRODUCT_PHOTO_BUCKET).remove(removed);
  } else {
    // The web address comes from the name, with a number added if it is taken. It never changes, so shared links keep working.
    const base = slugify(name) || "product";
    const { data: taken } = await supabase.from("mnn_products").select("slug").like("slug", `${base}%`);
    const used = new Set((taken ?? []).map((row) => row.slug));
    let slug = base;
    for (let n = 2; used.has(slug); n++) slug = `${base}-${n}`;
    const { error } = await supabase.from("mnn_products").insert({ ...fields, slug });
    if (error) return { error: `Could not save: ${error.message}` };
  }

  updateTag("mnn-products");
  redirect("/admin/products?saved=1");
}

export async function setProductVisible(id: string, visible: boolean): Promise<FormState> {
  const { supabase } = await requireAdmin();
  const { error } = await supabase.from("mnn_products").update({ is_visible: visible }).eq("id", id);
  if (error) return { error: `Could not save: ${error.message}` };
  updateTag("mnn-products");
  refresh();
}

export async function deleteProduct(id: string): Promise<FormState> {
  const { supabase } = await requireAdmin();
  const { data, error } = await supabase.from("mnn_products").delete().eq("id", id).select("images").maybeSingle();
  if (error) return { error: `Could not delete: ${error.message}` };
  if (data?.images?.length) await supabase.storage.from(PRODUCT_PHOTO_BUCKET).remove(data.images);
  updateTag("mnn-products");
  refresh();
}

// ---------------------------------------------------------------------------
// Mkulima Shop: orders (/admin/orders)
// ---------------------------------------------------------------------------
export async function updateShopOrder(id: number, _prev: FormState, formData: FormData): Promise<FormState> {
  const { supabase } = await requireAdmin();
  const status = String(formData.get("status") ?? "");
  if (!CARGO_STATUSES.some((s) => s.value === status)) return { error: "Choose a status." };
  const admin_notes = String(formData.get("admin_notes") ?? "").trim().slice(0, 5000);

  const { error } = await supabase.from("mnn_shop_orders").update({ status, admin_notes }).eq("id", id);
  if (error) return { error: `Could not save: ${error.message}` };
  refresh();
  return { ok: "Saved." };
}

export async function deleteShopOrder(id: number) {
  const { supabase } = await requireAdmin();
  await supabase.from("mnn_shop_orders").delete().eq("id", id);
  redirect("/admin/orders?deleted=1");
}
