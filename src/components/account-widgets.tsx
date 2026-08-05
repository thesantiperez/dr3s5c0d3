"use client";

import { useActionState, useRef } from "react";

import { changePassword, logout } from "@/lib/actions/auth";
import { ActionButton, FormMessage, ResetOnSuccess, SubmitButton } from "@/components/form";
import { Field } from "@/components/ui";
import type { ActionResult } from "@/lib/validation";

export function LogoutButton() {
  return (
    <ActionButton
      className="btn-secondary"
      pendingLabel="Signing out…"
      onAction={async () => {
        await logout();
      }}
    >
      Sign out
    </ActionButton>
  );
}

export function ChangePasswordForm() {
  const formRef = useRef<HTMLFormElement>(null);
  const [result, formAction] = useActionState<ActionResult | null, FormData>(
    changePassword,
    null,
  );

  return (
    <form ref={formRef} action={formAction} className="space-y-4">
      <ResetOnSuccess result={result} formRef={formRef} />
      <FormMessage result={result} />

      <Field label="Current password" name="currentPassword">
        <input
          id="currentPassword"
          name="currentPassword"
          type="password"
          autoComplete="current-password"
          required
          className="field"
        />
      </Field>
      <Field
        label="New password"
        name="newPassword"
        hint="At least 10 characters, with a letter and a number."
      >
        <input
          id="newPassword"
          name="newPassword"
          type="password"
          autoComplete="new-password"
          required
          className="field"
        />
      </Field>
      <Field label="Confirm new password" name="confirmPassword">
        <input
          id="confirmPassword"
          name="confirmPassword"
          type="password"
          autoComplete="new-password"
          required
          className="field"
        />
      </Field>

      <SubmitButton>Update password</SubmitButton>
    </form>
  );
}
