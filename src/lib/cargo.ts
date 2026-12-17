// Cargo quote requests: the Air Cargo and Sea Cargo quote forms. Shared types,
// reference numbers, weight and volume sums and form checks. Used by the website
// forms, their server action, the emails and the admin panel.
//
// MNN only provides the shipping service: customers bring (or we collect) their
// own goods. The old "buy it abroad for me" orders are no longer offered, but
// requests sent that way earlier (kind "order") still show in the admin panel.

/** How the goods travel. */
export type CargoMode = "air" | "sea";
/** "freight" = a quote to ship the customer's goods. "order" = an old "buy and bring for me" request. */
export type CargoKind = "order" | "freight";
export type CargoStatus = "new" | "in_progress" | "done" | "cancelled";

export const CARGO_STATUSES: { value: CargoStatus; label: string }[] = [
  { value: "new", label: "New" },
  { value: "in_progress", label: "In progress" },
  { value: "done", label: "Done" },
  { value: "cancelled", label: "Cancelled" },
];

// ---------------------------------------------------------------------------
// Air cargo: from the UK or the USA to Dar es Salaam or Zanzibar, standard or express.
// ---------------------------------------------------------------------------
export type AirOrigin = "uk" | "usa";
export type AirDestination = "dar" | "zanzibar";
export type AirService = "standard" | "express";
export const AIR_ORIGINS: AirOrigin[] = ["uk", "usa"];
export const AIR_DESTINATIONS: AirDestination[] = ["dar", "zanzibar"];
export const AIR_SERVICES: AirService[] = ["standard", "express"];
/** Saved in the request (from_place, to_place) and shown in the admin panel and MNN's emails. */
export const AIR_ORIGIN_PLACES: Record<AirOrigin, string> = { uk: "United Kingdom", usa: "USA" };
export const AIR_DESTINATION_PLACES: Record<AirDestination, string> = { dar: "Dar es Salaam, Tanzania", zanzibar: "Zanzibar, Tanzania" };
export const SERVICE_LABELS: Record<AirService, string> = { standard: "Standard (weekly flight)", express: "Express (24 hours)" };

// ---------------------------------------------------------------------------
// Sea cargo: a full container, or pallets.
// ---------------------------------------------------------------------------
export type SeaLoad = "container" | "pallet";
export const SEA_LOADS: SeaLoad[] = ["container", "pallet"];
export const LOAD_LABELS: Record<SeaLoad, string> = { container: "Container", pallet: "Pallets" };

/** Container sizes. "lcl" and "unsure" only appear in old requests. */
export type Container = "lcl" | "20ft" | "40ft" | "40hc" | "unsure";
export const CONTAINER_SIZES = ["20ft", "40ft", "40hc"] as const satisfies Container[];
export type ContainerSize = (typeof CONTAINER_SIZES)[number];
/** English names, for the admin panel and MNN's emails (customers see t.cargo.sea.containers). */
export const CONTAINER_LABELS: Record<Container, string> = {
  lcl: "Shared container (LCL)",
  "20ft": "20ft container",
  "40ft": "40ft container",
  "40hc": "40ft High Cube container",
  unsure: "Not sure",
};

/** Pallet sizes. Standard ones have a fixed footprint; "custom" lets the customer type it. */
export type PalletSize = "uk" | "euro" | "custom";
export const PALLET_SIZES: PalletSize[] = ["uk", "euro", "custom"];
export const PALLET_FOOTPRINT: Record<Exclude<PalletSize, "custom">, { length: number; width: number }> = {
  uk: { length: 120, width: 100 },
  euro: { length: 120, width: 80 },
};
export const PALLET_LABELS: Record<PalletSize, string> = {
  uk: "UK standard (120 × 100 cm)",
  euro: "Euro (120 × 80 cm)",
  custom: "Custom size",
};

// ---------------------------------------------------------------------------
// What a request holds
// ---------------------------------------------------------------------------

/** Old "buy and bring" requests only. */
export type OrderItem = { name: string; qty: number; link: string; photos: string[] };

/** One line of cargo to ship. Sizes in cm, weight in kg for ONE piece. Air cargo, and old sea requests. */
export type FreightItem = { description: string; pieces: number; length: number; width: number; height: number; weight: number };

