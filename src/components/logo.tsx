import Link from "@/components/app-link";
import { PlaneIcon } from "./icons";

// Placeholder logo until MNN has its own: a plane mark plus the name, drawn in code.
// To use a real logo, put e.g. logo-wide.png in /public and replace the inside of the
// link with <Image src="/logo-wide.png" … /> (as the MTG website does).
export function Logo({ href, label, className = "h-12 sm:h-14" }: { href: string; label: string; className?: string }) {
  return (
    <Link href={href} aria-label={label} className={`flex shrink-0 items-center gap-2.5 ${className}`}>
      <span className="grid aspect-square h-full place-items-center rounded-xl bg-navy-700 text-white">
        <PlaneIcon className="size-[55%] -rotate-12" />
      </span>
      <span className="leading-none" aria-hidden="true">
        <span className="block text-2xl font-extrabold tracking-tight text-navy-700 sm:text-[28px]">MNN</span>
        <span className="mt-1 block text-[11px] font-semibold uppercase tracking-[0.18em] text-leaf-600 sm:text-xs">Forwarding Cargo</span>
      </span>
    </Link>
  );
}
