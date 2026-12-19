/** The red star after a required field's label. */
export function Req({ label }: { label: string }) {
  return (
    <span className="text-red-700" title={label}>
      *<span className="sr-only"> ({label})</span>
    </span>
  );
}
