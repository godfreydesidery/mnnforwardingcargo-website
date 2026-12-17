import type { Metadata } from "next";
import Link from "@/components/app-link";
import { requireAdmin } from "@/lib/admin";
import { CARGO_COLUMNS, cargoReference, idFromReference, type CargoRequest } from "@/lib/cargo";
import { inputClass, secondaryButton } from "../../ui";
import { formatWhen, KindBadge, StatusBadge, summary } from "./shared";

export const metadata: Metadata = { title: "Requests" };

const STATUS_TABS = [
  { value: "open", label: "Open", statuses: ["new", "in_progress"] },
  { value: "done", label: "Done", statuses: ["done"] },
  { value: "cancelled", label: "Cancelled", statuses: ["cancelled"] },
  { value: "all", label: "All", statuses: null },
] as const;

const MODE_TABS = [
  { value: "", label: "Air & sea" },
  { value: "air", label: "Air" },
  { value: "sea", label: "Sea" },
] as const;

// New requests are all quotes. "Old orders" are the buy-for-me requests MNN no longer offers.
const KIND_TABS = [
  { value: "", label: "All kinds" },
  { value: "freight", label: "Quotes" },
  { value: "order", label: "Old orders" },
] as const;

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value)?.trim() ?? "";

export default async function AdminRequestsPage(props: PageProps<"/admin/requests">) {
  const { supabase } = await requireAdmin();
  const params = await props.searchParams;
  const tab = STATUS_TABS.find((s) => s.value === first(params.status)) ?? STATUS_TABS[0];
  const mode = MODE_TABS.find((m) => m.value === first(params.mode)) ?? MODE_TABS[0];
  const kind = KIND_TABS.find((k) => k.value === first(params.kind)) ?? KIND_TABS[0];
  const q = first(params.q);

  let query = supabase.from("cargo_requests").select(CARGO_COLUMNS).order("created_at", { ascending: false }).limit(200);
  if (tab.statuses) query = query.in("status", [...tab.statuses]);
  if (mode.value) query = query.eq("mode", mode.value);
  if (kind.value) query = query.eq("kind", kind.value);
  if (q) {
    const id = idFromReference(q);
    // Quotes, wildcards and backslashes would change the "or" filter, so they are taken out of the search words.
    const like = `"%${q.replace(/["%*\\]/g, " ").trim()}%"`;
    query = id != null ? query.eq("id", id) : query.or(`name.ilike.${like},phone.ilike.${like},email.ilike.${like}`);
  }
  const { data, error } = await query;
  const requests = (data ?? []) as CargoRequest[];

  const href = (change: Record<string, string>) => {
    const sp = new URLSearchParams({ status: tab.value, mode: mode.value, kind: kind.value, q, ...change });
    for (const [key, value] of [...sp]) if (!value || (key === "status" && value === "open")) sp.delete(key);
    const s = sp.toString();
    return s ? `/admin/requests?${s}` : "/admin/requests";
  };
  const pill = (active: boolean) =>
    `rounded-full px-3 py-1.5 text-sm font-semibold ${active ? "bg-navy-700 text-white" : "bg-white text-ink ring-1 ring-line hover:ring-navy-600"}`;

  return (
    <>
      <div className="mb-5">
        <h1 className="text-2xl font-black text-ink">Cargo requests</h1>
        <p className="text-sm text-muted">From the air and sea cargo quote forms on the website.</p>
      </div>

      {first(params.deleted) && (
        <p role="status" className="mb-4 rounded-xl bg-leaf-50 p-3 text-sm font-semibold text-leaf-700">Request deleted.</p>
      )}

      <div className="mb-3 flex flex-wrap gap-2">
        {STATUS_TABS.map((s) => (
          <Link key={s.value} href={href({ status: s.value })} className={pill(s.value === tab.value)}>{s.label}</Link>
        ))}
        <span className="mx-1 hidden w-px bg-line sm:block" />
        {MODE_TABS.map((m) => (
          <Link key={m.value} href={href({ mode: m.value })} className={pill(m.value === mode.value)}>{m.label}</Link>
        ))}
        <span className="mx-1 hidden w-px bg-line sm:block" />
        {KIND_TABS.map((k) => (
          <Link key={k.value} href={href({ kind: k.value })} className={pill(k.value === kind.value)}>{k.label}</Link>
        ))}
      </div>

      <form action="/admin/requests" className="mb-4 flex gap-2">
        {tab.value !== "open" && <input type="hidden" name="status" value={tab.value} />}
        {mode.value && <input type="hidden" name="mode" value={mode.value} />}
        {kind.value && <input type="hidden" name="kind" value={kind.value} />}
        <input
          type="search"
          name="q"
          defaultValue={q}
          placeholder="Reference (AF-1001, SF-1002), name, phone or email"
          aria-label="Find a request"
          className={inputClass}
        />
        <button className={`${secondaryButton} h-12 px-4`}>Find</button>
      </form>

      {error && <p className="mb-4 rounded-xl bg-red-50 p-3 text-sm text-red-800">{error.message}</p>}

      {requests.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line bg-white p-10 text-center">
          <p className="font-semibold text-ink">{q ? "No requests match your search." : "No requests here yet."}</p>
          <p className="mt-1 text-sm text-muted">New requests from the website appear here straight away.</p>
        </div>
      ) : (
        <ul className="space-y-2.5">
          {requests.map((r) => (
            <li key={r.id}>
              <Link
                href={`/admin/requests/${r.id}`}
                className={`block rounded-2xl border bg-white p-4 hover:border-navy-600 ${r.status === "new" ? "border-leaf-500" : "border-line"}`}
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-black text-navy-700">{cargoReference(r.kind, r.id, r.mode)}</span>
                  <KindBadge mode={r.mode} kind={r.kind} service={r.service} load_type={r.load_type} />
                  <StatusBadge status={r.status} />
                  <span className="ml-auto text-xs text-muted">{formatWhen(r.created_at)}</span>
                </div>
                <p className="mt-1.5 font-semibold text-ink">
                  {r.name} <span className="font-normal text-muted">· {r.phone}</span>
                </p>
                <p className="truncate text-sm text-muted">{summary(r)}</p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
