import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "@/components/app-link";
import { MailIcon, PhoneIcon, WhatsAppIcon } from "@/components/icons";
import { requireAdmin } from "@/lib/admin";
import { whatsappNumber } from "@/lib/cargo";
import { formatKg, formatMoney, KIND_LABELS } from "@/lib/products";
import { itemsSummary, orderReference, SHOP_ORDER_COLUMNS, toShopOrder } from "@/lib/shop-orders";
import { formatWhen } from "../../../format";
import { secondaryButton } from "../../../ui";
import { StatusBadge } from "../../requests/shared";
import { PaymentBadge } from "../payment-badge";
import { OrderControls } from "./order-controls";

export const metadata: Metadata = { title: "Order" };

const box = "rounded-2xl border border-line bg-white p-4 sm:p-6";

// Opening lines for replies, in the language the customer used on the website.
const replyText = {
  en: {
    whatsapp: (name: string, ref: string, product: string) => `Hello ${name}, this is Organic Farm Shop (MNN) about your order ${ref}: ${product}.`,
    subject: (ref: string) => `Your Organic Farm Shop order ${ref}`,
  },
  sw: {
    whatsapp: (name: string, ref: string, product: string) => `Habari ${name}, ni Organic Farm Shop (MNN) kuhusu oda yako ${ref}: ${product}.`,
    subject: (ref: string) => `Oda yako ya Organic Farm Shop ${ref}`,
  },
};

export default async function AdminOrderPage(props: PageProps<"/admin/orders/[id]">) {
  const { supabase } = await requireAdmin();
  const { id } = await props.params;
  if (!/^\d{1,15}$/.test(id)) notFound();
  const { data } = await supabase.from("mnn_shop_orders").select(SHOP_ORDER_COLUMNS).eq("id", Number(id)).maybeSingle();
  if (!data) notFound();

  const order = toShopOrder(data);
  const ref = orderReference(order.id);
  const reply = replyText[order.locale] ?? replyText.en;
  const contact = [
    {
      icon: <WhatsAppIcon className="size-4" />,
      label: "WhatsApp",
      href: `https://wa.me/${whatsappNumber(order.phone)}?text=${encodeURIComponent(reply.whatsapp(order.name.split(" ")[0], ref, itemsSummary(order.items)))}`,
    },
    { icon: <PhoneIcon className="size-4" />, label: "Call", href: `tel:${order.phone.replace(/[^\d+]/g, "")}` },
    { icon: <MailIcon className="size-4" />, label: "Email", href: `mailto:${order.email}?subject=${encodeURIComponent(reply.subject(ref))}` },
  ];

  return (
    <>
      <Link href="/admin/orders" className="text-sm font-semibold text-navy-600 hover:underline">← All orders</Link>
      <div className="mb-5 mt-2 flex flex-wrap items-center gap-2">
        <h1 className="text-2xl font-black text-ink">{ref}</h1>
        <PaymentBadge status={order.payment_status} />
        <StatusBadge status={order.status} />
        <span className="w-full text-sm text-muted">
          Sent {formatWhen(order.created_at)} · {order.locale === "sw" ? "in Swahili" : "in English"}
          {order.paid_at && ` · paid by card ${formatWhen(order.paid_at)}`}
        </span>
      </div>

      <div className="space-y-4">
        {order.payment_status === "unpaid" && (
          <p className="rounded-xl bg-red-50 p-3 text-sm font-medium text-red-800">
            Not paid: the customer opened the payment page but did not pay. Don’t send anything unless they pay. You can cancel or delete this order.
          </p>
        )}
        <section className={box}>
          <h2 className="font-bold text-ink">Products</h2>
          <ul className="mt-3 divide-y divide-line">
            {order.items.map((item, n) => (
              <li key={n} className="flex items-start justify-between gap-3 py-2.5">
                <div>
                  {item.product_id ? (
                    <Link href={`/admin/products/${item.product_id}`} className="font-semibold text-ink hover:underline">{item.name}</Link>
                  ) : (
                    <span className="font-semibold text-ink">{item.name}</span>
                  )}
                  <p className="text-sm text-muted">
                    {KIND_LABELS[item.kind]} · {item.price == null ? "no price set" : formatMoney(item.price, order.currency)}
                    {item.unit && ` / ${item.unit}`}
                    {item.weight_kg != null && ` · ${formatKg(item.weight_kg)}`}
                  </p>
                </div>
                <div className="shrink-0 text-right">
                  <span className="rounded-lg bg-navy-50 px-2.5 py-1 text-sm font-bold text-navy-800">× {item.qty}</span>
                  {item.total != null && <p className="mt-1 text-sm font-semibold text-ink">{formatMoney(item.total, order.currency)}</p>}
                </div>
              </li>
            ))}
          </ul>
          <p className="mt-3 rounded-xl bg-leaf-50 p-3 font-bold text-ink">
            {order.payment_status === "paid" ? "Total paid" : "Total"}: {order.total == null ? "to agree with the customer" : formatMoney(order.total, order.currency)}
            {order.total_weight_kg != null && <span className="font-semibold text-muted"> · For Order weight {formatKg(order.total_weight_kg)}</span>}
          </p>
          <p className="mt-1 text-xs text-muted">The prices as they were when the order was placed. Delivery is not included.</p>
        </section>

        <section className={box}>
          <h2 className="font-bold text-ink">Customer</h2>
          <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-3">
            <div><dt className="text-muted">Name</dt><dd className="font-semibold text-ink">{order.name}</dd></div>
            <div><dt className="text-muted">Phone</dt><dd className="font-semibold text-ink">{order.phone}</dd></div>
            <div><dt className="text-muted">Email</dt><dd className="break-all font-semibold text-ink">{order.email}</dd></div>
          </dl>
          <div className="mt-4 flex flex-wrap gap-2">
            {contact.map((c) => (
              <a key={c.label} href={c.href} target={c.label === "WhatsApp" ? "_blank" : undefined} rel="noreferrer" className={secondaryButton}>
                {c.icon} {c.label}
              </a>
            ))}
          </div>
        </section>

        {order.notes && (
          <section className={box}>
            <h2 className="font-bold text-ink">Customer’s note</h2>
            <p className="mt-2 whitespace-pre-line text-sm text-ink">{order.notes}</p>
          </section>
        )}

        <OrderControls id={order.id} status={order.status} adminNotes={order.admin_notes} reference={ref} />
      </div>
    </>
  );
}
