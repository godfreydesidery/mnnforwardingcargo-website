"use client";

import { useState } from "react";
import { MAX_QTY } from "@/lib/shop-orders";

type Props = { value: number; onChange: (qty: number) => void; label: string; less: string; more: string };

const clamp = (n: number) => Math.min(MAX_QTY, Math.max(1, Math.round(n)));

/** − [ 3 ] +   A whole number from 1 to 1000. Typing works too; a half-typed value is put back on leaving the box. */
export function QtyInput({ value, onChange, label, less, more }: Props) {
  const [text, setText] = useState(String(value));
  const [shown, setShown] = useState(value);
  if (value !== shown) {
    // Changed from outside (the buttons, or another tab): show the new number.
    setShown(value);
    setText(String(value));
  }
  const step = (by: number) => onChange(clamp(value + by));
  const button = "grid w-11 place-items-center text-xl font-bold text-navy-700 hover:bg-navy-50 disabled:opacity-30";

  return (
    <div className="inline-flex h-11 items-stretch overflow-hidden rounded-xl border border-line bg-white">
      <button type="button" aria-label={less} onClick={() => step(-1)} disabled={value <= 1} className={button}>−</button>
      <input
        aria-label={label}
        inputMode="numeric"
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          const n = Number(e.target.value);
          if (Number.isInteger(n) && n >= 1 && n <= MAX_QTY) onChange(n);
        }}
        onBlur={() => setText(String(value))}
        className="w-14 border-x border-line text-center text-[16px] font-bold text-ink focus:outline-none focus:ring-2 focus:ring-inset focus:ring-leaf-100"
      />
      <button type="button" aria-label={more} onClick={() => step(1)} disabled={value >= MAX_QTY} className={button}>+</button>
    </div>
  );
}
