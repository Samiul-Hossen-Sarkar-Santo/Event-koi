import Link from "next/link";
import { cn } from "@/lib/utils";

/** Simple koi-inspired mark: an orange fish shape inside a rounded square. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={cn("size-8", className)} aria-hidden>
      <rect width="32" height="32" rx="9" fill="#c2410c" />
      <path d="M7 16c3.5-5.5 9-7 13.5-4.5L25 8.5v15L20.5 20.5C16 23 10.5 21.5 7 16z" fill="#fff7ed" />
      <circle cx="12" cy="15" r="1.4" fill="#7c2d12" />
      <path d="M15 13.5c1.2.6 1.2 4.4 0 5" stroke="#fdba74" strokeWidth="1.3" fill="none" strokeLinecap="round" />
    </svg>
  );
}

export function Logo({ className, label = "Event Koi home" }: { className?: string; label?: string }) {
  return (
    <Link href="/" className={cn("flex shrink-0 items-center gap-2 whitespace-nowrap font-display text-lg font-extrabold tracking-tight text-ink", className)} aria-label={label}>
      <LogoMark />
      <span>
        Event Koi<span className="text-brand-700">?!</span>
      </span>
    </Link>
  );
}
