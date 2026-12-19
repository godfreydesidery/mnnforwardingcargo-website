import { redirect } from "next/navigation";

// /admin opens the shop orders.
export default function AdminHome() {
  redirect("/admin/orders");
}