/** One line of pallets: a FreightItem where a piece is a pallet, plus its size. */
export type PalletItem = FreightItem & { pallet: PalletSize };

/** One line of containers. weight = approximate kg in ONE container, if the customer knows it. */
export type ContainerItem = { description: string; container: ContainerSize; count: number; weight: number | null };

export type CargoItem = OrderItem | FreightItem | PalletItem | ContainerItem;

export type CargoRequest = {
  id: number;
  mode: CargoMode;
  kind: CargoKind;
  container: Container | null;
  service: AirService | null;
  dropoff: string | null;
  load_type: SeaLoad | null;
  status: CargoStatus;
  name: string;
  phone: string;
  email: string;
  locale: "en" | "sw";
  from_place: string | null;
  to_place: string | null;
  items: CargoItem[];
  photos: string[];
  notes: string;
  admin_notes: string;
  created_at: string;
};

export const CARGO_COLUMNS =
  "id, mode, kind, container, service, dropoff, load_type, status, name, phone, email, locale, from_place, to_place, items, photos, notes, admin_notes, created_at";

export const CARGO_PHOTO_BUCKET = "cargo-photos";
export const MAX_ITEMS = 30;

/** "AF-1001" air quote, "SF-1001" sea quote; old orders: "AO-1001", "SO-1001". */
export function cargoReference(kind: CargoKind, id: number, mode: CargoMode = "air") {
  return `${mode === "sea" ? "S" : "A"}${kind === "order" ? "O" : "F"}-${id}`;
}

/** Where each form lives on the website (after /en or /sw). */
export function cargoFormPath(mode: CargoMode) {
  return `/${mode}-cargo`;
}

/** English name of a request, e.g. "Sea Cargo Quote" (admin panel and MNN's emails). */
export function cargoTitle(mode: CargoMode, kind: CargoKind) {
  return `${mode === "sea" ? "Sea" : "Air"} Cargo ${kind === "order" ? "Order (old buy-for-me)" : "Quote"}`;
}

/** Turns "AF-1001", "sf1001" or "1001" into 1001 (for the admin search box). */
export function idFromReference(text: string) {
  const match = text.trim().match(/^(?:[as][of][-\s]?)?(\d+)$/i);
  return match ? Number(match[1]) : null;
}

// Air: airlines charge the higher of the real weight and the "volume weight"
// (length × width × height in cm ÷ 6000), so bulky light cargo costs more.
export const VOLUME_DIVISOR = 6000;
// Sea: shipping lines compare the volume in cubic metres (CBM) with the weight
// in tonnes (W/M), so 1 CBM counts the same as 1,000 kg.
export const KG_PER_CBM = 1000;

type Measured = Pick<FreightItem, "pieces" | "length" | "width" | "height" | "weight">;

/** Volume of one cargo line: volume weight in kg for air, cubic metres for sea. */
export function lineVolume(item: Measured, mode: CargoMode = "air") {
  const cm3 = (Number(item.pieces) || 0) * (Number(item.length) || 0) * (Number(item.width) || 0) * (Number(item.height) || 0);
  return mode === "sea" ? cm3 / 1_000_000 : cm3 / VOLUME_DIVISOR;
}

/**
 * Totals for air cargo and pallets. `actual` is always kg. For air, `volume` and
 * `chargeable` are kg; for sea they are CBM (chargeable = W/M).
 */
export function freightTotals(items: Measured[], mode: CargoMode = "air") {
  let pieces = 0;
  let actual = 0;
  let volume = 0;
  for (const item of items) {
    pieces += Number(item.pieces) || 0;
    actual += (Number(item.pieces) || 0) * (Number(item.weight) || 0);
    volume += lineVolume(item, mode);
  }
  const chargeable = mode === "sea" ? Math.max(volume, actual / KG_PER_CBM) : Math.max(actual, volume);
  return { pieces, actual, volume, chargeable };
}

/** How many containers of each size, e.g. { "20ft": 1, "40ft": 2 }, in size order. */
export function containerCounts(items: Pick<ContainerItem, "container" | "count">[]) {
  const counts: Partial<Record<ContainerSize, number>> = {};
  for (const size of CONTAINER_SIZES) {
    const n = items.filter((i) => i.container === size).reduce((sum, i) => sum + (Number(i.count) || 0), 0);
    if (n > 0) counts[size] = n;
  }
  return counts;
}

