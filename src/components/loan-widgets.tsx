"use client";

import { useTransition } from "react";

import { moveLoanStage, setLoanStatus } from "@/lib/actions/loans";
import { setDocumentStatus, setMilestoneStatus } from "@/lib/actions/checklist";
import { ActionSelect } from "@/components/form";
import {
  StatusIcon,
  documentKind,
  milestoneKind,
  type StatusKind,
} from "@/components/status";
import {
  DOCUMENT_STATUS_META,
  LOAN_STAGE_META,
  LOAN_STAGE_ORDER,
  LOAN_STATUS_META,
  MILESTONE_STATUS_META,
} from "@/lib/constants";
import type {
  DocumentStatus,
  LoanStage,
  LoanStatus,
  MilestoneStatus,
} from "@/generated/prisma/enums";

const STAGE_OPTIONS = LOAN_STAGE_ORDER.map((stage) => ({
  value: stage,
  label: LOAN_STAGE_META[stage].label,
}));

export function StageMover({ loanId, stage }: { loanId: string; stage: LoanStage }) {
  return (
    <ActionSelect
      ariaLabel="Move loan stage"
      value={stage}
      tone={LOAN_STAGE_META[stage].tone}
      options={STAGE_OPTIONS}
      onSelect={async (next) => {
        await moveLoanStage(loanId, next);
      }}
      className="w-full"
    />
  );
}

const STATUS_OPTIONS = (Object.keys(LOAN_STATUS_META) as LoanStatus[]).map((status) => ({
  value: status,
  label: LOAN_STATUS_META[status].label,
}));

export function LoanStatusPicker({
  loanId,
  status,
}: {
  loanId: string;
  status: LoanStatus;
}) {
  return (
    <ActionSelect
      ariaLabel="Loan status"
      value={status}
      tone={LOAN_STATUS_META[status].tone}
      options={STATUS_OPTIONS}
      onSelect={async (next) => {
        await setLoanStatus(loanId, next);
      }}
    />
  );
}

/**
 * Big tappable status icon. Clicking cycles the item between "done" and "not
 * done" — the two states that matter minute to minute — while the dropdown
 * beside it still reaches every state.
 */
function IconToggle({
  kind,
  label,
  onToggle,
}: {
  kind: StatusKind;
  label: string;
  onToggle: () => Promise<void>;
}) {
  const [pending, startTransition] = useTransition();

  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={pending}
      onClick={() => startTransition(async () => void (await onToggle()))}
      className={`-m-1 rounded-full p-1 transition hover:scale-110 hover:bg-base-800 focus:ring-2 focus:ring-accent-500 focus:outline-none disabled:opacity-50 ${
        pending ? "animate-pulse" : ""
      }`}
    >
      <StatusIcon kind={kind} size={22} />
    </button>
  );
}

const MILESTONE_OPTIONS = (Object.keys(MILESTONE_STATUS_META) as MilestoneStatus[]).map(
  (status) => ({ value: status, label: MILESTONE_STATUS_META[status].label }),
);

export function MilestoneToggle({
  milestoneId,
  status,
}: {
  milestoneId: string;
  status: MilestoneStatus;
}) {
  const done = status === "COMPLETE";
  return (
    <IconToggle
      kind={milestoneKind(status)}
      label={done ? "Mark step not done" : "Mark step complete"}
      onToggle={async () => {
        await setMilestoneStatus(milestoneId, done ? "PENDING" : "COMPLETE");
      }}
    />
  );
}

export function MilestoneStatusPicker({
  milestoneId,
  status,
}: {
  milestoneId: string;
  status: MilestoneStatus;
}) {
  return (
    <ActionSelect
      ariaLabel="Step status"
      value={status}
      tone={MILESTONE_STATUS_META[status].tone}
      options={MILESTONE_OPTIONS}
      onSelect={async (next) => {
        await setMilestoneStatus(milestoneId, next);
      }}
    />
  );
}

const DOCUMENT_OPTIONS = (Object.keys(DOCUMENT_STATUS_META) as DocumentStatus[]).map(
  (status) => ({ value: status, label: DOCUMENT_STATUS_META[status].label }),
);

export function DocumentToggle({
  documentId,
  status,
}: {
  documentId: string;
  status: DocumentStatus;
}) {
  const received = status === "RECEIVED" || status === "APPROVED";
  return (
    <IconToggle
      kind={documentKind(status)}
      label={received ? "Mark document not received" : "Mark document received"}
      onToggle={async () => {
        await setDocumentStatus(documentId, received ? "NEEDED" : "RECEIVED");
      }}
    />
  );
}

export function DocumentStatusPicker({
  documentId,
  status,
}: {
  documentId: string;
  status: DocumentStatus;
}) {
  return (
    <ActionSelect
      ariaLabel="Document status"
      value={status}
      tone={DOCUMENT_STATUS_META[status].tone}
      options={DOCUMENT_OPTIONS}
      onSelect={async (next) => {
        await setDocumentStatus(documentId, next);
      }}
    />
  );
}
