import { redirect } from "next/navigation";

// The cargo requests are the whole admin panel, so /admin opens them.
export default function AdminHome() {
  redirect("/admin/requests");
}