/** "2 × 40ft, 1 × 20ft" (English, for the admin panel and MNN's emails). */
export function containerSummary(items: Pick<ContainerItem, "container" | "count">[]) {
  return Object.entries(containerCounts(items))
    .map(([size, n]) => `${n} × ${size === "40hc" ? "40ft HC" : size}`)
    .join(", ");
}

const kg = new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 });
export const formatKg = (value: number) => `${kg.format(value)} kg`;
const cbm = new Intl.NumberFormat("en-US", { maximumFractionDigits: 3 });
export const formatCbm = (value: number) => `${cbm.format(value)} CBM`;
/** A volume or chargeable amount in the mode's unit: kg for air, CBM for sea. */
export const formatFreight = (value: number, mode: CargoMode) => (mode === "sea" ? formatCbm(value) : formatKg(value));

/**
 * WhatsApp number from what the customer typed. Customers write their number
 * the local way, so a leading 0 is read as UK (07… with 11 digits) or
 * Tanzania (07… with 10 digits): "07123 456789" → "447123456789", "0712 345 678" → "255712345678".
 */
export function whatsappNumber(phone: string) {
  const digits = phone.replace(/\D/g, "");
  if (phone.trim().startsWith("+")) return digits;
  if (digits.startsWith("00")) return digits.slice(2);
  if (digits.startsWith("0") && digits.length === 11) return `44${digits.slice(1)}`;
  if (digits.startsWith("0")) return `255${digits.slice(1)}`;
  if (digits.length === 9) return `255${digits}`;
  return digits;
}

// ---------------------------------------------------------------------------
// Form checks. The server action runs these; the database checks again.
// Each problem is a key into the form's error messages (t.cargo.errors).
// ---------------------------------------------------------------------------
export type CargoError =
  | "name"
  | "phone"
  | "email"
  | "items"
  | "route"
  | "service"
  | "load"
  | "notes"
  | "rateLimit"
  | "notConfigured"
  | "generic";

/** What both forms send. Air quotes fill origin/destination/service/dropoff; sea quotes fill load. */
export type CargoSubmission = {
  mode: CargoMode;
  name: string;
  phone: string;
  email: string;
  locale: "en" | "sw";
  from: string;
  to: string;
  notes: string;
  /** Air only. */
  origin: AirOrigin | null;
  destination: AirDestination | null;
  service: AirService | null;
  dropoff: string | null;
  /** Sea only. */
  load: SeaLoad | null;
  items: FreightItem[] | PalletItem[] | ContainerItem[];
};

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

const text = (value: unknown, max: number) => String(value ?? "").trim().slice(0, max);

function positive(value: unknown, max: number, whole = false) {
  const n = Number(String(value ?? "").replace(",", "."));
  if (!Number.isFinite(n) || n <= 0 || n > max) return null;
  return whole ? (Number.isInteger(n) ? n : null) : Math.round(n * 100) / 100;
}

