// MNN uses the same Supabase project as the MTG website.
// Our own names (.env.local) first, then the MTG_-prefixed names that Vercel's
// Supabase integration creates when MTG's Supabase project is linked to this
// Vercel project too. Each name is written out in full so Next.js can build the
// value into the browser code. Newer Supabase projects call the key
// "publishable", older ones "anon": either works.
export const supabaseUrl =
  process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.NEXT_PUBLIC_MTG_SUPABASE_URL ?? "";
export const supabaseKey =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ??
  process.env.NEXT_PUBLIC_MTG_SUPABASE_ANON_KEY ??
  "";

/** False until the Supabase keys are put in .env.local (or in Vercel's settings). */
export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseKey);
