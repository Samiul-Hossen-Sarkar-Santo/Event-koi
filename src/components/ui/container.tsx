import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Page-width wrapper. Safe for client and server. */
export function Container({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("mx-auto w-full max-w-[1320px] px-4 sm:px-8", className)}>{children}</div>;
}
