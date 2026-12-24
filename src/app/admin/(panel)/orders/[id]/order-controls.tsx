"use client";

import type { CargoStatus } from "@/lib/cargo";
import { deleteShopOrder, updateShopOrder } from "../../../actions";
import { FollowUp } from "../../requests/[id]/request-controls";

/** Shop orders: status, notes and delete. */
export function OrderControls({ id, status, adminNotes, reference }: { id: number; status: CargoStatus; adminNotes: string; reference: string }) {
  return (
    <FollowUp
      status={status}
      adminNotes={adminNotes}
      noun="order"
      notesPlaceholder="e.g. Delivery agreed for Saturday. Avocados arrive on the 12 Jan flight."
      confirmDelete={`Delete order ${reference} permanently?`}
      save={updateShopOrder.bind(null, id)}
      remove={() => deleteShopOrder(id)}
    />
  );
}
