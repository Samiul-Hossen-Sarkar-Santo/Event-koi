"use client";

import { useId, useState, type ComponentProps, type ReactNode } from "react";
import { Eye, EyeOff } from "lucide-react";
import { useT } from "@/i18n/client";
import { useFieldError } from "./action-form";
import { cn } from "@/lib/utils";

import { controlClass as control } from "./styles";

/**
 * Field labels, hints, placeholders and option labels are English keys and are
 * translated here, so forms can pass plain strings.
 */
function useTx() {
  const { t } = useT();
  return {
    t,
    tx: (node: ReactNode): ReactNode => (typeof node === "string" ? t(node) : node),
    ts: (text: string | undefined): string | undefined => (text ? t(text) : text),
  };
}

type FieldProps = {
  label: ReactNode;
  name: string;
  hint?: ReactNode;
  optional?: boolean;
  className?: string;
};

function Wrapper({
  label,
  hint,
  optional,
  className,
  id,
  error,
  children,
}: Omit<FieldProps, "name"> & { id: string; error?: string; children: ReactNode }) {
  const { t, tx } = useTx();
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-slate-800">
        {tx(label)}
        {optional && <span className="font-normal text-slate-500">{" "}({t("optional")})</span>}
      </label>
      {children}
      {hint && !error && (
        <p id={`${id}-hint`} className="mt-1 text-xs text-slate-500">
          {tx(hint)}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="mt-1 text-sm text-red-700">
          {t(error)}
        </p>
      )}
    </div>
  );
}

export function TextField({ label, name, hint, optional, className, placeholder, ...input }: FieldProps & Omit<ComponentProps<"input">, "name">) {
  const id = useId();
  const error = useFieldError(name);
  const { ts } = useTx();
  return (
    <Wrapper label={label} hint={hint} optional={optional} className={className} id={id} error={error}>
      <input
        id={id}
        name={name}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
        className={cn(control, error ? "border-red-400" : "border-line")}
        placeholder={ts(placeholder)}
        {...input}
      />
    </Wrapper>
  );
}

/** Password input with a show/hide toggle. */
export function PasswordField({ label, name, hint, optional, className, placeholder, ...input }: FieldProps & Omit<ComponentProps<"input">, "name" | "type">) {
  const id = useId();
  const error = useFieldError(name);
  const [visible, setVisible] = useState(false);
  const { t, ts } = useTx();
  return (
    <Wrapper label={label} hint={hint} optional={optional} className={className} id={id} error={error}>
      <div className="relative">
        <input
          id={id}
          name={name}
          type={visible ? "text" : "password"}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
          className={cn(control, "pr-11", error ? "border-red-400" : "border-line")}
          placeholder={ts(placeholder)}
          {...input}
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          className="absolute inset-y-0 right-0 flex w-10 items-center justify-center rounded-r-lg text-slate-500 hover:text-ink"
          aria-label={visible ? t("Hide password") : t("Show password")}
          aria-pressed={visible}
          aria-controls={id}
        >
          {visible ? <EyeOff className="size-4" aria-hidden /> : <Eye className="size-4" aria-hidden />}
        </button>
      </div>
    </Wrapper>
  );
}

export function TextAreaField({ label, name, hint, optional, className, rows = 4, placeholder, ...input }: FieldProps & Omit<ComponentProps<"textarea">, "name">) {
  const id = useId();
  const error = useFieldError(name);
  const { ts } = useTx();
  return (
    <Wrapper label={label} hint={hint} optional={optional} className={className} id={id} error={error}>
      <textarea
        id={id}
        name={name}
        rows={rows}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
        className={cn(control, "leading-relaxed", error ? "border-red-400" : "border-line")}
        placeholder={ts(placeholder)}
        {...input}
      />
    </Wrapper>
  );
}

export function SelectField({
  label,
  name,
  hint,
  optional,
  className,
  options,
  placeholder,
  ...select
}: FieldProps & Omit<ComponentProps<"select">, "name"> & { options: { value: string; label: string }[]; placeholder?: string }) {
  const id = useId();
  const error = useFieldError(name);
  const { t } = useTx();
  return (
    <Wrapper label={label} hint={hint} optional={optional} className={className} id={id} error={error}>
      <select
        id={id}
        name={name}
        aria-invalid={Boolean(error)}
        className={cn(control, "pr-8", error ? "border-red-400" : "border-line")}
        {...select}
      >
        {placeholder && <option value="">{t(placeholder)}</option>}
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {t(o.label)}
          </option>
        ))}
      </select>
    </Wrapper>
  );
}

export function CheckboxField({ label, name, hint, className, ...input }: Omit<FieldProps, "optional"> & Omit<ComponentProps<"input">, "name" | "type">) {
  const id = useId();
  const error = useFieldError(name);
  const { t, tx } = useTx();
  return (
    <div className={className}>
      <div className="flex items-start gap-2.5">
        <input
          id={id}
          name={name}
          type="checkbox"
          aria-invalid={Boolean(error)}
          className="mt-0.5 size-4 shrink-0 rounded border-slate-300 accent-brand-700"
          {...input}
        />
        <label htmlFor={id} className="text-sm text-slate-700">
          {tx(label)}
          {hint && <span className="mt-0.5 block text-xs text-slate-500">{tx(hint)}</span>}
        </label>
      </div>
      {error && <p className="mt-1 text-sm text-red-700">{t(error)}</p>}
    </div>
  );
}

