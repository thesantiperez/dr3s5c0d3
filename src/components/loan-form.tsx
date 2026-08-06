"use client";

import Link from "next/link";
import { useActionState, useState } from "react";

import { createLoan, updateLoan } from "@/lib/actions/loans";
import { FormMessage, SubmitButton } from "@/components/form";
import { Card, Field, Select } from "@/components/ui";
import {
  LOAN_PROGRAM_LABELS,
  LOAN_STAGE_META,
  LOAN_STAGE_ORDER,
  LOAN_STATUS_META,
  LOAN_TYPE_META,
  OCCUPANCY_LABELS,
  PRIORITY_META,
  PROPERTY_TYPE_LABELS,
  optionsFrom,
} from "@/lib/constants";
import { calculateMonthlyPayment, toDateInputValue, toNumber } from "@/lib/format";
import type { ActionResult } from "@/lib/validation";

type LoanFormValues = {
  id?: string;
  clientId?: string;
  coBorrowerId?: string | null;
  loanOfficerId?: string | null;
  referralPartnerId?: string | null;
  loanType?: string;
  loanProgram?: string;
  occupancy?: string;
  propertyType?: string;
  stage?: string;
  status?: string;
  priority?: string;
  propertyStreet?: string | null;
  propertyCity?: string | null;
  propertyState?: string | null;
  propertyZip?: string | null;
  purchasePrice?: unknown;
  appraisedValue?: unknown;
  loanAmount?: unknown;
  downPayment?: unknown;
  interestRate?: unknown;
  apr?: unknown;
  termMonths?: number | null;
  monthlyPayment?: unknown;
  estimatedClosingCosts?: unknown;
  lenderCredit?: unknown;
  points?: unknown;
  rateLocked?: boolean;
  rateLockExpiresAt?: Date | string | null;
  lenderName?: string | null;
  lenderContact?: string | null;
  lenderLoanId?: string | null;
  titleCompany?: string | null;
  escrowNumber?: string | null;
  appraiserName?: string | null;
  applicationDate?: Date | string | null;
  targetCloseDate?: Date | string | null;
  actualCloseDate?: Date | string | null;
  fundedDate?: Date | string | null;
  lostReason?: string | null;
};

type Option = { value: string; label: string };

const LOAN_TYPE_OPTIONS = optionsFrom(LOAN_TYPE_META);
const PROGRAM_OPTIONS = optionsFrom(LOAN_PROGRAM_LABELS);
const OCCUPANCY_OPTIONS = optionsFrom(OCCUPANCY_LABELS);
const PROPERTY_TYPE_OPTIONS = optionsFrom(PROPERTY_TYPE_LABELS);
const STATUS_OPTIONS = optionsFrom(LOAN_STATUS_META);
const PRIORITY_OPTIONS = optionsFrom(PRIORITY_META);
const STAGE_OPTIONS = LOAN_STAGE_ORDER.map((stage) => ({
  value: stage,
  label: LOAN_STAGE_META[stage].label,
}));

function numericValue(value: unknown): string {
  const n = toNumber(value as never);
  return n === null ? "" : String(n);
}

