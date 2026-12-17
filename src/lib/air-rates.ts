// Air cargo rates, minimum weights, the next flight and the drop-off points.
// The owner changes them at /admin/rates; the website reads them with getAirRates()
// (src/lib/air-rates-server.ts). Plain values and sums only, so forms can use them too.

import type { AirDestination, AirOrigin, AirService } from "./cargo";

export type AirRates = {
  /** £ per kg. */
  rate_dar: number;
  rate_zanzibar: number;
  rate_express: number;
  /** Minimum kg charged. */
  min_uk: number;
  min_usa: number;
  min_express: number;
  /** Next flight, "2026-12-12". Empty when not planned yet. */
  departure_date: string | null;
  arrival_date: string | null;
  /** Last moment to drop off or have cargo collected, UK time, "2026-12-10T13:00". */
  closing_at: string | null;
  dropoff_points: string[];
};

/** The values on MNN's flyer. Used until the database is connected. */
export const DEFAULT_AIR_RATES: AirRates = {
  rate_dar: 7.5,
  rate_zanzibar: 7,
  rate_express: 9,
  min_uk: 3,
  min_usa: 5,
  min_express: 55,
  departure_date: null,
  arrival_date: null,
  closing_at: null,
  dropoff_points: ["Birmingham", "Manchester (Old Trafford)", "Oxford"],
};

/** The rate and minimum weight that apply to one shipment. */
export function airTariff(rates: AirRates, origin: AirOrigin, destination: AirDestination, service: AirService) {
  if (service === "express") return { rate: rates.rate_express, minimum: rates.min_express };
  return {
    rate: destination === "zanzibar" ? rates.rate_zanzibar : rates.rate_dar,
    minimum: origin === "usa" ? rates.min_usa : rates.min_uk,
  };
}

/** Estimated price in £: the chargeable weight (at least the minimum) × the rate per kg. */
export function airEstimate(rates: AirRates, origin: AirOrigin, destination: AirDestination, service: AirService, chargeableKg: number) {
  const { rate, minimum } = airTariff(rates, origin, destination, service);
  const billedKg = chargeableKg > 0 ? Math.max(chargeableKg, minimum) : 0;
  return { rate, minimum, billedKg, cost: Math.round(billedKg * rate * 100) / 100, minimumApplied: chargeableKg > 0 && chargeableKg < minimum };
}

const gbp = new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP" });
const gbpWhole = new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP", maximumFractionDigits: 0 });
/** "£7.50", and "£7" for whole pounds (as on MNN's flyer). */
export const formatGbp = (value: number) => (Number.isInteger(value) ? gbpWhole : gbp).format(value);

/** "Sat 12 Dec 2026" / "Jumamosi 12 Des 2026". Dates are calendar days, so they are read as UTC to avoid shifting a day. */
export function formatDay(date: string, locale: "en" | "sw") {
  return new Intl.DateTimeFormat(locale === "sw" ? "sw-TZ" : "en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${date.slice(0, 10)}T00:00:00Z`));
}

/** "10 Dec 2026, 13:00" */
export function formatDayTime(value: string, locale: "en" | "sw") {
  const [day, time = ""] = value.split("T");
  return `${formatDay(day, locale)}${time ? `, ${time.slice(0, 5)}` : ""}`;
}
