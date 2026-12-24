"use client";

import Image from "next/image";
import { useState, useTransition } from "react";
import Link from "@/components/app-link";
import { formatKg, formatMoney, formatPrice, KIND_LABELS, onSale, photoUrl, type Product, type ProductKind } from "@/lib/products";
import { deleteProduct, setProductVisible } from "../../actions";
import { dangerButton, secondaryButton } from "../../ui";

const TABS: { value: "" | ProductKind; label: string }[] = [
  { value: "", label: "All" },
  { value: "order", label: KIND_LABELS.order },
  { value: "ready", label: KIND_LABELS.ready },
];

export function ProductList({ products }: { products: Product[] }) {
  const [kind, setKind] = useState<"" | ProductKind>("");
  const shown = kind ? products.filter((p) => p.kind === kind) : products;

  if (products.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-line bg-white p-10 text-center">
        <p className="font-semibold text-ink">No products yet.</p>
        <p className="mt-1 text-sm text-muted">Tap “Add product” to put your first product on the website.</p>
      </div>
    );
  }
  return (
    <>
      <div className="mb-4 flex flex-wrap gap-2">
        {TABS.map((tab) => (
          <button
            key={tab.value}
            type="button"
            onClick={() => setKind(tab.value)}
            aria-pressed={tab.value === kind}
            className={`rounded-full px-3 py-1.5 text-sm font-semibold ${tab.value === kind ? "bg-navy-700 text-white" : "bg-white text-ink ring-1 ring-line hover:ring-navy-600"}`}
          >
            {tab.label} ({tab.value ? products.filter((p) => p.kind === tab.value).length : products.length})
          </button>
        ))}
      </div>
      <ul className="space-y-2.5">
        {shown.map((p) => <Row key={p.id} product={p} />)}
      </ul>
    </>
  );
}

function Row({ product }: { product: Product }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");
  const run = (change: () => ReturnType<typeof deleteProduct>) =>
    startTransition(async () => setError((await change())?.error ?? ""));
  const remove = () => {
    if (confirm(`Delete "${product.name}" permanently?\n\nTip: use "Hide" instead if you might sell it again.`)) run(() => deleteProduct(product.id));
  };

  return (
    <li className={`flex flex-wrap items-center gap-3 rounded-2xl border border-line bg-white p-3 ${pending ? "opacity-50" : ""}`}>
      <div className="relative size-16 shrink-0 overflow-hidden rounded-xl border border-line bg-white">
        {product.images[0] && <Image src={photoUrl(product.images[0])} alt="" fill sizes="64px" className="object-cover" />}
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold text-ink">{product.name}</p>
        <p className="text-sm text-muted">
          {formatPrice(product, "Ask for the price")}
          {onSale(product) && <> · <s>{formatMoney(product.old_price, product.currency)}</s></>}
          {product.weight_kg != null && ` · ${formatKg(product.weight_kg)}`}
        </p>
        <div className="mt-1 flex flex-wrap gap-1.5 text-[11px] font-semibold">
          <span className={`rounded-full px-2 py-0.5 ${product.kind === "order" ? "bg-leaf-50 text-leaf-700" : "bg-navy-50 text-navy-800"}`}>{KIND_LABELS[product.kind]}</span>
          {!product.is_visible && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-amber-900">Hidden</span>}
          {!product.available && <span className="rounded-full bg-red-50 px-2 py-0.5 text-red-700">Not available</span>}
          {onSale(product) && <span className="rounded-full bg-red-600 px-2 py-0.5 text-white">Sale</span>}
          {product.currency === "TZS" && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-amber-900">Priced in TSh: set a £ price</span>}
        </div>
      </div>
      <div className="flex w-full gap-2 sm:w-auto">
        <Link href={`/admin/products/${product.id}`} className={`${secondaryButton} flex-1 sm:flex-none`}>Edit</Link>
        <button type="button" onClick={() => run(() => setProductVisible(product.id, !product.is_visible))} disabled={pending} className={`${secondaryButton} flex-1 sm:flex-none`}>
          {product.is_visible ? "Hide" : "Show"}
        </button>
        <button type="button" onClick={remove} disabled={pending} className={`${dangerButton} flex-1 sm:flex-none`}>Delete</button>
      </div>
      {error && <p role="alert" className="w-full text-sm font-medium text-red-700">{error}</p>}
    </li>
  );
}
