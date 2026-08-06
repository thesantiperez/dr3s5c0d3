import { z } from "zod";

/**
 * Helpers for reading HTML form data. Empty strings mean "not provided" in a
 * form post, so they normalise to undefined/null rather than 0 or "".
 */

const emptyToUndefined = (value: unknown) =>
  typeof value === "string" && value.trim() === "" ? undefined : value;

/** Optional free text — trimmed, empty becomes null. */
export const optionalText = z.preprocess(
  emptyToUndefined,
  z.string().trim().min(1).max(2000).optional(),
);

export const requiredText = z.string().trim().min(1, "Required").max(200);

/** Money / numeric input; strips $ and thousands separators. */
export const optionalNumber = z.preprocess((value) => {
  if (typeof value !== "string") return emptyToUndefined(value);
  const cleaned = value.replace(/[$,\s%]/g, "").trim();
  if (cleaned === "") return undefined;
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? parsed : NaN;
}, z.number().nonnegative("Must be zero or greater").optional());

export const optionalInt = z.preprocess((value) => {
  if (typeof value !== "string") return emptyToUndefined(value);
  const cleaned = value.replace(/[,\s]/g, "").trim();
  if (cleaned === "") return undefined;
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? Math.trunc(parsed) : NaN;
}, z.number().int().optional());

export const optionalDate = z.preprocess((value) => {
  if (typeof value !== "string" || value.trim() === "") return undefined;
  // <input type="date"> gives YYYY-MM-DD; anchor to midday UTC so the stored
  // instant does not slip to the previous day in western timezones.
  const parsed = /^\d{4}-\d{2}-\d{2}$/.test(value)
    ? new Date(`${value}T12:00:00.000Z`)
    : new Date(value);
  return Number.isNaN(parsed.getTime()) ? undefined : parsed;
}, z.date().optional());

export const optionalEmail = z.preprocess(
  emptyToUndefined,
  z.email("Enter a valid email address").optional(),
);

export const checkbox = z.preprocess(
  (value) => value === "on" || value === "true" || value === true,
  z.boolean(),
);

/** Optional relation id — "" from an unselected <select> becomes undefined. */
export const optionalId = z.preprocess(emptyToUndefined, z.string().optional());

export type ActionResult =
  | { ok: true; message?: string }
  | {
      ok: false;
      error: string;
      fieldErrors?: Record<string, string[]>;
      /**
       * Non-secret values echoed back so a rejected form can be re-rendered
       * with what the user typed. React resets uncontrolled inputs after a
       * server action, so without this a failed submit loses everything.
       */
      values?: Record<string, string>;
    };

/** Turn a ZodError into something a form can render. */
export function toFieldErrors(error: z.ZodError): Record<string, string[]> {
  const fieldErrors: Record<string, string[]> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "form";
    (fieldErrors[key] ??= []).push(issue.message);
  }
  return fieldErrors;
}

export function failure(error: z.ZodError | string): ActionResult {
  if (typeof error === "string") return { ok: false, error };
  const fieldErrors = toFieldErrors(error);
  const first = Object.values(fieldErrors)[0]?.[0];
  return {
    ok: false,
    error: first ?? "Please check the form and try again.",
    fieldErrors,
  };
}

/**
 * Convert `undefined` to `null` so an update clears a column instead of
 * skipping it — a field the user emptied should be emptied in the database.
 *
 * Only keys whose type actually admits `undefined` become nullable; required
 * fields keep their original type so Prisma's update inputs still accept them.
 */
export type Nullified<T> = {
  [K in keyof T]: undefined extends T[K] ? Exclude<T[K], undefined> | null : T[K];
};

export function nullify<T extends Record<string, unknown>>(input: T): Nullified<T> {
  return Object.fromEntries(
    Object.entries(input).map(([key, value]) => [key, value === undefined ? null : value]),
  ) as Nullified<T>;
}
