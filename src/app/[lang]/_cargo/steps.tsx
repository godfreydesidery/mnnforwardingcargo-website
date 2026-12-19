import { Steps } from "@/components/steps";
import type { Dictionary } from "@/lib/i18n";

/** How a cargo quote works, under the air and sea forms. */
export function CargoSteps({ t }: { t: Dictionary }) {
  return (
    <div className="mx-auto max-w-5xl px-4 pb-12 pt-4">
      <Steps id="steps-title" title={t.cargo.stepsTitle} steps={t.cargo.steps} />
    </div>
  );
}
