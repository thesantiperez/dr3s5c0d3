"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { useFormStatus } from "react-dom";

import type { ActionResult } from "@/lib/validation";
import { TONE_CLASSES, type Tone } from "@/lib/constants";

export function SubmitButton({
  children = "Save",
  className = "btn-primary",
  pendingLabel,
}: {
  children?: React.ReactNode;
  className?: string;
  pendingLabel?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className={className} disabled={pending}>
      {pending ? (pendingLabel ?? "Saving…") : children}
    </button>
  );
}

/** Renders the success/error banner returned by a server action. */
export function FormMessage({ result }: { result: ActionResult | null }) {
  if (!result) return null;

  if (result.ok) {
    return result.message ? (
      <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700 ring-1 ring-emerald-200 ring-inset">
        {result.message}
      </p>
    ) : null;
  }

  return (
    <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 ring-1 ring-red-200 ring-inset">
      {result.error}
    </p>
  );
}

/**
 * A <select> that calls a server action as soon as it changes — used for the
 * inline status pickers on milestones, documents, tasks, and the pipeline.
 */
export function ActionSelect<T extends string>({
  value,
  options,
  onSelect,
  tone,
  className = "",
  ariaLabel,
}: {
  value: T;
  options: { value: T; label: string }[];
  onSelect: (next: T) => Promise<void>;
  tone?: Tone;
  className?: string;
  ariaLabel?: string;
}) {
  const [pending, startTransition] = useTransition();
  const toneClass = tone ? TONE_CLASSES[tone] : "bg-base-850 text-base-200 ring-base-600";

  return (
    <select
      aria-label={ariaLabel}
      value={value}
      disabled={pending}
      onChange={(event) => {
        const next = event.target.value as T;
        startTransition(async () => {
          await onSelect(next);
        });
      }}
      className={`cursor-pointer rounded-full py-1 pr-7 pl-2.5 text-xs font-medium ring-1 ring-inset outline-none transition focus:ring-2 focus:ring-accent-500 disabled:opacity-60 ${toneClass} ${className}`}
    >
      {options.map((option) => (
        <option key={option.value} value={option.value} className="bg-base-850 text-base-50">
          {option.label}
        </option>
      ))}
    </select>
  );
}

/** Checkbox that toggles a milestone between complete and pending. */
export function ToggleCheckbox({
  checked,
  onToggle,
  ariaLabel,
}: {
  checked: boolean;
  onToggle: (next: boolean) => Promise<void>;
  ariaLabel: string;
}) {
  const [pending, startTransition] = useTransition();

  return (
    <input
      type="checkbox"
      aria-label={ariaLabel}
      checked={checked}
      disabled={pending}
      onChange={(event) => {
        const next = event.target.checked;
        startTransition(async () => {
          await onToggle(next);
        });
      }}
      className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer rounded border-base-700 text-accent-400 focus:ring-2 focus:ring-accent-500 disabled:opacity-50"
    />
  );
}

/** Button that runs a destructive server action behind a confirmation. */
export function ConfirmButton({
  onConfirm,
  message,
  children,
  className = "btn-danger",
}: {
  onConfirm: () => Promise<void>;
  message: string;
  children: React.ReactNode;
  className?: string;
}) {
  const [pending, startTransition] = useTransition();

  return (
    <button
      type="button"
      className={className}
      disabled={pending}
      onClick={() => {
        if (!window.confirm(message)) return;
        startTransition(async () => {
          await onConfirm();
        });
      }}
    >
      {pending ? "Working…" : children}
    </button>
  );
}

/** Button that runs a server action with no confirmation step. */
export function ActionButton({
  onAction,
  children,
  className = "btn-secondary",
  pendingLabel = "Working…",
}: {
  onAction: () => Promise<void>;
  children: React.ReactNode;
  className?: string;
  pendingLabel?: string;
}) {
  const [pending, startTransition] = useTransition();

  return (
    <button
      type="button"
      className={className}
      disabled={pending}
      onClick={() => startTransition(async () => void (await onAction()))}
    >
      {pending ? pendingLabel : children}
    </button>
  );
}

/** Collapsible panel used for the "add step" / "add document" forms. */
export function Disclosure({
  label,
  children,
  openLabel,
}: {
  label: string;
  children: React.ReactNode;
  openLabel?: string;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="btn-secondary"
      >
        {open ? (openLabel ?? "Cancel") : label}
      </button>
      {open ? <div className="mt-4">{children}</div> : null}
    </div>
  );
}

/** Resets a form after a successful submit so it is ready for the next entry. */
export function ResetOnSuccess({
  result,
  formRef,
}: {
  result: ActionResult | null;
  formRef: React.RefObject<HTMLFormElement | null>;
}) {
  const router = useRouter();
  const lastHandled = useRef<ActionResult | null>(null);

  useEffect(() => {
    if (!result?.ok || lastHandled.current === result) return;
    lastHandled.current = result;
    formRef.current?.reset();
    router.refresh();
  }, [result, formRef, router]);

  return null;
}

/** Filter bar input that pushes the query into the URL as the user types. */
export function SearchInput({
  defaultValue,
  placeholder = "Search…",
  paramName = "q",
}: {
  defaultValue?: string;
  placeholder?: string;
  paramName?: string;
}) {
  const router = useRouter();
  const [value, setValue] = useState(defaultValue ?? "");
  const timeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timeout.current) clearTimeout(timeout.current);
    };
  }, []);

  return (
    <input
      type="search"
      value={value}
      placeholder={placeholder}
      className="field sm:max-w-xs"
      onChange={(event) => {
        const next = event.target.value;
        setValue(next);
        if (timeout.current) clearTimeout(timeout.current);
        timeout.current = setTimeout(() => {
          const params = new URLSearchParams(window.location.search);
          if (next.trim()) {
            params.set(paramName, next.trim());
          } else {
            params.delete(paramName);
          }
          router.push(`${window.location.pathname}?${params.toString()}`);
        }, 300);
      }}
    />
  );
}
