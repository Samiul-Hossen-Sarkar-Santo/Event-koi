"use client";

import { createContext, startTransition, useActionState, useContext, useEffect, useRef, type ComponentProps, type FormEvent, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { CheckCircle2, AlertCircle, Loader2 } from "lucide-react";
import type { ActionResult } from "@/server/errors";
import { buttonClass } from "./button";
import { toast } from "./toaster";
import { useT } from "@/i18n/client";
import { cn } from "@/lib/utils";

type FormAction = (state: ActionResult, formData: FormData) => Promise<ActionResult>;

const FormStateContext = createContext<ActionResult>({ ok: true });
const FormPendingContext = createContext<boolean | null>(null);
const ToastModeContext = createContext<boolean>(false);
export const useFormState = () => useContext(FormStateContext);

/**
 * A form bound to a server action. Shows the success/error message and exposes
 * field errors to <Field> components through context. Success messages also appear as a toast.
 */
export function ActionForm({
  action,
  children,
  className,
  resetOnSuccess = false,
  showMessage = true,
  toastOnSuccess = true,
  keepInline = false,
  ...rest
}: {
  action: FormAction;
  children: ReactNode;
  className?: string;
  resetOnSuccess?: boolean;
  showMessage?: boolean;
  toastOnSuccess?: boolean;
  /** Also keep the success message inside the form (for longer messages people may want to reread). */
  keepInline?: boolean;
} & Omit<ComponentProps<"form">, "action" | "children">) {
  const [state, formAction, pending] = useActionState(async (prev: ActionResult, data: FormData) => {
    const result = await action(prev, data);
    if (result.ok && result.message && toastOnSuccess) toast(result.message);
    return result;
  }, { ok: true } as ActionResult);
  const ref = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (resetOnSuccess && state.ok && state.message) ref.current?.reset();
  }, [state, resetOnSuccess]);

  // Submit manually so React does not clear the user's input when validation fails.
  // The `action` attribute keeps the form working before JavaScript loads.
  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const submitter = (e.nativeEvent as SubmitEvent).submitter as HTMLElement | null;
    const data = new FormData(e.currentTarget, submitter);
    startTransition(() => formAction(data));
  }

  return (
    <FormStateContext.Provider value={state}>
      <FormPendingContext.Provider value={pending}>
        <ToastModeContext.Provider value={toastOnSuccess && !keepInline}>
        <form ref={ref} action={formAction} onSubmit={onSubmit} className={className} noValidate {...rest}>
          {showMessage && <FormMessage />}
          {children}
        </form>
        </ToastModeContext.Provider>
      </FormPendingContext.Provider>
    </FormStateContext.Provider>
  );
}

export function FormMessage({ className }: { className?: string }) {
  const state = useFormState();
  const toastMode = useContext(ToastModeContext);
  const { t } = useT();
  if (state.ok && !state.message) return null;
  if (state.ok) {
    if (toastMode) return null;
    return (
      <div role="status" className={cn("col-span-full mb-4 flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800", className)}>
        <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden />
        <span>{t(state.message ?? "")}</span>
      </div>
    );
  }
  return (
    <div role="alert" className={cn("col-span-full mb-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800", className)}>
      <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
      <span>{t(state.error)}</span>
    </div>
  );
}

export function SubmitButton({
  children,
  pendingText,
  variant = "primary",
  size = "md",
  className,
  ...props
}: ComponentProps<"button"> & { pendingText?: string; variant?: Parameters<typeof buttonClass>[0]; size?: Parameters<typeof buttonClass>[1] }) {
  const ctxPending = useContext(FormPendingContext);
  const { pending: statusPending } = useFormStatus();
  const pending = ctxPending ?? statusPending;
  const { t } = useT();
  const label = typeof children === "string" ? t(children) : children;
  return (
    <button type="submit" disabled={pending || props.disabled} aria-disabled={pending} className={buttonClass(variant, size, className)} {...props}>
      {pending && <Loader2 className="size-4 animate-spin" aria-hidden />}
      {pending ? (pendingText ? t(pendingText) : label) : label}
    </button>
  );
}

/** Field error text for a named input, read from the nearest ActionForm. */
export function FieldError({ name, id }: { name: string; id?: string }) {
  const state = useFormState();
  const { t } = useT();
  const msg = !state.ok ? state.fieldErrors?.[name] : undefined;
  if (!msg) return null;
  return (
    <p id={id} className="mt-1 text-sm text-red-700">
      {t(msg)}
    </p>
  );
}

export function useFieldError(name: string): string | undefined {
  const state = useFormState();
  return !state.ok ? state.fieldErrors?.[name] : undefined;
}
