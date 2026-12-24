import type { PaymentStatus } from "@/lib/shop-orders";

const STYLE: Record<PaymentStatus, [string, string]> = {
  paid: ["Paid", "bg-leaf-600 text-white"],
  unpaid: ["Not paid", "bg-red-50 text-red-700"],
  none: ["Pay by arrangement", "bg-navy-50 text-navy-800"],
};

/** Card payment: paid, not paid (payment page left), or an older order paid by arrangement. */
export function PaymentBadge({ status }: { status: PaymentStatus }) {
  const [label, style] = STYLE[status] ?? STYLE.none;
  return <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${style}`}>{label}</span>;
}
