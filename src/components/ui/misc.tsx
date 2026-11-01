import type { ReactNode } from "react";
import { AlertTriangle, CheckCircle2, Info, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { getT } from "@/i18n/server";
import { formatNumber } from "@/lib/datetime";
import { LogoMark } from "@/components/layout/logo";

/*
 * Server-only building blocks. Plain-string titles, descriptions and messages are
 * English keys and are translated here, so pages can pass them as they are.
 * Client components should import Avatar from "./avatar" instead of this file.
 */
async function getTx() {
  const { t, lang } = await getT();
  return (node: ReactNode): ReactNode => (typeof node === "string" ? t(node) : typeof node === "number" ? formatNumber(node, lang) : node);
}

export { Container } from "./container";

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("rounded-card bg-surface", className)}>{children}</div>;
}

export async function CardHeader({ title, description, action }: { title: ReactNode; description?: ReactNode; action?: ReactNode }) {
  const tx = await getTx();
  return (
    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line px-5 py-4 sm:px-6">
      <div>
        <h2 className="text-lg font-bold text-ink">{tx(title)}</h2>
        {description && <p className="mt-0.5 text-sm text-muted">{tx(description)}</p>}
      </div>
      {action}
    </div>
  );
}

type Tone = "slate" | "brand" | "green" | "amber" | "red" | "blue" | "violet";
const tones: Record<Tone, string> = {
  slate: "bg-sunk text-ink",
  brand: "bg-brand-100 text-brand-800",
  green: "bg-emerald-100 text-emerald-800",
  amber: "bg-gold text-gold-ink",
  red: "bg-red-100 text-red-800",
  blue: "bg-sky-100 text-sky-800",
  /* Kept as a name for compatibility; rendered in pond green (no violet in this palette). */
  violet: "bg-night text-white",
};

export async function Badge({ children, tone = "slate", className }: { children: ReactNode; tone?: Tone; className?: string }) {
  const tx = await getTx();
  return <span className={cn("inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[0.8125rem] font-semibold", tones[tone], className)}>{tx(children)}</span>;
}

const alertStyles = {
  info: { box: "bg-sky-50 text-sky-900", Icon: Info },
  success: { box: "bg-emerald-50 text-emerald-900", Icon: CheckCircle2 },
  warning: { box: "bg-amber-50 text-amber-900", Icon: AlertTriangle },
  error: { box: "bg-red-50 text-red-900", Icon: XCircle },
};

export async function Alert({ kind = "info", title, children, className }: { kind?: keyof typeof alertStyles; title?: ReactNode; children?: ReactNode; className?: string }) {
  const { box, Icon } = alertStyles[kind];
  const tx = await getTx();
  return (
    <div role={kind === "error" ? "alert" : "status"} className={cn("flex gap-3 rounded-2xl px-4 py-3.5 text-base", box, className)}>
      <Icon className="mt-1 size-4 shrink-0" aria-hidden />
      <div className="min-w-0">
        {title && <p className="font-semibold">{tx(title)}</p>}
        {children && <div className={title ? "mt-0.5" : ""}>{tx(children)}</div>}
      </div>
    </div>
  );
}

export async function EmptyState({ icon, title, children, action }: { icon?: ReactNode; title: string; children?: ReactNode; action?: ReactNode }) {
  const tx = await getTx();
  return (
    <div className="flex flex-col items-center rounded-card bg-surface px-6 py-14 text-center">
      <div className="relative mb-4 flex items-center justify-center">
        <LogoMark variant="plain" className="swim size-16" />
        {icon && <span className="absolute -bottom-1 -right-3 flex size-8 items-center justify-center rounded-full bg-canvas text-muted [&>svg]:size-4">{icon}</span>}
      </div>
      <h3 className="text-xl font-bold text-ink">{tx(title)}</h3>
      {children && <div className="mt-1.5 max-w-md text-muted">{tx(children)}</div>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export { Avatar } from "./avatar";

export async function PageHeader({ title, description, actions, eyebrow }: { title: ReactNode; description?: ReactNode; actions?: ReactNode; eyebrow?: ReactNode }) {
  const tx = await getTx();
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        {eyebrow && <p className="mb-2 text-sm font-semibold text-muted">{tx(eyebrow)}</p>}
        <h1 className="font-display text-[2.5rem] text-ink sm:text-5xl">{tx(title)}</h1>
        {description && <p className="mt-3 max-w-2xl text-lg text-muted">{tx(description)}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export async function StatCard({ label, value, hint, icon }: { label: string; value: ReactNode; hint?: ReactNode; icon?: ReactNode }) {
  const tx = await getTx();
  return (
    <Card className="p-5">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-medium text-muted">{tx(label)}</p>
        {icon && <span className="text-slate-400 [&>svg]:size-4">{icon}</span>}
      </div>
      <p className="tabular mt-2 font-display text-[2.75rem] text-ink">{tx(value)}</p>
      {hint && <p className="mt-1 text-xs text-muted">{tx(hint)}</p>}
    </Card>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cn("animate-pulse rounded-xl bg-sunk", className)} />;
}

/** Plain text with paragraphs and line breaks preserved. Never renders HTML. */
export function RichText({ text, className }: { text: string; className?: string }) {
  const paras = text.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
  return (
    <div className={cn("space-y-3 leading-relaxed text-ink", className)}>
      {paras.map((p, i) => (
        <p key={i} className="whitespace-pre-line break-words">
          {p}
        </p>
      ))}
    </div>
  );
}
