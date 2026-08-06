import Link from "next/link";

import { db } from "@/lib/db";
import {
  CLOSED_LOAN_STATUSES,
  LOAN_PROGRAM_LABELS,
  LOAN_STAGE_META,
  LOAN_STAGE_ORDER,
  LOAN_STATUS_META,
  LOAN_TYPE_META,
  OUTSTANDING_DOCUMENT_STATUSES,
} from "@/lib/constants";
import { calculateLtv, formatCurrency, formatDate, fullName, toNumber } from "@/lib/format";
import { Badge, Card, EmptyState, PageHeader } from "@/components/ui";
import { MissingChip } from "@/components/blockers";
import { SearchInput } from "@/components/form";
import type { LoanStage, LoanStatus, LoanType, Prisma } from "@/generated/prisma/client";

export const dynamic = "force-dynamic";

type Filters = {
  q?: string;
  stage?: string;
  status?: string;
  type?: string;
};

function isEnumValue<T extends string>(value: string | undefined, allowed: readonly T[]) {
  return value !== undefined && (allowed as readonly string[]).includes(value)
    ? (value as T)
    : undefined;
}

export default async function LoansPage({
  searchParams,
}: {
  searchParams: Promise<Filters>;
}) {
  const filters = await searchParams;

  const stage = isEnumValue<LoanStage>(filters.stage, LOAN_STAGE_ORDER);
  const status = isEnumValue<LoanStatus>(
    filters.status,
    Object.keys(LOAN_STATUS_META) as LoanStatus[],
  );
  const loanType = isEnumValue<LoanType>(
    filters.type,
    Object.keys(LOAN_TYPE_META) as LoanType[],
  );
  const query = filters.q?.trim();

  const where: Prisma.LoanWhereInput = {
    ...(stage ? { stage } : {}),
    ...(status ? { status } : {}),
    ...(loanType ? { loanType } : {}),
    ...(query
      ? {
          OR: [
            { loanNumber: { contains: query, mode: "insensitive" } },
            { propertyStreet: { contains: query, mode: "insensitive" } },
            { propertyCity: { contains: query, mode: "insensitive" } },
            { lenderName: { contains: query, mode: "insensitive" } },
            { client: { firstName: { contains: query, mode: "insensitive" } } },
            { client: { lastName: { contains: query, mode: "insensitive" } } },
          ],
        }
      : {}),
  };

  const loans = await db.loan.findMany({
    where,
    orderBy: [{ updatedAt: "desc" }],
    include: {
      client: { select: { id: true, firstName: true, lastName: true } },
      documents: { select: { status: true, required: true } },
    },
  });

  const activeVolume = loans
    .filter((loan) => !CLOSED_LOAN_STATUSES.includes(loan.status))
    .reduce((sum, loan) => sum + (toNumber(loan.loanAmount) ?? 0), 0);

  const buildHref = (patch: Partial<Filters>) => {
    const params = new URLSearchParams();
    const merged = { ...filters, ...patch };
    for (const [key, value] of Object.entries(merged)) {
      if (value) params.set(key, value);
    }
    const qs = params.toString();
    return qs ? `/loans?${qs}` : "/loans";
  };

  return (
    <>
      <PageHeader
        title="Loans"
        subtitle={`${loans.length} ${loans.length === 1 ? "loan" : "loans"} · ${formatCurrency(activeVolume, { compact: true })} active volume`}
        actions={
          <Link href="/loans/new" className="btn-primary">
            New Loan
          </Link>
        }
      />

      <Card className="mb-4" bodyClassName="p-4">
        <div className="flex flex-wrap items-center gap-2">
          <SearchInput
            defaultValue={query}
            placeholder="Search borrower, loan number, property…"
          />

          <div className="flex flex-wrap items-center gap-1.5">
            <Link
              href={buildHref({ stage: undefined })}
              className={`rounded-full px-3 py-1 text-xs font-medium ring-1 ring-inset transition ${
                stage
                  ? "bg-base-850 text-base-300 ring-base-600 hover:bg-base-800/60"
                  : "bg-accent-500 text-white ring-accent-500"
              }`}
            >
              All stages
            </Link>
            {LOAN_STAGE_ORDER.map((option) => (
              <Link
                key={option}
                href={buildHref({ stage: stage === option ? undefined : option })}
                className={`rounded-full px-3 py-1 text-xs font-medium ring-1 ring-inset transition ${
                  stage === option
                    ? "bg-accent-500 text-white ring-accent-500"
                    : "bg-base-850 text-base-300 ring-base-600 hover:bg-base-800/60"
                }`}
              >
                {LOAN_STAGE_META[option].label}
              </Link>
            ))}
          </div>

          {(stage || status || loanType || query) && (
            <Link href="/loans" className="text-xs font-medium text-accent-400 hover:underline">
              Clear filters
            </Link>
          )}
        </div>
      </Card>

      {loans.length === 0 ? (
        <EmptyState
          title="No loans match"
          description="Try clearing the filters, or create a new loan."
          action={
            <Link href="/loans/new" className="btn-primary">
              New Loan
            </Link>
          }
        />
      ) : (
        <Card bodyClassName="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-base-700/80 text-left text-xs font-medium tracking-wide text-base-400 uppercase">
                  <th className="px-5 py-3">Borrower</th>
                  <th className="px-5 py-3">Loan</th>
                  <th className="px-5 py-3 text-right">Amount</th>
                  <th className="px-5 py-3 text-right">Rate</th>
                  <th className="px-5 py-3 text-right">LTV</th>
                  <th className="px-5 py-3">Stage</th>
                  <th className="px-5 py-3">Target Close</th>
                  <th className="px-5 py-3 text-right">Docs</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-base-800">
                {loans.map((loan) => {
                  const ltv = calculateLtv(loan);
                  const outstanding = loan.documents.filter(
                    (doc) =>
                      doc.required && OUTSTANDING_DOCUMENT_STATUSES.includes(doc.status),
                  ).length;

                  return (
                    <tr key={loan.id} className="transition hover:bg-base-800/60">
                      <td className="px-5 py-3">
                        <Link
                          href={`/loans/${loan.id}`}
                          className="font-medium text-base-50 hover:text-accent-400"
                        >
                          {fullName(loan.client)}
                        </Link>
                        <div className="text-xs text-base-400">{loan.loanNumber}</div>
                      </td>
                      <td className="px-5 py-3">
                        <div className="text-base-200">
                          {LOAN_TYPE_META[loan.loanType].short}
                        </div>
                        <div className="text-xs text-base-400">
                          {LOAN_PROGRAM_LABELS[loan.loanProgram]}
                        </div>
                      </td>
                      <td className="px-5 py-3 text-right font-medium tabular-nums text-base-50">
                        {formatCurrency(loan.loanAmount)}
                      </td>
                      <td className="px-5 py-3 text-right tabular-nums text-base-200">
                        {loan.interestRate ? `${toNumber(loan.interestRate)}%` : "—"}
                      </td>
                      <td className="px-5 py-3 text-right tabular-nums text-base-200">
                        {ltv !== null ? `${ltv.toFixed(1)}%` : "—"}
                      </td>
                      <td className="px-5 py-3">
                        <div className="flex flex-col items-start gap-1">
                          <Badge tone={LOAN_STAGE_META[loan.stage].tone}>
                            {LOAN_STAGE_META[loan.stage].label}
                          </Badge>
                          {loan.status !== "ACTIVE" ? (
                            <Badge tone={LOAN_STATUS_META[loan.status].tone}>
                              {LOAN_STATUS_META[loan.status].label}
                            </Badge>
                          ) : null}
                        </div>
                      </td>
                      <td className="px-5 py-3 whitespace-nowrap text-base-200">
                        {formatDate(loan.targetCloseDate)}
                      </td>
                      <td className="px-5 py-3 text-right">
                        <MissingChip count={outstanding} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </>
  );
}
