import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Tx } from "./tx";

type Variant = "primary" | "koi" | "ink" | "inkOutline" | "secondary" | "outline" | "outlineDark" | "ghost" | "danger" | "dark";
type Size = "sm" | "md" | "lg";

/* Buttons are fully round and flat. Primary is ink; "koi" (red) is kept for the one big call to action on a page. */
const base =
  "press inline-flex items-center justify-center gap-2 rounded-full font-semibold disabled:cursor-not-allowed disabled:opacity-60 disabled:active:scale-100 whitespace-nowrap";
const variants: Record<Variant, string> = {
  primary: "bg-primary text-primary-ink hover:bg-primary-hover",
  koi: "bg-koi text-white hover:bg-koi-hover",
  /* Always near-black, in both themes: for buttons sitting on a koi-red or gold field. */
  ink: "bg-[#0e1a16] text-white hover:bg-[#24352f]",
  inkOutline: "border-2 border-[#0e1a16]/30 bg-transparent text-[#0e1a16] hover:border-[#0e1a16]",
  secondary: "bg-brand-50 text-brand-800 hover:bg-brand-100",
  outline: "border-2 border-ink/15 bg-surface text-ink hover:border-ink/40",
  outlineDark: "border-2 border-white/30 bg-transparent text-white hover:border-white hover:bg-white/10",
  ghost: "text-ink hover:bg-sunk",
  danger: "bg-red-600 text-white hover:bg-red-700",
  dark: "bg-night text-white hover:bg-night-2",
};
const sizes: Record<Size, string> = {
  sm: "h-9 px-4 text-sm",
  md: "h-11 px-5 text-base",
  lg: "h-14 px-7 text-base",
};

export function buttonClass(variant: Variant = "primary", size: Size = "md", className?: string) {
  return cn(base, variants[variant], sizes[size], className);
}

export function Button({
  variant = "primary",
  size = "md",
  className,
  ...props
}: ComponentProps<"button"> & { variant?: Variant; size?: Size }) {
  return <button className={buttonClass(variant, size, className)} {...props} />;
}

export function ButtonLink({
  href,
  variant = "primary",
  size = "md",
  className,
  children,
  ...props
}: Omit<ComponentProps<typeof Link>, "className"> & { variant?: Variant; size?: Size; className?: string; children: ReactNode }) {
  return (
    <Link href={href} className={buttonClass(variant, size, className)} {...props}>
      {typeof children === "string" ? <Tx text={children} /> : children}
    </Link>
  );
}
