import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { createPublicClient } from "./supabase/public";
import { isSupabaseConfigured } from "./supabase/env";
import { DEFAULT_AIR_RATES, type AirRates } from "./air-rates";

export const AIR_RATE_COLUMNS =
  "rate_dar, rate_zanzibar, rate_express, min_uk, min_usa, min_express, departure_date, arrival_date, closing_at, dropoff_points";

/** Turns a database row (numbers may arrive as strings) into AirRates. */
export function toAirRates(row: Record<string, unknown> | null): AirRates {
  if (!row) return DEFAULT_AIR_RATES;
  const num = (key: keyof AirRates) => {
    const n = Number(row[key]);
    return Number.isFinite(n) && n > 0 ? n : (DEFAULT_AIR_RATES[key] as number);
  };
  const str = (key: string) => (typeof row[key] === "string" && row[key] ? (row[key] as string) : null);
  const points = Array.isArray(row.dropoff_points) ? row.dropoff_points.filter((p): p is string => typeof p === "string" && p.trim() !== "") : [];
  return {
    rate_dar: num("rate_dar"),
    rate_zanzibar: num("rate_zanzibar"),
    rate_express: num("rate_express"),
    min_uk: num("min_uk"),
    min_usa: num("min_usa"),
    min_express: num("min_express"),
    departure_date: str("departure_date"),
    arrival_date: str("arrival_date"),
    closing_at: str("closing_at"),
    dropoff_points: points,
  };
}

export type PublicAirRates = AirRates & {
  /** False once the departure date has passed (or none is set): the site then says "every week" only. */
  scheduleUpcoming: boolean;
};

/**
 * The rates for the website. Cached, and refreshed the moment the admin saves
 * (/admin/rates calls updateTag("air-rates")). Kept at most an hour, so a
 * flight that has left stops showing within the hour.
 */
export async function getAirRates(): Promise<PublicAirRates> {
  "use cache";
  cacheTag("air-rates");
  let rates = DEFAULT_AIR_RATES;
  if (isSupabaseConfigured) {
    const { data, error } = await createPublicClient().from("mnn_air_settings").select(AIR_RATE_COLUMNS).eq("id", 1).maybeSingle();
    if (error) {
      console.error(`Could not load air rates: ${error.message}`);
      cacheLife("minutes");
    } else {
      rates = toAirRates(data);
      cacheLife("hours");
    }
  } else {
    cacheLife("hours");
  }
  const today = new Date().toISOString().slice(0, 10);
  return { ...rates, scheduleUpcoming: Boolean(rates.departure_date && rates.departure_date >= today) };
}
