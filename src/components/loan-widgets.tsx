"use client";

import { moveLoanStage, setLoanStatus } from "@/lib/actions/loans";
import { setDocumentStatus, setMilestoneStatus } from "@/lib/actions/checklist";
import { ActionSelect, ToggleCheckbox } from "@/components/form";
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

/** Stage picker on pipeline cards and the loan header. */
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

const STATUS_OPTIONS = (
  Object.keys(LOAN_STATUS_META) as LoanStatus[]
).map((status) => ({ value: status, label: LOAN_STATUS_META[status].label }));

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

const MILESTONE_OPTIONS = (
  Object.keys(MILESTONE_STATUS_META) as MilestoneStatus[]
).map((status) => ({ value: status, label: MILESTONE_STATUS_META[status].label }));

export function MilestoneToggle({
  milestoneId,
  status,
}: {
  milestoneId: string;
  status: MilestoneStatus;
}) {
  return (
    <ToggleCheckbox
      ariaLabel="Mark step complete"
      checked={status === "COMPLETE"}
      onToggle={async (next) => {
        await setMilestoneStatus(milestoneId, next ? "COMPLETE" : "PENDING");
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

const DOCUMENT_OPTIONS = (
  Object.keys(DOCUMENT_STATUS_META) as DocumentStatus[]
).map((status) => ({ value: status, label: DOCUMENT_STATUS_META[status].label }));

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
