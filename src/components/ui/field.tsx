"use client";

import { useId, type ComponentProps, type ReactNode } from "react";
import { useFieldError } from "./action-form";
import { cn } from "@/lib/utils";

import { controlClass as control } from "./styles";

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
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-slate-800">
        {label}
        {optional && <span className="font-normal text-slate-500">{" "}(optional)</span>}
      </label>
      {children}
      {hint && !error && (
        <p id={`${id}-hint`} className="mt-1 text-xs text-slate-500">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="mt-1 text-sm text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}

export function TextField({ label, name, hint, optional, className, ...input }: FieldProps & Omit<ComponentProps<"input">, "name">) {
  const id = useId();
  const error = useFieldError(name);
  return (
    <Wrapper label={label} hint={hint} optional={optional} className={className} id={id} error={error}>
      <input
        id={id}
        name={name}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
        className={cn(control, error ? "border-red-400" : "border-line")}
        {...input}
      />
    </Wrapper>
  );
}

export function TextAreaField({ label, name, hint, optional, className, rows = 4, ...input }: FieldProps & Omit<ComponentProps<"textarea">, "name">) {
  const id = useId();
  const error = useFieldError(name);
  return (
    <Wrapper label={label} hint={hint} optional={optional} className={className} id={id} error={error}>
      <textarea
        id={id}
        name={name}
        rows={rows}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
        className={cn(control, "leading-relaxed", error ? "border-red-400" : "border-line")}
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
  return (
    <Wrapper label={label} hint={hint} optional={optional} className={className} id={id} error={error}>
      <select
        id={id}
        name={name}
        aria-invalid={Boolean(error)}
        className={cn(control, "pr-8", error ? "border-red-400" : "border-line")}
        {...select}
      >
        {placeholder && <option value="">{placeholder}</option>}
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </Wrapper>
  );
}

export function CheckboxField({ label, name, hint, className, ...input }: Omit<FieldProps, "optional"> & Omit<ComponentProps<"input">, "name" | "type">) {
  const id = useId();
  const error = useFieldError(name);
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
          {label}
          {hint && <span className="mt-0.5 block text-xs text-slate-500">{hint}</span>}
        </label>
      </div>
      {error && <p className="mt-1 text-sm text-red-700">{error}</p>}
    </div>
  );
}

