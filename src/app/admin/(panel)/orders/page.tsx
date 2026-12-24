import type { Metadata } from "next";
import Link from "@/components/app-link";
import { requireAdmin } from "@/lib/admin";
import { formatKg, formatMoney, KIND_LABELS } from "@/lib/products";
import { idFromOrderReference, itemsSummary, orderReference, SHOP_ORDER_COLUMNS, toShopOrder } from "@/lib/shop-orders";
import { formatWhen } from "../../format";
import { inputClass, secondaryButton } from "../../ui";
import { StatusBadge } from "../requests/shared";
import { PaymentBadge } from "./payment-badge";

export const metadata: Metadata = { title: "Orders" };

// "Not paid" = the customer opened the payment page but didn't pay (closed it, or the card failed).
// The other tabs leave those out, so they only show orders to act on.
const TABS = [
  { value: "open", label: "Open", statuses: ["new", "in_progress"], unpaid: false },
  { value: "done", label: "Done", statuses: ["done"], unpaid: false },
  { value: "cancelled", label: "Cancelled", statuses: ["cancelled"], unpaid: false },
  { value: "unpaid", label: "Not paid", statuses: null, unpaid: true },
  { value: "all", label: "All", statuses: null, unpaid: null },
] as const;

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value)?.trim() ?? "";

export default async function AdminOrdersPage(props: PageProps<"/admin/orders">) {
  const { supabase } = await requireAdmin();
  const params = await props.searchParams;
  const tab = TABS.find((s) => s.value === first(params.status)) ?? TABS[0];
  const q = first(params.q);

  let query = supabase.from("mnn_shop_orders").select(SHOP_ORDER_COLUMNS).order("created_at", { ascending: false }).limit(200);
  if (tab.statuses) query = query.in("status", [...tab.statuses]);
  if (tab.unpaid === true) query = query.eq("payment_status", "unpaid");
  if (tab.unpaid === false) query = query.neq("payment_status", "unpaid");
  if (q) {
    const id = idFromOrderReference(q);
    // Quotes, wildcards and backslashes would change the "or" filter, so they are taken out of the search words.
    const like = `"%${q.replace(/["%*\\]/g, " ").trim()}%"`;
    query = id != null ? query.eq("id", id) : query.or(`name.ilike.${like},phone.ilike.${like},email.ilike.${like},product_name.ilike.${like}`);
  }
  const { data, error } = await query;
  const orders = (data ?? []).map(toShopOrder);

  const href = (status: string) => {
    const sp = new URLSearchParams();
    if (status !== "open") sp.set("status", status);
    if (q) sp.set("q", q);
    return sp.size ? `/admin/orders?${sp}` : "/admin/orders";
  };

  return (
    <>
      <div className="mb-5">
        <h1 className="text-2xl font-black text-ink">Shop orders</h1>
        <p className="text-sm text-muted">From the Organic Farm Shop on the website, paid by card. Contact the customer to arrange the delivery.</p>
      </div>
      {first(params.deleted) && <p role="status" className="mb-4 rounded-xl bg-leaf-50 p-3 text-sm font-semibold text-leaf-700">Order deleted.</p>}

      <div className="mb-3 flex flex-wrap gap-2">
        {TABS.map((s) => (
          <Link
            key={s.value}
            href={href(s.value)}
            className={`rounded-full px-3 py-1.5 text-sm font-semibold ${s.value === tab.value ? "bg-navy-700 text-white" : "bg-white text-ink ring-1 ring-line hover:ring-navy-600"}`}
          >
            {s.label}
          </Link>
        ))}
      </div>
      <form action="/admin/orders" className="mb-4 flex gap-2">
        {tab.value !== "open" && <input type="hidden" name="status" value={tab.value} />}
        <input type="search" name="q" defaultValue={q} placeholder="Order (OF-1001), name, phone or email" aria-label="Find an order" className={inputClass} />
        <button className={`${secondaryButton} h-12 px-4`}>Find</button>
      </form>

      {error ? (
        <p className="rounded-xl bg-red-50 p-3 text-sm text-red-800">
          {error.message}. Run supabase/schema.sql again in the Supabase SQL Editor (see README.md).
        </p>
      ) : orders.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line bg-white p-10 text-center">
          <p className="font-semibold text-ink">{q ? "No orders match your search." : "No orders here yet."}</p>
          <p className="mt-1 text-sm text-muted">New orders from the website appear here straight away.</p>
        </div>
      ) : (
        <ul className="space-y-2.5">
          {orders.map((o) => (
            <li key={o.id}>
              <Link href={`/admin/orders/${o.id}`} className={`block rounded-2xl border bg-white p-4 hover:border-navy-600 ${o.status === "new" ? "border-leaf-500" : "border-line"}`}>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-black text-navy-700">{orderReference(o.id)}</span>
                  {[...new Set(o.items.map((i) => i.kind))].map((kind) => (
                    <span key={kind} className="rounded-full border border-line px-2 py-0.5 text-[11px] font-semibold text-ink">{KIND_LABELS[kind]}</span>
                  ))}
                  <PaymentBadge status={o.payment_status} />
                  <StatusBadge status={o.status} />
                  <span className="ml-auto text-xs text-muted">{formatWhen(o.created_at)}</span>
                </div>
                <p className="mt-1.5 font-semibold text-ink">{o.name} <span className="font-normal text-muted">· {o.phone}</span></p>
                <p className="truncate text-sm text-muted">
                  {itemsSummary(o.items)} · {o.total == null ? "price to agree" : formatMoney(o.total, o.currency)}
                  {o.total_weight_kg != null && ` · ${formatKg(o.total_weight_kg)}`}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
