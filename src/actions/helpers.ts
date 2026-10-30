import "server-only";
import type { z } from "zod";
import { AppError, fieldErrorsFromZod } from "@/server/errors";

/** Plain string fields from a FormData (files are ignored). */
export function formFields(formData: FormData): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [key, value] of formData.entries()) {
    if (typeof value === "string" && !key.startsWith("$ACTION")) out[key] = value;
  }
  return out;
}

/** Parse form fields with a zod schema or throw an AppError with field messages. */
export function parseForm<S extends z.ZodTypeAny>(schema: S, formData: FormData | Record<string, unknown>): z.output<S> {
  const input = formData instanceof FormData ? formFields(formData) : formData;
  const result = schema.safeParse(input);
  if (!result.success) {
    throw new AppError("Please fix the highlighted fields.", "BAD_REQUEST", fieldErrorsFromZod(result.error));
  }
  return result.data;
}

/** A non-empty uploaded file from the form, or null. */
export function formFile(formData: FormData, key: string): File | null {
  const v = formData.get(key);
  if (v && typeof v === "object" && "size" in v && (v as File).size > 0) return v as File;
  return null;
}

/** Only allow same-site relative redirects (prevents open redirects). */
export function safeNext(value: unknown, fallback = "/dashboard"): string {
  if (typeof value !== "string") return fallback;
  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return fallback;
  return value.slice(0, 300);
}

export function isObjectId(value: unknown): value is string {
  return typeof value === "string" && /^[a-f0-9]{24}$/i.test(value);
}
