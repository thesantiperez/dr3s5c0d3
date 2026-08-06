"use client";

import { useActionState, useRef, useState } from "react";

import {
  addDocument,
  addMilestone,
  deleteDocument,
  deleteMilestone,
  syncChecklistsFromTemplate,
  updateDocumentDetails,
  updateMilestoneNotes,
} from "@/lib/actions/checklist";
import { addNote, deleteNote, toggleNotePin } from "@/lib/actions/workspace";
import { deleteLoan } from "@/lib/actions/loans";
import {
  ActionButton,
  ConfirmButton,
  Disclosure,
  FormMessage,
  ResetOnSuccess,
  SubmitButton,
} from "@/components/form";
import { Field, Select } from "@/components/ui";
import {
  DOCUMENT_CATEGORY_LABELS,
  LOAN_STAGE_META,
  LOAN_STAGE_ORDER,
  optionsFrom,
} from "@/lib/constants";
import type { ActionResult } from "@/lib/validation";

const STAGE_OPTIONS = LOAN_STAGE_ORDER.map((stage) => ({
  value: stage,
  label: LOAN_STAGE_META[stage].label,
}));

const CATEGORY_OPTIONS = optionsFrom(DOCUMENT_CATEGORY_LABELS);

const SOURCE_OPTIONS = [
  { value: "BORROWER", label: "Borrower" },
  { value: "CO_BORROWER", label: "Co-borrower" },
  { value: "LENDER", label: "Lender" },
  { value: "TITLE_COMPANY", label: "Title company" },
  { value: "REALTOR", label: "Realtor" },
  { value: "APPRAISER", label: "Appraiser" },
  { value: "EMPLOYER", label: "Employer" },
  { value: "OTHER", label: "Other" },
];

export function DeleteLoanButton({
  loanId,
  loanNumber,
}: {
  loanId: string;
  loanNumber: string;
}) {
  return (
    <ConfirmButton
      message={`Delete ${loanNumber}? This removes the file and all of its steps, documents, notes, and tasks. This cannot be undone.`}
      onConfirm={async () => {
        await deleteLoan(loanId);
      }}
    >
      Delete loan
    </ConfirmButton>
  );
}

export function SyncChecklistsButton({ loanId }: { loanId: string }) {
  return (
    <ActionButton
      className="text-xs font-medium text-accent-400 hover:underline"
      pendingLabel="Syncing…"
      onAction={async () => {
        await syncChecklistsFromTemplate(loanId);
      }}
    >
      Sync from template
    </ActionButton>
  );
}

export function AddMilestoneForm({ loanId }: { loanId: string }) {
  const formRef = useRef<HTMLFormElement>(null);
  const [result, formAction] = useActionState<ActionResult | null, FormData>(
    addMilestone.bind(null, loanId),
    null,
  );

  return (
    <Disclosure label="Add step">
      <form ref={formRef} action={formAction} className="space-y-3">
        <ResetOnSuccess result={result} formRef={formRef} />
        <FormMessage result={result} />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="Step *" name="name" className="lg:col-span-2">
            <input id="name" name="name" className="field" required />
          </Field>
          <Field label="Stage" name="stage">
            <Select name="stage" defaultValue="PROCESSING" options={STAGE_OPTIONS} />
          </Field>
          <Field label="Due date" name="dueDate">
            <input id="dueDate" name="dueDate" type="date" className="field" />
          </Field>
          <Field label="Notes" name="description" className="sm:col-span-2 lg:col-span-4">
            <input id="description" name="description" className="field" />
          </Field>
        </div>
        <div className="flex items-center gap-3">
          <label className="flex items-center gap-2 text-sm text-base-200">
            <input
              type="checkbox"
              name="required"
              defaultChecked
              className="h-4 w-4 rounded border-base-700 text-accent-400 focus:ring-accent-500"
            />
            Required
          </label>
          <SubmitButton>Add step</SubmitButton>
        </div>
      </form>
    </Disclosure>
  );
}

export function AddDocumentForm({ loanId }: { loanId: string }) {
  const formRef = useRef<HTMLFormElement>(null);
  const [result, formAction] = useActionState<ActionResult | null, FormData>(
    addDocument.bind(null, loanId),
    null,
  );

  return (
    <Disclosure label="Add document">
      <form ref={formRef} action={formAction} className="space-y-3">
        <ResetOnSuccess result={result} formRef={formRef} />
        <FormMessage result={result} />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="Document *" name="name" className="lg:col-span-2">
            <input id="name" name="name" className="field" required />
          </Field>
          <Field label="Category" name="category">
            <Select name="category" defaultValue="OTHER" options={CATEGORY_OPTIONS} />
          </Field>
          <Field label="Requested from" name="source">
            <Select name="source" defaultValue="BORROWER" options={SOURCE_OPTIONS} />
          </Field>
          <Field label="Due date" name="dueDate">
            <input id="dueDate" name="dueDate" type="date" className="field" />
          </Field>
          <Field label="Notes" name="description" className="sm:col-span-2 lg:col-span-3">
            <input id="description" name="description" className="field" />
          </Field>
        </div>
        <div className="flex items-center gap-3">
          <label className="flex items-center gap-2 text-sm text-base-200">
            <input
              type="checkbox"
              name="required"
              defaultChecked
              className="h-4 w-4 rounded border-base-700 text-accent-400 focus:ring-accent-500"
            />
            Required to close
          </label>
          <SubmitButton>Add document</SubmitButton>
        </div>
      </form>
    </Disclosure>
  );
}

