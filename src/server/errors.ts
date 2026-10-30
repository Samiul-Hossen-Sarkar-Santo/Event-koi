/**
 * Error and result types shared by services and server actions.
 * Services throw AppError for expected failures; actions convert them into
 * a uniform ActionResult that forms can render.
 */
import type { ZodError } from "zod";

export class AppError extends Error {
  constructor(
    message: string,
    public readonly code:
      | "BAD_REQUEST"
      | "UNAUTHORIZED"
      | "FORBIDDEN"
      | "NOT_FOUND"
      | "CONFLICT"
      | "RATE_LIMITED"
      | "INTERNAL" = "BAD_REQUEST",
    public readonly fieldErrors?: Record<string, string>,
  ) {
    super(message);
    this.name = "AppError";
  }
}

export type ActionResult<T = undefined> =
  | { ok: true; message?: string; data?: T }
  | { ok: false; error: string; fieldErrors?: Record<string, string> };

export const initialActionState: ActionResult = { ok: true };

export function fieldErrorsFromZod(error: ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "_";
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}

/** Convert anything thrown inside an action into an ActionResult, logging unexpected errors. */
export function toActionError(err: unknown): ActionResult<never> {
  if (err instanceof AppError) {
    return { ok: false, error: err.message, fieldErrors: err.fieldErrors };
  }
  // Re-throw Next.js control-flow errors (redirect, notFound) so they still work.
  if (err && typeof err === "object" && "digest" in err && typeof (err as { digest: unknown }).digest === "string") {
    const digest = (err as { digest: string }).digest;
    if (digest.startsWith("NEXT_REDIRECT") || digest.startsWith("NEXT_HTTP_ERROR_FALLBACK") || digest === "NEXT_NOT_FOUND") {
      throw err;
    }
  }
  console.error("[action] unexpected error", err);
  return { ok: false, error: "Something went wrong. Please try again." };
}
