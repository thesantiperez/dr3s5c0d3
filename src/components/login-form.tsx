"use client";

import { useActionState } from "react";

import { login } from "@/lib/actions/auth";
import { FormMessage, SubmitButton } from "@/components/form";
import { Field } from "@/components/ui";
import type { ActionResult } from "@/lib/validation";

export function LoginForm({ redirectTo }: { redirectTo?: string }) {
  const [result, formAction] = useActionState<ActionResult | null, FormData>(
    login,
    null,
  );

  return (
    <form action={formAction} className="space-y-4">
      <FormMessage result={result} />
      {redirectTo ? <input type="hidden" name="redirectTo" value={redirectTo} /> : null}

      <Field label="Email" name="email">
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="username"
          required
          autoFocus
          className="field"
          placeholder="you@yourbrokerage.com"
        />
      </Field>

      <Field label="Password" name="password">
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          className="field"
        />
      </Field>

      <SubmitButton className="btn-primary w-full" pendingLabel="Signing in…">
        Sign in
      </SubmitButton>
    </form>
  );
}
