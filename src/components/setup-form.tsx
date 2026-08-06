"use client";

import { useActionState } from "react";

import { createFirstUser } from "@/lib/actions/auth";
import { FormMessage, SubmitButton } from "@/components/form";
import { Field } from "@/components/ui";
import type { ActionResult } from "@/lib/validation";

export function SetupForm() {
  const [result, formAction] = useActionState<ActionResult | null, FormData>(
    createFirstUser,
    null,
  );

  // React resets uncontrolled inputs after a server action, so a rejected
  // submit would otherwise clear the whole form.
  const kept = result && !result.ok ? result.values : undefined;

  return (
    <form action={formAction} className="space-y-4">
      <FormMessage result={result} />

      <Field label="Your name" name="name">
        <input
          id="name"
          name="name"
          defaultValue={kept?.name ?? ""}
          required
          autoFocus
          autoComplete="name"
          className="field"
          placeholder="Jordan Reyes"
        />
      </Field>

      <Field label="Email" name="email">
        <input
          id="email"
          name="email"
          type="email"
          defaultValue={kept?.email ?? ""}
          required
          autoComplete="username"
          className="field"
          placeholder="you@yourbrokerage.com"
        />
      </Field>

      <Field
        label="Password"
        name="password"
        hint="At least 10 characters, with a letter and a number."
      >
        <input
          id="password"
          name="password"
          type="password"
          required
          autoComplete="new-password"
          className="field"
        />
      </Field>

      <Field label="Confirm password" name="confirmPassword">
        <input
          id="confirmPassword"
          name="confirmPassword"
          type="password"
          required
          autoComplete="new-password"
          className="field"
        />
      </Field>

      <SubmitButton className="btn-primary w-full" pendingLabel="Creating account…">
        Create account and finish setup
      </SubmitButton>
    </form>
  );
}
