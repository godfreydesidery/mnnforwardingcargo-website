"use client";

import { useEffect } from "react";
import { clearCart } from "@/lib/cart";

/** Empties the cart once the payment is confirmed. Renders nothing. */
export function ClearCart() {
  useEffect(() => clearCart(), []);
  return null;
}
