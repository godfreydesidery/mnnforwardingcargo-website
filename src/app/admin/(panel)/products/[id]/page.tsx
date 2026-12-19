import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "@/components/app-link";
import { requireAdmin } from "@/lib/admin";
import { toProduct } from "@/lib/catalog";
import { PRODUCT_COLUMNS } from "@/lib/products";
import { ProductForm } from "../product-form";

export const metadata: Metadata = { title: "Edit product" };

export default async function EditProductPage(props: PageProps<"/admin/products/[id]">) {
  const { supabase } = await requireAdmin();
  const { id } = await props.params;
  const { data } = await supabase.from("mnn_products").select(PRODUCT_COLUMNS).eq("id", id).maybeSingle();
  if (!data) notFound();
  const product = toProduct(data);

  return (
    <>
      <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
        <h1 className="text-2xl font-black text-ink">Edit product</h1>
        {product.is_visible && (
          <Link href={`/products/${product.slug}`} target="_blank" className="text-sm font-semibold text-navy-600 hover:underline">View on website</Link>
        )}
      </div>
      <ProductForm product={product} />
    </>
  );
}
