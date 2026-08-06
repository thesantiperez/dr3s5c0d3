"use client";

import { useActionState, useRef } from "react";

import { createTask, deleteTask } from "@/lib/actions/workspace";
import {
  ConfirmButton,
  Disclosure,
  FormMessage,
  ResetOnSuccess,
  SubmitButton,
} from "@/components/form";
import { Field, Select } from "@/components/ui";
import { PRIORITY_META, optionsFrom } from "@/lib/constants";
import type { ActionResult } from "@/lib/validation";

const PRIORITY_OPTIONS = optionsFrom(PRIORITY_META);

export function NewTaskForm({
  loans,
  clients,
  officers,
  defaultLoanId,
}: {
  loans: { value: string; label: string }[];
  clients: { value: string; label: string }[];
  officers: { value: string; label: string }[];
  defaultLoanId?: string;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const [result, formAction] = useActionState<ActionResult | null, FormData>(
    createTask,
    null,
  );

  return (
    <Disclosure label="New task">
      <form ref={formRef} action={formAction} className="space-y-3">
        <ResetOnSuccess result={result} formRef={formRef} />
        <FormMessage result={result} />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <Field label="Task *" name="title" className="lg:col-span-2">
            <input
              id="title"
              name="title"
              className="field"
              required
              placeholder="Follow up with the borrower on bank statements"
            />
          </Field>
          <Field label="Due date" name="dueDate">
            <input id="dueDate" name="dueDate" type="date" className="field" />
          </Field>
          <Field label="Priority" name="priority">
            <Select name="priority" defaultValue="NORMAL" options={PRIORITY_OPTIONS} />
          </Field>
          <Field label="Loan" name="loanId">
            <Select
              name="loanId"
              defaultValue={defaultLoanId}
              options={loans}
              placeholder="Not tied to a loan"
            />
          </Field>
          <Field label="Client" name="clientId">
            <Select name="clientId" options={clients} placeholder="Not tied to a client" />
          </Field>
          <Field label="Assign to" name="assigneeId">
            <Select name="assigneeId" options={officers} placeholder="Unassigned" />
          </Field>
          <Field label="Details" name="description" className="sm:col-span-2 lg:col-span-2">
            <input id="description" name="description" className="field" />
          </Field>
        </div>
        <SubmitButton>Create task</SubmitButton>
      </form>
    </Disclosure>
  );
}

export function DeleteTaskButton({ taskId }: { taskId: string }) {
  return (
    <ConfirmButton
      className="text-xs text-base-500 transition hover:text-stop-400"
      message="Delete this task?"
      onConfirm={async () => {
        await deleteTask(taskId);
      }}
    >
      Delete
    </ConfirmButton>
  );
}