export function LoanForm({
  loan,
  clients,
  officers,
  partners,
  mode,
}: {
  loan?: LoanFormValues;
  clients: Option[];
  officers: Option[];
  partners: Option[];
  mode: "create" | "edit";
}) {
  const action =
    mode === "create" ? createLoan : updateLoan.bind(null, loan?.id ?? "");
  const [result, formAction] = useActionState<ActionResult | null, FormData>(
    action,
    null,
  );

  // Live payment estimate so the broker sees the number while typing.
  const [amount, setAmount] = useState(numericValue(loan?.loanAmount));
  const [rate, setRate] = useState(numericValue(loan?.interestRate));
  const [term, setTerm] = useState(String(loan?.termMonths ?? 360));

  const estimatedPayment = calculateMonthlyPayment(
    amount || null,
    rate || null,
    Number(term) || 360,
  );

  return (
    <form action={formAction} className="space-y-6">
      <FormMessage result={result} />

      <Card title="Borrower & assignment">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Field label="Borrower *" name="clientId">
            <Select
              name="clientId"
              defaultValue={loan?.clientId}
              options={clients}
              placeholder="Select a borrower…"
            />
          </Field>
          <Field label="Co-borrower" name="coBorrowerId">
            <Select
              name="coBorrowerId"
              defaultValue={loan?.coBorrowerId}
              options={clients}
              placeholder="None"
            />
          </Field>
          <Field label="Loan officer" name="loanOfficerId">
            <Select
              name="loanOfficerId"
              defaultValue={loan?.loanOfficerId}
              options={officers}
              placeholder="Unassigned"
            />
          </Field>
          <Field label="Referral source" name="referralPartnerId">
            <Select
              name="referralPartnerId"
              defaultValue={loan?.referralPartnerId}
              options={partners}
              placeholder="None"
            />
          </Field>
          <Field label="Priority" name="priority">
            <Select
              name="priority"
              defaultValue={loan?.priority ?? "NORMAL"}
              options={PRIORITY_OPTIONS}
            />
          </Field>
        </div>
      </Card>

      <Card title="Loan details">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Field label="Loan type *" name="loanType">
            <Select
              name="loanType"
              defaultValue={loan?.loanType ?? "PURCHASE"}
              options={LOAN_TYPE_OPTIONS}
            />
          </Field>
          <Field label="Program *" name="loanProgram">
            <Select
              name="loanProgram"
              defaultValue={loan?.loanProgram ?? "CONVENTIONAL"}
              options={PROGRAM_OPTIONS}
            />
          </Field>
          <Field label="Occupancy" name="occupancy">
            <Select
              name="occupancy"
              defaultValue={loan?.occupancy ?? "PRIMARY_RESIDENCE"}
              options={OCCUPANCY_OPTIONS}
            />
          </Field>
          <Field label="Stage" name="stage">
            <Select
              name="stage"
              defaultValue={loan?.stage ?? "LEAD"}
              options={STAGE_OPTIONS}
            />
          </Field>
          <Field label="Status" name="status">
            <Select
              name="status"
              defaultValue={loan?.status ?? "ACTIVE"}
              options={STATUS_OPTIONS}
            />
          </Field>
          <Field label="Property type" name="propertyType">
            <Select
              name="propertyType"
              defaultValue={loan?.propertyType ?? "SINGLE_FAMILY"}
              options={PROPERTY_TYPE_OPTIONS}
            />
          </Field>
        </div>
      </Card>

      <Card title="Subject property">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="Street" name="propertyStreet" className="lg:col-span-2">
            <input
              id="propertyStreet"
              name="propertyStreet"
              defaultValue={loan?.propertyStreet ?? ""}
              className="field"
              placeholder="123 Main St"
            />
          </Field>
          <Field label="City" name="propertyCity">
            <input
              id="propertyCity"
              name="propertyCity"
              defaultValue={loan?.propertyCity ?? ""}
              className="field"
            />
          </Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label="State" name="propertyState">
              <input
                id="propertyState"
                name="propertyState"
                defaultValue={loan?.propertyState ?? ""}
                className="field"
                maxLength={2}
                placeholder="CA"
              />
            </Field>
            <Field label="ZIP" name="propertyZip">
              <input
                id="propertyZip"
                name="propertyZip"
                defaultValue={loan?.propertyZip ?? ""}
                className="field"
              />
            </Field>
          </div>
        </div>
      </Card>

      <Card title="Terms">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="Purchase price" name="purchasePrice">
            <input
              id="purchasePrice"
              name="purchasePrice"
              defaultValue={numericValue(loan?.purchasePrice)}
              className="field"
              inputMode="decimal"
              placeholder="$"
            />
          </Field>
          <Field label="Appraised value" name="appraisedValue">
            <input
              id="appraisedValue"
              name="appraisedValue"
              defaultValue={numericValue(loan?.appraisedValue)}
              className="field"
              inputMode="decimal"
            />
          </Field>
          <Field label="Loan amount" name="loanAmount">
            <input
              id="loanAmount"
              name="loanAmount"
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              className="field"
              inputMode="decimal"
            />
          </Field>
          <Field label="Down payment" name="downPayment">
            <input
              id="downPayment"
              name="downPayment"
              defaultValue={numericValue(loan?.downPayment)}
              className="field"
              inputMode="decimal"
            />
          </Field>

          <Field label="Interest rate (%)" name="interestRate">
            <input
              id="interestRate"
              name="interestRate"
              value={rate}
              onChange={(event) => setRate(event.target.value)}
              className="field"
              inputMode="decimal"
              placeholder="6.625"
            />
          </Field>
          <Field label="APR (%)" name="apr">
            <input
              id="apr"
              name="apr"
              defaultValue={numericValue(loan?.apr)}
              className="field"
              inputMode="decimal"
            />
          </Field>
          <Field label="Term (months)" name="termMonths">
            <input
              id="termMonths"
              name="termMonths"
              value={term}
              onChange={(event) => setTerm(event.target.value)}
              className="field"
              inputMode="numeric"
            />
          </Field>
          <Field
            label="Monthly payment (P&I)"
            name="monthlyPayment"
            hint={
              estimatedPayment
                ? `Estimated $${estimatedPayment.toFixed(2)} — leave blank to use this`
                : undefined
            }
          >
            <input
              id="monthlyPayment"
              name="monthlyPayment"
              defaultValue={numericValue(loan?.monthlyPayment)}
              className="field"
              inputMode="decimal"
            />
          </Field>

          <Field label="Points" name="points">
            <input
              id="points"
              name="points"
              defaultValue={numericValue(loan?.points)}
              className="field"
              inputMode="decimal"
            />
          </Field>
          <Field label="Lender credit" name="lenderCredit">
            <input
              id="lenderCredit"
              name="lenderCredit"
              defaultValue={numericValue(loan?.lenderCredit)}
              className="field"
              inputMode="decimal"
            />
          </Field>
          <Field label="Est. closing costs" name="estimatedClosingCosts">
            <input
              id="estimatedClosingCosts"
              name="estimatedClosingCosts"
              defaultValue={numericValue(loan?.estimatedClosingCosts)}
              className="field"
              inputMode="decimal"
            />
          </Field>
          <Field label="Rate lock expires" name="rateLockExpiresAt">
            <input
              id="rateLockExpiresAt"
              name="rateLockExpiresAt"
              type="date"
              defaultValue={toDateInputValue(loan?.rateLockExpiresAt)}
              className="field"
            />
          </Field>
        </div>

        <label className="mt-4 flex items-center gap-2 text-sm text-base-200">
          <input
            type="checkbox"
            name="rateLocked"
            defaultChecked={loan?.rateLocked ?? false}
            className="h-4 w-4 rounded border-base-700 text-accent-400 focus:ring-accent-500"
          />
          Rate is locked
        </label>
      </Card>

      <Card title="Lender & third parties">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Field label="Lender" name="lenderName">
            <input
              id="lenderName"
              name="lenderName"
              defaultValue={loan?.lenderName ?? ""}
              className="field"
            />
          </Field>
          <Field label="Lender contact" name="lenderContact">
            <input
              id="lenderContact"
              name="lenderContact"
              defaultValue={loan?.lenderContact ?? ""}
              className="field"
            />
          </Field>
          <Field label="Lender loan #" name="lenderLoanId">
            <input
              id="lenderLoanId"
              name="lenderLoanId"
              defaultValue={loan?.lenderLoanId ?? ""}
              className="field"
            />
          </Field>
          <Field label="Title company" name="titleCompany">
            <input
              id="titleCompany"
              name="titleCompany"
              defaultValue={loan?.titleCompany ?? ""}
              className="field"
            />
          </Field>
          <Field label="Escrow #" name="escrowNumber">
            <input
              id="escrowNumber"
              name="escrowNumber"
              defaultValue={loan?.escrowNumber ?? ""}
              className="field"
            />
          </Field>
          <Field label="Appraiser" name="appraiserName">
            <input
              id="appraiserName"
              name="appraiserName"
              defaultValue={loan?.appraiserName ?? ""}
              className="field"
            />
          </Field>
        </div>
      </Card>

      <Card title="Key dates">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="Application date" name="applicationDate">
            <input
              id="applicationDate"
              name="applicationDate"
              type="date"
              defaultValue={toDateInputValue(loan?.applicationDate)}
              className="field"
            />
          </Field>
          <Field label="Target close date" name="targetCloseDate">
            <input
              id="targetCloseDate"
              name="targetCloseDate"
              type="date"
              defaultValue={toDateInputValue(loan?.targetCloseDate)}
              className="field"
            />
          </Field>
          <Field label="Actual close date" name="actualCloseDate">
            <input
              id="actualCloseDate"
              name="actualCloseDate"
              type="date"
              defaultValue={toDateInputValue(loan?.actualCloseDate)}
              className="field"
            />
          </Field>
          <Field label="Funded date" name="fundedDate">
            <input
              id="fundedDate"
              name="fundedDate"
              type="date"
              defaultValue={toDateInputValue(loan?.fundedDate)}
              className="field"
            />
          </Field>
          <Field
            label="Lost / denied reason"
            name="lostReason"
            className="sm:col-span-2 lg:col-span-4"
          >
            <input
              id="lostReason"
              name="lostReason"
              defaultValue={loan?.lostReason ?? ""}
              className="field"
              placeholder="Only if the file was denied or withdrawn"
            />
          </Field>
        </div>
      </Card>

      {mode === "create" ? (
        <Card title="Checklists">
          <p className="text-sm text-base-300">
            New loans start with a step-by-step closing checklist and a document
            checklist built from the loan type and program you chose above.
          </p>
          <div className="mt-3 space-y-2">
            <label className="flex items-center gap-2 text-sm text-base-200">
              <input
                type="checkbox"
                name="seedChecklists"
                defaultChecked
                className="h-4 w-4 rounded border-base-700 text-accent-400 focus:ring-accent-500"
              />
              Create the standard steps and document checklist
            </label>
            <label className="flex items-center gap-2 text-sm text-base-200">
              <input
                type="checkbox"
                name="selfEmployed"
                className="h-4 w-4 rounded border-base-700 text-accent-400 focus:ring-accent-500"
              />
              Borrower is self-employed (adds business tax returns, P&amp;L, etc.)
            </label>
          </div>
        </Card>
      ) : null}

      <div className="flex items-center gap-3">
        <SubmitButton>
          {mode === "create" ? "Create loan" : "Save changes"}
        </SubmitButton>
        <Link
          href={mode === "edit" && loan?.id ? `/loans/${loan.id}` : "/loans"}
          className="btn-secondary"
        >
          Cancel
        </Link>
      </div>
    </form>
  );
}
