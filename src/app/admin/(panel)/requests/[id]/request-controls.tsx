"use client";

import { useActionState, useTransition } from "react";
import { Spinner } from "@/components/spinner";
import { CARGO_STATUSES, type CargoStatus } from "@/lib/cargo";
import { deleteCargoRequest, updateCargoRequest, type FormState } from "../../../actions";
import { dangerButton, inputClass, primaryButton } from "../../../ui";

type FollowUpProps = {
  status: CargoStatus;
  adminNotes: string;
  /** What it is called on the page: "request" or "order". */
  noun: string;
  notesPlaceholder: string;
  confirmDelete: string;
  save: (prev: FormState, formData: FormData) => Promise<FormState>;
  remove: () => Promise<void>;
};

/** Cargo requests: status, notes and delete. */
export function RequestControls({
  id,
  status,
  adminNotes,
  reference,
}: {
  id: number;
  status: CargoStatus;
  adminNotes: string;
  reference: string;
}) {
  return (
    <FollowUp
      status={status}
      adminNotes={adminNotes}
      noun="request"
      notesPlaceholder="e.g. Quoted £120 by email on 6 Dec. Waiting for payment."
      confirmDelete={`Delete request ${reference} and its photos permanently?`}
      save={updateCargoRequest.bind(null, id)}
      remove={() => deleteCargoRequest(id)}
    />
  );
}

/** Status, MNN's own notes, and delete. Shared by cargo requests and shop orders. */
export function FollowUp({ status, adminNotes, noun, notesPlaceholder, confirmDelete, save, remove }: FollowUpProps) {
  const [state, action, saving] = useActionState(save, undefined);
  const [deleting, startDelete] = useTransition();

  const onDelete = () => {
    if (confirm(`${confirmDelete}\n\nTip: set the status to "Cancelled" instead to keep a record.`)) {
      startDelete(() => remove());
    }
  };

  return (
    <section className="rounded-2xl border border-line bg-white p-4 sm:p-6">
      <h2 className="font-bold text-ink">Follow-up</h2>
      <form action={action} className="mt-3 space-y-4">
        <fieldset>
          <legend className="mb-2 text-sm font-semibold text-ink">Status</legend>
          <div className="flex flex-wrap gap-2">
            {CARGO_STATUSES.map((s) => (
              <label
                key={s.value}
                className="cursor-pointer rounded-xl border border-line px-3.5 py-2 text-sm font-semibold text-ink has-[:checked]:border-navy-700 has-[:checked]:bg-navy-700 has-[:checked]:text-white"
              >
                <input type="radio" name="status" value={s.value} defaultChecked={s.value === status} className="sr-only" />
                {s.label}
              </label>
            ))}
          </div>
        </fieldset>
        <label className="block">
          <span className="mb-1 block text-sm font-semibold text-ink">Notes for MNN (the customer never sees these)</span>
          <textarea
            name="admin_notes"
            rows={4}
            defaultValue={adminNotes}
            maxLength={5000}
            placeholder={notesPlaceholder}
            className={`${inputClass} h-auto py-3`}
          />
        </label>
        {state?.error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm font-medium text-red-800">{state.error}</p>}
        {state?.ok && !saving && <p role="status" className="text-sm font-semibold text-leaf-700">{state.ok}</p>}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button type="submit" disabled={saving} className={primaryButton}>
            {saving ? <><Spinner /> Saving…</> : "Save"}
          </button>
          <button type="button" onClick={onDelete} disabled={deleting} className={dangerButton}>
            {deleting ? <><Spinner /> Deleting…</> : `Delete ${noun}`}
          </button>
        </div>
      </form>
    </section>
  );
}
