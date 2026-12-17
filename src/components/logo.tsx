import Image from "next/image";
import Link from "@/components/app-link";

// MNN's logo: the ship-and-plane mark (public/logo-mark.png) with the name beside it,
// so the name stays readable at header size. The full logo with the name under
// the mark is public/logo.png (used for link previews).
export function Logo({ href, label, className = "h-12 sm:h-14" }: { href: string; label: string; className?: string }) {
  return (
    <Link href={href} aria-label={label} className={`flex shrink-0 items-center gap-2.5 ${className}`}>
      <Image src="/logo-mark.png" alt="" width={480} height={489} priority className="h-full w-auto" />
      <span className="leading-none" aria-hidden="true">
        <span className="block text-2xl font-extrabold tracking-tight text-leaf-500 sm:text-[28px]">MNN</span>
        <span className="mt-1 block text-[11px] font-bold uppercase tracking-[0.18em] text-navy-900 sm:text-xs">Forwarding</span>
      </span>
    </Link>
  );
}
