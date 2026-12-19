/** Numbered "how it works" cards. */
export function Steps({ id, title, steps }: { id: string; title: string; steps: string[][] }) {
  return (
    <section aria-labelledby={id}>
      <h2 id={id} className="text-lg font-extrabold text-ink">{title}</h2>
      <ol className="mt-4 grid gap-4 sm:grid-cols-3">
        {steps.map(([name, text], i) => (
          <li key={name} className="rounded-2xl border border-line bg-white p-4">
            <span className="grid size-8 place-items-center rounded-full bg-navy-700 text-sm font-bold text-white">{i + 1}</span>
            <h3 className="mt-3 font-bold text-ink">{name}</h3>
            <p className="mt-1 text-sm text-muted">{text}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
