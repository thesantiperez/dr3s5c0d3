"use client";

import { useActionState, useRef } from "react";

import { createPartner, deletePartner, updatePartner } from "@/lib/actions/workspace";
import {
  ConfirmButton,
  Disclosure,
  FormMessage,
  ResetOnSuccess,
  SubmitButton,
} from "@/components/form";
import { Field, Select } from "@/components/ui";
import { PARTNER_TYPE_LABELS, optionsFrom } from "@/lib/constants";
import type { ActionResult } from "@/lib/validation";

const TYPE_OPTIONS = optionsFrom(PARTNER_TYPE_LABELS);

type PartnerValues = {
  id?: string;
  name?: string;
  company?: string | null;
  type?: string;
  email?: string | null;
  phone?: string | null;
  notes?: string | null;
  active?: boolean;
};

function PartnerFields({ partner }: { partner?: PartnerValues }) {
  return (
    <>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <Field label="Name *" name="name">
          <input
            id="name"
            name="name"
            defaultValue={partner?.name ?? ""}
            className="field"
            required
          />
        </Field>
        <Field label="Company" name="company">
          <input
            id="company"
            name="company"
            defaultValue={partner?.company ?? ""}
            className="field"
          />
        </Field>
        <Field label="Type" name="type">
          <Select
            name="type"
            defaultValue={partner?.type ?? "REALTOR"}
            options={TYPE_OPTIONS}
          />
        </Field>
        <Field label="Email" name="email">
          <input
            id="email"
            name="email"
            type="email"
            defaultValue={partner?.email ?? ""}
            className="field"
          />
        </Field>
        <Field label="Phone" name="phone">
          <input
            id="phone"
            name="phone"
            defaultValue={partner?.phone ?? ""}
            className="field"
          />
        </Field>
        <Field label="Notes" name="notes">
          <input
            id="notes"
            name="notes"
            defaultValue={partner?.notes ?? ""}
            className="field"
          />
        </Field>
      </div>
      <label className="mt-3 flex items-center gap-2 text-sm text-base-200">
        <input
          type="checkbox"
          name="active"
          defaultChecked={partner?.active ?? true}
          className="h-4 w-4 rounded border-base-700 text-accent-400 focus:ring-accent-500"
        />
        Active partner
      </label>
    </>
  );
}

export function NewPartnerForm() {
  const formRef = useRef<HTMLFormElement>(null);
  const [result, formAction] = useActionState<ActionResult | null, FormData>(
    createPartner,
    null,
  );

  return (
    <Disclosure label="New partner">
      <form ref={formRef} action={formAction} className="space-y-3">
        <ResetOnSuccess result={result} formRef={formRef} />
        <FormMessage result={result} />
        <PartnerFields />
        <SubmitButton>Create partner</SubmitButton>
      </form>
    </Disclosure>
  );
}

export function EditPartnerForm({ partner }: { partner: PartnerValues & { id: string } }) {
  const [result, formAction] = useActionState<ActionResult | null, FormData>(
    updatePartner.bind(null, partner.id),
    null,
  );

  return (
    <form action={formAction} className="space-y-3">
      <FormMessage result={result} />
      <PartnerFields partner={partner} />
      <div className="flex items-center gap-3">
        <SubmitButton>Save changes</SubmitButton>
        <ConfirmButton
          message={`Delete ${partner.name}? Loans and clients referred by them stay, but lose the attribution.`}
          onConfirm={async () => {
            await deletePartner(partner.id);
          }}
        >
          Delete partner
        </ConfirmButton>
      </div>
    </form>
  );
}
