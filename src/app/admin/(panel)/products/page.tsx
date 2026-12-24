import type { Metadata } from "next";
import Link from "@/components/app-link";
import { requireAdmin } from "@/lib/admin";
import { toProduct } from "@/lib/catalog";
import { PRODUCT_COLUMNS } from "@/lib/products";
import { primaryButton } from "../../ui";
import { ProductList } from "./product-list";

export const metadata: Metadata = { title: "Products" };

export default async function AdminProductsPage(props: PageProps<"/admin/products">) {
  const { supabase } = await requireAdmin();
  const [{ saved }, { data, error }] = await Promise.all([
    props.searchParams,
    supabase.from("mnn_products").select(PRODUCT_COLUMNS).order("created_at", { ascending: false }),
  ]);

  return (
    <>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black text-ink">Products</h1>
          <p className="text-sm text-muted">Everything in the Organic Farm Shop on the website.</p>
        </div>
        <Link href="/admin/products/new" className={primaryButton}>+ Add product</Link>
      </div>
      {saved && <p role="status" className="mb-4 rounded-xl bg-leaf-50 p-3 text-sm font-semibold text-leaf-700">Saved. The website is updated.</p>}
      {error ? (
        <p className="rounded-xl bg-red-50 p-3 text-sm text-red-800">
          {error.message}. Run supabase/schema.sql again in the Supabase SQL Editor (see README.md).
        </p>
      ) : (
        <ProductList products={data.map(toProduct)} />
      )}
    </>
  );
}
