import { connection } from "next/server";
import { createPublicClient } from "@/lib/supabase/public";
import { isSupabaseConfigured } from "@/lib/supabase/env";

// Called once a day by Vercel Cron (see vercel.json). Supabase's free plan pauses a
// project after about a week without database activity; this small query prevents that.
export async function GET() {
  await connection();
  if (!isSupabaseConfigured) return Response.json({ ok: false, reason: "not configured" });
  const { error } = await createPublicClient().rpc("keepalive");
  if (error) console.error(`Keepalive failed: ${error.message}`);
  return Response.json({ ok: !error }, { status: error ? 500 : 200 });
}
