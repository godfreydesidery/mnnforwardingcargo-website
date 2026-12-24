import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "@/components/app-link";
import { createSessionClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { signOut } from "../actions";

export const metadata: Metadata = { title: "Orders" };

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className="flex flex-1 flex-col">
      <header className="sticky top-0 z-30 bg-navy-800 text-white">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 px-4 py-3">
          <Link href="/admin/orders" className="text-lg font-black tracking-tight">
            MNN <span className="font-semibold text-leaf-100">Admin</span>
          </Link>
          <nav className="-mx-3 flex flex-wrap items-center gap-x-1 text-sm font-semibold sm:mx-0">
            <Link href="/admin/orders" className="flex items-center gap-1.5 rounded-lg px-3 py-2 hover:bg-white/10">
              Orders
              <Suspense>
                <NewCount table="mnn_shop_orders" />
              </Suspense>
            </Link>
            <Link href="/admin/products" className="rounded-lg px-3 py-2 hover:bg-white/10">Products</Link>
            <Link href="/admin/requests" className="flex items-center gap-1.5 rounded-lg px-3 py-2 hover:bg-white/10">
              Cargo
              <Suspense>
                <NewCount table="cargo_requests" />
              </Suspense>
            </Link>
            <Link href="/admin/rates" className="rounded-lg px-3 py-2 hover:bg-white/10">Air rates</Link>
            <Link href="/" target="_blank" className="rounded-lg px-3 py-2 hover:bg-white/10">View site</Link>
            <form action={signOut}>
              <button className="rounded-lg px-3 py-2 text-leaf-100 hover:bg-white/10">Log out</button>
            </form>
          </nav>
        </div>
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 sm:py-8">{children}</main>
    </div>
  );
}

/** How many new orders or cargo requests are waiting, next to the menu link. Nothing when there are none. */
async function NewCount({ table }: { table: "mnn_shop_orders" | "cargo_requests" }) {
  if (!isSupabaseConfigured) return null;
  const supabase = await createSessionClient();
  let query = supabase.from(table).select("id", { count: "exact", head: true }).eq("status", "new");
  // Shop orders whose payment was never finished are not waiting for MNN.
  if (table === "mnn_shop_orders") query = query.neq("payment_status", "unpaid");
  const { count } = await query;
  if (!count) return null;
  return (
    <span className="grid h-5 min-w-5 place-items-center rounded-full bg-leaf-500 px-1.5 text-[11px] font-bold leading-none text-white">
      <span className="sr-only">, new: </span>{count}
    </span>
  );
}
