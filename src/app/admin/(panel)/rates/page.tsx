import type { Metadata } from "next";
import { requireAdmin } from "@/lib/admin";
import { AIR_RATE_COLUMNS, toAirRates } from "@/lib/air-rates-server";
import { RatesForm } from "./rates-form";

export const metadata: Metadata = { title: "Air rates" };

export default async function AdminRatesPage() {
  const { supabase } = await requireAdmin();
  const { data, error } = await supabase.from("mnn_air_settings").select(AIR_RATE_COLUMNS).eq("id", 1).maybeSingle();

  return (
    <>
      <div className="mb-5">
        <h1 className="text-2xl font-black text-ink">Air rates and next flight</h1>
        <p className="text-sm text-muted">
          Shown on the website’s Air Cargo page and used for the price estimate in its quote form. The next flight shows until its departure date has passed.
        </p>
      </div>
      {error && (
        <p className="mb-4 rounded-xl bg-red-50 p-3 text-sm text-red-800">
          {error.message}. Run supabase/schema.sql again in the Supabase SQL Editor (see README.md).
        </p>
      )}
      <RatesForm rates={toAirRates(data)} />
    </>
  );
}
