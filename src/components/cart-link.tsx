"use client";

import Link from "@/components/app-link";
import { CartIcon } from "@/components/icons";
import { useCart } from "@/lib/cart";

/** The cart button in the header, with how many items are in it. */
export function CartLink({ href, label, className = "" }: { href: string; label: string; className?: string }) {
  const lines = useCart();
  const count = lines?.reduce((n, line) => n + line.qty, 0) ?? 0;
  return (
    <Link
      href={href}
      aria-label={count ? `${label} (${count})` : label}
      className={`relative grid size-11 shrink-0 place-items-center rounded-lg border border-line text-ink hover:border-leaf-500 hover:text-leaf-700 ${className}`}
    >
      <CartIcon className="size-6" />
      {count > 0 && (
        <span aria-hidden="true" className="absolute -right-2 -top-2 grid h-5 min-w-5 place-items-center rounded-full bg-leaf-600 px-1 text-[11px] font-bold text-white">
          {count > 99 ? "99+" : count}
        </span>
      )}
    </Link>
  );
}
