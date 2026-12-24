"use client";

import { useState } from "react";
import Link from "@/components/app-link";
import { ArrowRightIcon, CartIcon } from "@/components/icons";
import { QtyInput } from "@/components/qty-input";
import { card, fieldLabel, primaryButton } from "@/components/form-ui";
import { addToCart } from "@/lib/cart";
import type { Dictionary, Locale } from "@/lib/i18n";
import { formatKg, formatMoney, type Product } from "@/lib/products";

type Props = {
  product: Pick<Product, "id" | "kind" | "weight_kg"> & { price: number };
  locale: Locale;
  t: Dictionary["cart"];
};

/** How many, then into the cart. Paying happens in the cart, for everything at once. */
export function AddToCart({ product, locale, t }: Props) {
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const weight = product.kind === "order" && product.weight_kg != null ? product.weight_kg * qty : null;

  return (
    <div className={card}>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <span className={fieldLabel}>{t.qty}</span>
          <QtyInput value={qty} onChange={(n) => { setQty(n); setAdded(false); }} label={t.qty} less={t.less} more={t.more} />
        </div>
        <p className="pb-2 text-right text-sm text-muted" aria-live="polite">
          {weight != null && <>{formatKg(weight)} · </>}
          <span className="text-lg font-extrabold text-navy-700">{formatMoney(product.price * qty, "GBP")}</span>
        </p>
      </div>
      <button type="button" onClick={() => { addToCart(product.id, qty); setAdded(true); }} className={`${primaryButton} mt-4 w-full`}>
        <CartIcon className="size-5" /> {t.add}
      </button>
      {added && (
        <p role="status" className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-leaf-50 p-3 text-sm font-medium text-leaf-700">
          {t.added}
          <Link href={`/${locale}/cart`} className="inline-flex items-center gap-1 font-bold hover:underline">
            {t.view} <ArrowRightIcon />
          </Link>
        </p>
      )}
      <p className="mt-3 text-xs text-muted">{t.secure}</p>
    </div>
  );
}
