import type { Metadata } from "next";
import { requireAdmin } from "@/lib/admin";
import { ProductForm } from "../product-form";

export const metadata: Metadata = { title: "Add product" };

export default async function NewProductPage() {
  await requireAdmin();
  return (
    <>
      <h1 className="mb-5 text-2xl font-black text-ink">Add product</h1>
      <ProductForm />
    </>
  );
}
