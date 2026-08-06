"use client";

import Link from "next/link";
import { useActionState } from "react";

import { createClient, updateClient } from "@/lib/actions/clients";
import { FormMessage, SubmitButton } from "@/components/form";
import { Card, Field, Select } from "@/components/ui";
import { CLIENT_STATUS_META, optionsFrom } from "@/lib/constants";
import { toDateInputValue, toNumber } from "@/lib/format";
import type { ActionResult } from "@/lib/validation";

type ClientFormValues = {
  id?: string;
  firstName?: string;
  lastName?: string;
  email?: string | null;
  phone?: string | null;
  altPhone?: string | null;
  status?: string;
  dateOfBirth?: Date | string | null;
  ssnLast4?: string | null;
  maritalStatus?: string | null;
  street?: string | null;
  city?: string | null;
  state?: string | null;
  zip?: string | null;
  employer?: string | null;
  jobTitle?: string | null;
  yearsEmployed?: unknown;
  annualIncome?: unknown;
  monthlyDebts?: unknown;
  creditScore?: number | null;
  firstTimeBuyer?: boolean;
  preferredContact?: string | null;
  background?: string | null;
  referralPartnerId?: string | null;
};

const STATUS_OPTIONS = optionsFrom(CLIENT_STATUS_META);

const CONTACT_OPTIONS = [
  { value: "Phone", label: "Phone" },
  { value: "Email", label: "Email" },
  { value: "Text", label: "Text" },
];

function numericValue(value: unknown): string {
  const n = toNumber(value as never);
  return n === null ? "" : String(n);
}

export function ClientForm({
  client,
  partners,
  mode,
}: {
  client?: ClientFormValues;
  partners: { value: string; label: string }[];
  mode: "create" | "edit";
}) {
  const action =
    mode === "create" ? createClient : updateClient.bind(null, client?.id ?? "");
  const [result, formAction] = useActionState<ActionResult | null, FormData>(
    action,
    null,
  );

  return (
    <form action={formAction} className="space-y-6">
      <FormMessage result={result} />

      <Card title="Contact">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Field label="First name *" name="firstName">
            <input
              id="firstName"
              name="firstName"
              defaultValue={client?.firstName ?? ""}
              className="field"
              required
            />
          </Field>
          <Field label="Last name *" name="lastName">
            <input
              id="lastName"
              name="lastName"
              defaultValue={client?.lastName ?? ""}
              className="field"
              required
            />
          </Field>
          <Field label="Status" name="status">
            <Select
              name="status"
              defaultValue={client?.status ?? "LEAD"}
              options={STATUS_OPTIONS}
            />
          </Field>
          <Field label="Email" name="email">
            <input
              id="email"
              name="email"
              type="email"
              defaultValue={client?.email ?? ""}
              className="field"
            />
          </Field>
          <Field label="Phone" name="phone">
            <input
              id="phone"
              name="phone"
              defaultValue={client?.phone ?? ""}
              className="field"
            />
          </Field>
          <Field label="Alternate phone" name="altPhone">
            <input
              id="altPhone"
              name="altPhone"
              defaultValue={client?.altPhone ?? ""}
              className="field"
            />
          </Field>
          <Field label="Preferred contact" name="preferredContact">
            <Select
              name="preferredContact"
              defaultValue={client?.preferredContact}
              options={CONTACT_OPTIONS}
              placeholder="No preference"
            />
          </Field>
          <Field label="Referral source" name="referralPartnerId">
            <Select
              name="referralPartnerId"
              defaultValue={client?.referralPartnerId}
              options={partners}
              placeholder="None"
            />
          </Field>
        </div>
      </Card>

      <Card title="Personal">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="Date of birth" name="dateOfBirth">
            <input
              id="dateOfBirth"
              name="dateOfBirth"
              type="date"
              defaultValue={toDateInputValue(client?.dateOfBirth)}
              className="field"
            />
          </Field>
          <Field label="SSN (last 4)" name="ssnLast4" hint="Last four digits only">
            <input
              id="ssnLast4"
              name="ssnLast4"
              defaultValue={client?.ssnLast4 ?? ""}
              className="field"
              maxLength={4}
              inputMode="numeric"
              placeholder="1234"
            />
          </Field>
          <Field label="Marital status" name="maritalStatus">
            <input
              id="maritalStatus"
              name="maritalStatus"
              defaultValue={client?.maritalStatus ?? ""}
              className="field"
            />
          </Field>
          <div className="flex items-end pb-2">
            <label className="flex items-center gap-2 text-sm text-base-200">
              <input
                type="checkbox"
                name="firstTimeBuyer"
                defaultChecked={client?.firstTimeBuyer ?? false}
                className="h-4 w-4 rounded border-base-700 text-accent-400 focus:ring-accent-500"
              />
              First-time buyer
            </label>
          </div>

          <Field label="Street" name="street" className="lg:col-span-2">
            <input
              id="street"
              name="street"
              defaultValue={client?.street ?? ""}
              className="field"
            />
          </Field>
          <Field label="City" name="city">
            <input id="city" name="city" defaultValue={client?.city ?? ""} className="field" />
          </Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label="State" name="state">
              <input
                id="state"
                name="state"
                defaultValue={client?.state ?? ""}
                className="field"
                maxLength={2}
              />
            </Field>
            <Field label="ZIP" name="zip">
              <input id="zip" name="zip" defaultValue={client?.zip ?? ""} className="field" />
            </Field>
          </div>
        </div>
      </Card>

      <Card title="Qualification">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Field label="Employer" name="employer">
            <input
              id="employer"
              name="employer"
              defaultValue={client?.employer ?? ""}
              className="field"
            />
          </Field>
          <Field label="Job title" name="jobTitle">
            <input
              id="jobTitle"
              name="jobTitle"
              defaultValue={client?.jobTitle ?? ""}
              className="field"
            />
          </Field>
          <Field label="Years employed" name="yearsEmployed">
            <input
              id="yearsEmployed"
              name="yearsEmployed"
              defaultValue={numericValue(client?.yearsEmployed)}
              className="field"
              inputMode="decimal"
            />
          </Field>
          <Field label="Annual income" name="annualIncome">
            <input
              id="annualIncome"
              name="annualIncome"
              defaultValue={numericValue(client?.annualIncome)}
              className="field"
              inputMode="decimal"
              placeholder="$"
            />
          </Field>
          <Field label="Monthly debts" name="monthlyDebts">
            <input
              id="monthlyDebts"
              name="monthlyDebts"
              defaultValue={numericValue(client?.monthlyDebts)}
              className="field"
              inputMode="decimal"
            />
          </Field>
          <Field label="Credit score" name="creditScore" hint="300–850">
            <input
              id="creditScore"
              name="creditScore"
              defaultValue={client?.creditScore ?? ""}
              className="field"
              inputMode="numeric"
            />
          </Field>
        </div>
      </Card>

      <Card title="Background">
        <textarea
          name="background"
          rows={4}
          defaultValue={client?.background ?? ""}
          className="field"
          placeholder="Background, goals, preferences…"
        />
      </Card>

      <div className="flex items-center gap-3">
        <SubmitButton>
          {mode === "create" ? "Create client" : "Save changes"}
        </SubmitButton>
        <Link
          href={mode === "edit" && client?.id ? `/clients/${client.id}` : "/clients"}
          className="btn-secondary"
        >
          Cancel
        </Link>
      </div>
    </form>
  );
}
