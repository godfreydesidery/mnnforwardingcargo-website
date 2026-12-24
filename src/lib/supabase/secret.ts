import "server-only";
import { createClient } from "@supabase/supabase-js";
import { supabaseUrl } from "./env";

// The Supabase secret key (Project Settings -> API Keys -> "secret", or the older
// "service_role" key). It skips Row Level Security, so it is used for one job only:
// marking a shop order paid once Stripe has confirmed the payment (src/lib/payments.ts).
// Server only: never give it a NEXT_PUBLIC_ name. The MTG_ names are the ones Vercel's
// Supabase integration creates when MTG's project is linked.
const secretKey =
  process.env.SUPABASE_SECRET_KEY ??
  process.env.SUPABASE_SERVICE_ROLE_KEY ??
  process.env.MTG_SUPABASE_SECRET_KEY ??
  process.env.MTG_SUPABASE_SERVICE_ROLE_KEY ??
  "";

export const isSecretKeyConfigured = Boolean(supabaseUrl && secretKey);

export function createSecretClient() {
  return createClient(supabaseUrl, secretKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