function parseJsonArray(raw: unknown): unknown[] {
  try {
    const value = JSON.parse(String(raw ?? "[]"));
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

const pick = <T extends string>(list: readonly T[], value: unknown): T | null => list.find((v) => v === value) ?? null;

// Upper limits for one piece: generous, as cargo can be a machine.
export const MAX_SIZE_CM = 1500;
export const MAX_PIECE_KG = 30000;
export const MAX_PALLET_HEIGHT_CM = 250;
export const MAX_PALLET_KG = 2000;
export const MAX_CONTAINERS = 100;

const isBlank = (v: unknown) => String(v ?? "").trim() === "";

function checkFreightItems(raw: unknown[]): FreightItem[] | null {
  const items: FreightItem[] = [];
  for (const row of raw) {
    const r = (row ?? {}) as Record<string, unknown>;
    const description = text(r.description, 200);
    if (!description && [r.length, r.width, r.height, r.weight].every(isBlank)) continue; // empty row
    const pieces = positive(r.pieces, 100000, true);
    const length = positive(r.length, MAX_SIZE_CM);
    const width = positive(r.width, MAX_SIZE_CM);
    const height = positive(r.height, MAX_SIZE_CM);
    const weight = positive(r.weight, MAX_PIECE_KG);
    if (!description || !pieces || !length || !width || !height || !weight) return null;
    items.push({ description, pieces, length, width, height, weight });
  }
  return items;
}

function checkPalletItems(raw: unknown[]): PalletItem[] | null {
  const items: PalletItem[] = [];
  for (const row of raw) {
    const r = (row ?? {}) as Record<string, unknown>;
    const description = text(r.description, 200);
    if (!description && [r.height, r.weight].every(isBlank)) continue; // empty row
    const pallet = pick(PALLET_SIZES, r.pallet);
    if (!pallet) return null;
    // Standard pallets have a fixed footprint, whatever the browser sent.
    const footprint = pallet === "custom" ? null : PALLET_FOOTPRINT[pallet];
    const pieces = positive(r.pieces, 1000, true);
    const length = footprint ? footprint.length : positive(r.length, 400);
    const width = footprint ? footprint.width : positive(r.width, 400);
    const height = positive(r.height, MAX_PALLET_HEIGHT_CM);
    const weight = positive(r.weight, MAX_PALLET_KG);
    if (!description || !pieces || !length || !width || !height || !weight) return null;
    items.push({ description, pallet, pieces, length, width, height, weight });
  }
  return items;
}

function checkContainerItems(raw: unknown[]): ContainerItem[] | null {
  const items: ContainerItem[] = [];
  for (const row of raw) {
    const r = (row ?? {}) as Record<string, unknown>;
    const description = text(r.description, 200);
    if (!description && isBlank(r.weight)) continue; // empty row
    const container = pick(CONTAINER_SIZES, r.container);
    const count = positive(r.count, MAX_CONTAINERS, true);
    const weight = isBlank(r.weight) ? null : positive(r.weight, MAX_PIECE_KG);
    if (!description || !container || !count || weight === null && !isBlank(r.weight)) return null;
    items.push({ description, container, count, weight });
  }
  return items;
}

/** Reads and checks a submitted form. Returns the clean data, or which part is wrong. */
export function checkSubmission(mode: CargoMode, formData: FormData): { data: CargoSubmission } | { error: CargoError } {
  const name = text(formData.get("name"), 120);
  const phone = text(formData.get("phone"), 30);
  const email = text(formData.get("email"), 200).toLowerCase();
  const notes = String(formData.get("notes") ?? "").trim();

  if (name.length < 2) return { error: "name" };
  if (!/^\+?[\d\s()-]{7,20}$/.test(phone) || phone.replace(/\D/g, "").length < 7) return { error: "phone" };
  if (!EMAIL.test(email)) return { error: "email" };
  if (notes.length > 2000) return { error: "notes" };

  const base = { mode, name, phone, email, notes, locale: formData.get("locale") === "sw" ? ("sw" as const) : ("en" as const) };
  const raw = parseJsonArray(formData.get("items"));
  const okCount = (list: unknown[] | null) => list && list.length > 0 && list.length <= MAX_ITEMS;

  if (mode === "air") {
    const origin = pick(AIR_ORIGINS, formData.get("origin"));
    const destination = pick(AIR_DESTINATIONS, formData.get("destination"));
    if (!origin || !destination) return { error: "route" };
    const service = pick(AIR_SERVICES, formData.get("service"));
    if (!service) return { error: "service" };
    // Drop-off points are in the UK only.
    const dropoff = origin === "uk" ? text(formData.get("dropoff"), 120) || null : null;
    const items = checkFreightItems(raw);
    if (!okCount(items)) return { error: "items" };
    return {
      data: {
        ...base,
        from: AIR_ORIGIN_PLACES[origin],
        to: AIR_DESTINATION_PLACES[destination],
        origin,
        destination,
        service,
        dropoff,
        load: null,
        items: items!,
      },
    };
  }

  const from = text(formData.get("from"), 120);
  const to = text(formData.get("to"), 120);
  if (from.length < 2 || to.length < 2) return { error: "route" };
  const load = pick(SEA_LOADS, formData.get("load"));
  if (!load) return { error: "load" };
  const items = load === "pallet" ? checkPalletItems(raw) : checkContainerItems(raw);
  if (!okCount(items)) return { error: "items" };
  return {
    data: { ...base, from, to, origin: null, destination: null, service: null, dropoff: null, load, items: items! },
  };
}
