import Link from "next/link";
import type { ReactNode } from "react";

import { TONE_CLASSES, type Tone } from "@/lib/constants";

export function Badge({
  children,
  tone = "slate",
  className = "",
}: {
  children: ReactNode;
  tone?: Tone;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${TONE_CLASSES[tone]} ${className}`}
    >
      {children}
    </span>
  );
}

export function PageHeader({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-base-50">{title}</h1>
        {subtitle ? <div className="mt-1 text-sm text-base-300">{subtitle}</div> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}

export function Card({
  title,
  actions,
  children,
  className = "",
  bodyClassName = "p-5",
}: {
  title?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <section className={`card ${className}`}>
      {title ? (
        <header className="card-header">
          <h2 className="card-title">{title}</h2>
          {actions}
        </header>
      ) : null}
      <div className={bodyClassName}>{children}</div>
    </section>
  );
}

const ACCENT_BORDER: Record<Tone, string> = {
  slate: "border-l-base-600",
  blue: "border-l-info-500",
  indigo: "border-l-indigo-500",
  violet: "border-l-violet-500",
  amber: "border-l-wait-500",
  orange: "border-l-orange-500",
  emerald: "border-l-go-500",
  red: "border-l-stop-500",
  cyan: "border-l-cyan-500",
  pink: "border-l-accent-500",
};

export function StatCard({
  label,
  value,
  hint,
  tone = "slate",
  href,
  icon,
  urgent = false,
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  tone?: Tone;
  href?: string;
  icon?: ReactNode;
  /** Draws attention with a pulsing ring — reserve for genuinely urgent counts. */
  urgent?: boolean;
}) {
  const body = (
    <>
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium tracking-wide text-base-400 uppercase">
          {label}
        </span>
        {icon}
      </div>
      <div className="mt-2 text-3xl font-semibold text-base-50">{value}</div>
      {hint ? <div className="mt-1 text-xs text-base-400">{hint}</div> : null}
    </>
  );

  const className = `card p-4 border-l-4 ${ACCENT_BORDER[tone]} ${
    urgent ? "pulse-urgent" : ""
  }`;

  if (href) {
    return (
      <Link
        href={href}
        className={`${className} transition hover:border-base-600 hover:bg-base-800/60`}
      >
        {body}
      </Link>
    );
  }
  return <div className={className}>{body}</div>;
}

export function DetailRow({
  label,
  value,
  className = "",
}: {
  label: string;
  value: ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <dt className="text-xs font-medium text-base-400">{label}</dt>
      <dd className="mt-0.5 text-sm text-base-50">{value ?? "—"}</dd>
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-base-700 px-6 py-10 text-center">
      <p className="text-sm font-medium text-base-200">{title}</p>
      {description ? (
        <p className="mt-1 max-w-sm text-sm text-base-400">{description}</p>
      ) : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}

export function ProgressBar({
  value,
  total,
  tone = "blue",
}: {
  value: number;
  total: number;
  tone?: "blue" | "emerald" | "amber" | "pink";
}) {
  const pct = total > 0 ? Math.round((value / total) * 100) : 0;
  const barColor = {
    blue: "bg-info-500",
    emerald: "bg-go-500",
    amber: "bg-wait-500",
    pink: "bg-accent-500",
  }[tone];

  return (
    <div className="flex items-center gap-2">
      <div className="h-2 flex-1 overflow-hidden rounded-full bg-base-800">
        <div
          className={`h-full rounded-full transition-all ${barColor}`}
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className="w-14 shrink-0 text-right text-xs tabular-nums text-base-400">
        {value}/{total}
      </span>
    </div>
  );
}

export function Field({
  label,
  name,
  children,
  hint,
  className = "",
}: {
  label: string;
  name?: string;
  children: ReactNode;
  hint?: string;
  className?: string;
}) {
  return (
    <div className={className}>
      <label className="field-label" htmlFor={name}>
        {label}
      </label>
      {children}
      {hint ? <p className="mt-1 text-xs text-base-500">{hint}</p> : null}
    </div>
  );
}

export function Select({
  name,
  defaultValue,
  options,
  placeholder,
  className = "",
  id,
}: {
  name: string;
  defaultValue?: string | null;
  options: { value: string; label: string }[];
  placeholder?: string;
  className?: string;
  id?: string;
}) {
  return (
    <select
      id={id ?? name}
      name={name}
      defaultValue={defaultValue ?? ""}
      className={`field ${className}`}
    >
      {placeholder ? <option value="">{placeholder}</option> : null}
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  );
}