export function DeleteMilestoneButton({ milestoneId }: { milestoneId: string }) {
  return (
    <ConfirmButton
      className="text-xs text-base-500 transition hover:text-stop-400"
      message="Remove this step from the loan?"
      onConfirm={async () => {
        await deleteMilestone(milestoneId);
      }}
    >
      Remove
    </ConfirmButton>
  );
}

export function DeleteDocumentButton({ documentId }: { documentId: string }) {
  return (
    <ConfirmButton
      className="text-xs text-base-500 transition hover:text-stop-400"
      message="Remove this document from the checklist?"
      onConfirm={async () => {
        await deleteDocument(documentId);
      }}
    >
      Remove
    </ConfirmButton>
  );
}

/** Inline editable note on a milestone. */
export function MilestoneNotes({
  milestoneId,
  notes,
}: {
  milestoneId: string;
  notes: string | null;
}) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(notes ?? "");
  const [saving, setSaving] = useState(false);

  if (!editing) {
    // A note that exists is always shown; the empty affordance stays hidden
    // until hover so the checklist is not a wall of "Add a note".
    return (
      <button
        type="button"
        onClick={() => setEditing(true)}
        className={`mt-1 text-left text-xs transition ${
          notes
            ? "block text-base-300 hover:text-accent-400"
            : // `hidden` rather than opacity so an absent note costs no vertical
              // space — keeps the checklist tight enough to scan.
              "hidden text-base-500 group-hover:block hover:text-accent-400"
        }`}
      >
        {notes ? notes : "+ note"}
      </button>
    );
  }

  return (
    <div className="mt-1.5 flex items-center gap-2">
      <input
        autoFocus
        value={value}
        onChange={(event) => setValue(event.target.value)}
        className="field py-1 text-xs"
        placeholder="Note for this step…"
      />
      <button
        type="button"
        disabled={saving}
        className="btn-secondary px-2 py-1 text-xs"
        onClick={async () => {
          setSaving(true);
          await updateMilestoneNotes(milestoneId, value);
          setSaving(false);
          setEditing(false);
        }}
      >
        {saving ? "…" : "Save"}
      </button>
      <button
        type="button"
        className="text-xs text-base-500 hover:text-base-300"
        onClick={() => {
          setValue(notes ?? "");
          setEditing(false);
        }}
      >
        Cancel
      </button>
    </div>
  );
}

/** Inline editor for a document's note, link, and due date. */
export function DocumentDetailsEditor({
  documentId,
  notes,
  fileUrl,
  dueDate,
}: {
  documentId: string;
  notes: string | null;
  fileUrl: string | null;
  dueDate: string;
}) {
  const [editing, setEditing] = useState(false);
  const [values, setValues] = useState({
    notes: notes ?? "",
    fileUrl: fileUrl ?? "",
    dueDate,
  });
  const [saving, setSaving] = useState(false);

  if (!editing) {
    return (
      <button
        type="button"
        onClick={() => setEditing(true)}
        className="text-xs text-base-500 hover:text-accent-400"
      >
        Edit
      </button>
    );
  }

  return (
    <div className="mt-2 w-full space-y-2 rounded-lg bg-base-800/60 p-3">
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        <input
          value={values.notes}
          onChange={(event) => setValues({ ...values, notes: event.target.value })}
          className="field py-1 text-xs"
          placeholder="Note"
        />
        <input
          value={values.fileUrl}
          onChange={(event) => setValues({ ...values, fileUrl: event.target.value })}
          className="field py-1 text-xs"
          placeholder="Link to the file"
        />
        <input
          type="date"
          value={values.dueDate}
          onChange={(event) => setValues({ ...values, dueDate: event.target.value })}
          className="field py-1 text-xs"
        />
      </div>
      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={saving}
          className="btn-secondary px-2 py-1 text-xs"
          onClick={async () => {
            setSaving(true);
            await updateDocumentDetails(documentId, values);
            setSaving(false);
            setEditing(false);
          }}
        >
          {saving ? "Saving…" : "Save"}
        </button>
        <button
          type="button"
          className="text-xs text-base-500 hover:text-base-300"
          onClick={() => setEditing(false)}
        >
          Cancel
        </button>
      </div>
    </div>
  );
}

export function AddNoteForm({
  loanId,
  clientId,
}: {
  loanId?: string;
  clientId?: string;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const [result, formAction] = useActionState<ActionResult | null, FormData>(
    addNote,
    null,
  );

  return (
    <form ref={formRef} action={formAction} className="space-y-3">
      <ResetOnSuccess result={result} formRef={formRef} />
      {loanId ? <input type="hidden" name="loanId" value={loanId} /> : null}
      {clientId ? <input type="hidden" name="clientId" value={clientId} /> : null}
      <FormMessage result={result} />
      <textarea
        name="body"
        rows={3}
        required
        className="field"
        placeholder="Add an update — call summary, lender response, next steps…"
      />
      <div className="flex items-center justify-between gap-3">
        <input
          name="author"
          className="field max-w-[12rem] py-1.5 text-xs"
          placeholder="Your name (optional)"
        />
        <SubmitButton pendingLabel="Adding…">Add note</SubmitButton>
      </div>
    </form>
  );
}

export function NoteActions({ noteId, pinned }: { noteId: string; pinned: boolean }) {
  return (
    <div className="flex items-center gap-2">
      <ActionButton
        className="text-xs text-base-500 transition hover:text-accent-400"
        pendingLabel="…"
        onAction={async () => {
          await toggleNotePin(noteId);
        }}
      >
        {pinned ? "Unpin" : "Pin"}
      </ActionButton>
      <ConfirmButton
        className="text-xs text-base-500 transition hover:text-stop-400"
        message="Delete this note?"
        onConfirm={async () => {
          await deleteNote(noteId);
        }}
      >
        Delete
      </ConfirmButton>
    </div>
  );
}
