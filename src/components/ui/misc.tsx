import type { ReactNode } from "react";
import { AlertTriangle, CheckCircle2, Info, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { getT } from "@/i18n/server";
import { formatNumber } from "@/lib/datetime";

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
  return <div className={cn("rounded-xl border border-line bg-surface shadow-xs", className)}>{children}</div>;
}

export async function CardHeader({ title, description, action }: { title: ReactNode; description?: ReactNode; action?: ReactNode }) {
  const tx = await getTx();
  return (
    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line px-5 py-4">
      <div>
        <h2 className="text-base font-semibold text-ink">{tx(title)}</h2>
        {description && <p className="mt-0.5 text-sm text-slate-600">{tx(description)}</p>}
      </div>
      {action}
    </div>
  );
}

type Tone = "slate" | "brand" | "green" | "amber" | "red" | "blue" | "violet";
const tones: Record<Tone, string> = {
  slate: "bg-slate-100 text-slate-700",
  brand: "bg-brand-100 text-brand-800",
  green: "bg-emerald-100 text-emerald-800",
  amber: "bg-amber-100 text-amber-800",
  red: "bg-red-100 text-red-800",
  blue: "bg-sky-100 text-sky-800",
  violet: "bg-violet-100 text-violet-800",
};

export async function Badge({ children, tone = "slate", className }: { children: ReactNode; tone?: Tone; className?: string }) {
  const tx = await getTx();
  return <span className={cn("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium", tones[tone], className)}>{tx(children)}</span>;
}

const alertStyles = {
  info: { box: "border-sky-200 bg-sky-50 text-sky-900", Icon: Info },
  success: { box: "border-emerald-200 bg-emerald-50 text-emerald-900", Icon: CheckCircle2 },
  warning: { box: "border-amber-200 bg-amber-50 text-amber-900", Icon: AlertTriangle },
  error: { box: "border-red-200 bg-red-50 text-red-900", Icon: XCircle },
};

export async function Alert({ kind = "info", title, children, className }: { kind?: keyof typeof alertStyles; title?: ReactNode; children?: ReactNode; className?: string }) {
  const { box, Icon } = alertStyles[kind];
  const tx = await getTx();
  return (
    <div role={kind === "error" ? "alert" : "status"} className={cn("flex gap-3 rounded-lg border px-4 py-3 text-sm", box, className)}>
      <Icon className="mt-0.5 size-4 shrink-0" aria-hidden />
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
    <div className="flex flex-col items-center rounded-xl border border-dashed border-slate-300 bg-surface px-6 py-12 text-center">
      {icon && <div className="mb-3 text-slate-400">{icon}</div>}
      <h3 className="text-base font-semibold text-ink">{tx(title)}</h3>
      {children && <div className="mt-1 max-w-md text-sm text-slate-600">{tx(children)}</div>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export { Avatar } from "./avatar";

export async function PageHeader({ title, description, actions, eyebrow }: { title: ReactNode; description?: ReactNode; actions?: ReactNode; eyebrow?: ReactNode }) {
  const tx = await getTx();
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        {eyebrow && <p className="mb-1 text-sm font-medium text-brand-700">{tx(eyebrow)}</p>}
        <h1 className="text-2xl font-bold text-ink sm:text-3xl">{tx(title)}</h1>
        {description && <p className="mt-1 max-w-2xl text-slate-600">{tx(description)}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export async function StatCard({ label, value, hint, icon }: { label: string; value: ReactNode; hint?: ReactNode; icon?: ReactNode }) {
  const tx = await getTx();
  return (
    <Card className="p-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-600">{tx(label)}</p>
        {icon && <span className="text-slate-400">{icon}</span>}
      </div>
      <p className="mt-1 text-2xl font-bold text-ink">{tx(value)}</p>
      {hint && <p className="mt-0.5 text-xs text-slate-500">{tx(hint)}</p>}
    </Card>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cn("animate-pulse rounded-md bg-slate-200/70", className)} />;
}

/** Plain text with paragraphs and line breaks preserved. Never renders HTML. */
export function RichText({ text, className }: { text: string; className?: string }) {
  const paras = text.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
  return (
    <div className={cn("space-y-3 leading-relaxed text-slate-700", className)}>
      {paras.map((p, i) => (
        <p key={i} className="whitespace-pre-line break-words">
          {p}
        </p>
      ))}
    </div>
  );
}
