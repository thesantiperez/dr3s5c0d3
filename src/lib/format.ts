import { differenceInCalendarDays, format, isValid, parseISO } from "date-fns";

/**
 * Prisma Decimal columns arrive as Decimal instances rather than numbers.
 * Matched structurally so this module does not depend on generated internals.
 */
type DecimalLike = { toString(): string };
export type Numeric = DecimalLike | number | string | null | undefined;

export function toNumber(value: Numeric): number | null {
  if (value === null || value === undefined) return null;
  const n = typeof value === "number" ? value : Number(value.toString());
  return Number.isFinite(n) ? n : null;
}

export function formatCurrency(value: Numeric, options: { compact?: boolean } = {}) {
  const n = toNumber(value);
  if (n === null) return "—";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    notation: options.compact ? "compact" : "standard",
    maximumFractionDigits: options.compact ? 1 : 0,
    // Without this, compact renders whole values as "$285.0K" and "$0.0".
    minimumFractionDigits: 0,
  }).format(n);
}

export function formatPercent(value: Numeric, digits = 3) {
  const n = toNumber(value);
  if (n === null) return "—";
  return `${n.toFixed(digits).replace(/\.?0+$/, "")}%`;
}

export function formatNumber(value: Numeric) {
  const n = toNumber(value);
  if (n === null) return "—";
  return new Intl.NumberFormat("en-US").format(n);
}

export function formatDate(value: Date | string | null | undefined) {
  if (!value) return "—";
  const date = typeof value === "string" ? parseISO(value) : value;
  return isValid(date) ? format(date, "MMM d, yyyy") : "—";
}

export function formatDateTime(value: Date | string | null | undefined) {
  if (!value) return "—";
  const date = typeof value === "string" ? parseISO(value) : value;
  return isValid(date) ? format(date, "MMM d, yyyy 'at' h:mm a") : "—";
}

/** Value for an <input type="date">. */
export function toDateInputValue(value: Date | string | null | undefined) {
  if (!value) return "";
  const date = typeof value === "string" ? parseISO(value) : value;
  return isValid(date) ? format(date, "yyyy-MM-dd") : "";
}

/** "in 5 days" / "3 days ago" / "today", relative to now. */
export function relativeDays(value: Date | string | null | undefined) {
  if (!value) return null;
  const date = typeof value === "string" ? parseISO(value) : value;
  if (!isValid(date)) return null;

  const days = differenceInCalendarDays(date, new Date());
  if (days === 0) return "today";
  if (days === 1) return "tomorrow";
  if (days === -1) return "yesterday";
  return days > 0 ? `in ${days} days` : `${Math.abs(days)} days ago`;
}

export function daysUntil(value: Date | string | null | undefined) {
  if (!value) return null;
  const date = typeof value === "string" ? parseISO(value) : value;
  if (!isValid(date)) return null;
  return differenceInCalendarDays(date, new Date());
}

export function fullName(person: { firstName: string; lastName: string }) {
  return `${person.firstName} ${person.lastName}`.trim();
}

export function initials(person: { firstName: string; lastName: string }) {
  return `${person.firstName.charAt(0)}${person.lastName.charAt(0)}`.toUpperCase();
}

export function formatAddress(parts: {
  street?: string | null;
  city?: string | null;
  state?: string | null;
  zip?: string | null;
}) {
  const line1 = parts.street?.trim();
  const line2 = [parts.city?.trim(), parts.state?.trim()].filter(Boolean).join(", ");
  const line = [line1, line2, parts.zip?.trim()].filter(Boolean).join(" · ");
  return line || "—";
}

export function formatPhone(value: string | null | undefined) {
  if (!value) return "—";
  const digits = value.replace(/\D/g, "");
  if (digits.length === 10) {
    return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`;
  }
  return value;
}

/** Loan-to-value, derived from loan amount against appraised value or price. */
export function calculateLtv(loan: {
  loanAmount: Numeric;
  appraisedValue: Numeric;
  purchasePrice: Numeric;
}): number | null {
  const amount = toNumber(loan.loanAmount);
  // Lenders use the lesser of appraised value and purchase price.
  const appraised = toNumber(loan.appraisedValue);
  const price = toNumber(loan.purchasePrice);
  const basis =
    appraised !== null && price !== null
      ? Math.min(appraised, price)
      : (appraised ?? price);

  if (amount === null || basis === null || basis <= 0) return null;
  return (amount / basis) * 100;
}

/** Standard amortised monthly principal + interest payment. */
export function calculateMonthlyPayment(
  principal: Numeric,
  annualRatePercent: Numeric,
  termMonths: number | null | undefined,
): number | null {
  const p = toNumber(principal);
  const rate = toNumber(annualRatePercent);
  const n = termMonths ?? 360;

  if (p === null || p <= 0 || rate === null || n <= 0) return null;

  const monthlyRate = rate / 100 / 12;
  if (monthlyRate === 0) return p / n;

  const factor = Math.pow(1 + monthlyRate, n);
  return (p * monthlyRate * factor) / (factor - 1);
}

export function pluralize(count: number, singular: string, plural?: string) {
  return count === 1 ? singular : (plural ?? `${singular}s`);
}
