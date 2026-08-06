import Link from "next/link";

import { db } from "@/lib/db";
import {
  CLOSED_LOAN_STATUSES,
  LOAN_STAGE_META,
  LOAN_STAGE_ORDER,
  LOAN_TYPE_META,
  OUTSTANDING_DOCUMENT_STATUSES,
} from "@/lib/constants";
import { formatCurrency, formatDate, fullName, toNumber } from "@/lib/format";
import { Badge, EmptyState, PageHeader } from "@/components/ui";
import { StageMover } from "@/components/loan-widgets";
import { MissingChip } from "@/components/blockers";
import type { LoanStage } from "@/generated/prisma/enums";

export const dynamic = "force-dynamic";

export default async function PipelinePage({
  searchParams,
}: {
  searchParams: Promise<{ show?: string }>;
}) {
  const { show } = await searchParams;
  const includeClosed = show === "all";

  const loans = await db.loan.findMany({
    where: includeClosed ? {} : { status: { notIn: CLOSED_LOAN_STATUSES } },
    orderBy: [{ targetCloseDate: "asc" }, { createdAt: "desc" }],
    include: {
      client: { select: { firstName: true, lastName: true } },
      documents: { select: { status: true, required: true } },
      milestones: { select: { status: true, required: true } },
    },
  });

  const byStage = new Map<LoanStage, typeof loans>();
  for (const stage of LOAN_STAGE_ORDER) byStage.set(stage, []);
  for (const loan of loans) byStage.get(loan.stage)?.push(loan);

  const totalVolume = loans.reduce(
    (sum, loan) => sum + (toNumber(loan.loanAmount) ?? 0),
    0,
  );

  return (
    <>
      <PageHeader
        title="Pipeline"
        subtitle={`${loans.length} ${loans.length === 1 ? "loan" : "loans"} · ${formatCurrency(totalVolume, { compact: true })} total volume`}
        actions={
          <>
            <Link
              href={includeClosed ? "/pipeline" : "/pipeline?show=all"}
              className="btn-secondary"
            >
              {includeClosed ? "Hide closed" : "Show closed"}
            </Link>
            <Link href="/loans/new" className="btn-primary">
              New Loan
            </Link>
          </>
        }
      />

      {loans.length === 0 ? (
        <EmptyState
          title="No loans in the pipeline"
          description="Create your first loan to start tracking it through to funding."
          action={
            <Link href="/loans/new" className="btn-primary">
              New Loan
            </Link>
          }
        />
      ) : (
        <div className="no-scrollbar -mx-4 flex gap-4 overflow-x-auto px-4 pb-4 sm:-mx-6 sm:px-6">
          {LOAN_STAGE_ORDER.map((stage) => {
            const stageLoans = byStage.get(stage) ?? [];
            const stageVolume = stageLoans.reduce(
              (sum, loan) => sum + (toNumber(loan.loanAmount) ?? 0),
              0,
            );
            const meta = LOAN_STAGE_META[stage];

            return (
              <section
                key={stage}
                id={stage}
                className="flex w-72 shrink-0 flex-col rounded-xl bg-base-900/70"
              >
                <header className="sticky top-0 rounded-t-xl bg-base-800/95 px-3 py-3 backdrop-blur">
                  <div className="flex items-center justify-between gap-2">
                    <Badge tone={meta.tone}>{meta.label}</Badge>
                    <span className="text-xs font-medium tabular-nums text-base-400">
                      {stageLoans.length}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs text-base-400">{meta.blurb}</p>
                  {stageVolume > 0 ? (
                    <p className="mt-1 text-xs font-medium text-base-300">
                      {formatCurrency(stageVolume, { compact: true })}
                    </p>
                  ) : null}
                </header>

                <div className="flex-1 space-y-2 p-2">
                  {stageLoans.length === 0 ? (
                    <p className="px-2 py-6 text-center text-xs text-base-500">Empty</p>
                  ) : (
                    stageLoans.map((loan) => {
                      const outstandingDocs = loan.documents.filter(
                        (doc) =>
                          doc.required &&
                          OUTSTANDING_DOCUMENT_STATUSES.includes(doc.status),
                      ).length;
                      const requiredSteps = loan.milestones.filter((m) => m.required);
                      const doneSteps = requiredSteps.filter(
                        (m) => m.status === "COMPLETE",
                      ).length;

                      return (
                        <article
                          key={loan.id}
                          className="rounded-lg border border-base-700/80 bg-base-850 p-3 shadow-sm transition hover:shadow-md"
                        >
                          <Link href={`/loans/${loan.id}`} className="block">
                            <h3 className="truncate text-sm font-medium text-base-50">
                              {fullName(loan.client)}
                            </h3>
                            <p className="mt-0.5 text-xs text-base-400">
                              {loan.loanNumber} · {LOAN_TYPE_META[loan.loanType].short}
                            </p>
                            <p className="mt-1.5 text-sm font-semibold text-base-50">
                              {formatCurrency(loan.loanAmount)}
                            </p>
                            {loan.targetCloseDate ? (
                              <p className="mt-0.5 text-xs text-base-400">
                                Close {formatDate(loan.targetCloseDate)}
                              </p>
                            ) : null}

                            <div className="mt-2">
                              <div className="flex items-center gap-2">
                                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-base-800">
                                  <div
                                    className={`h-full rounded-full ${
                                      doneSteps === requiredSteps.length
                                        ? "bg-go-500"
                                        : "bg-accent-500"
                                    }`}
                                    style={{
                                      width: `${
                                        requiredSteps.length > 0
                                          ? Math.round(
                                              (doneSteps / requiredSteps.length) * 100,
                                            )
                                          : 0
                                      }%`,
                                    }}
                                  />
                                </div>
                                <span className="shrink-0 text-[10px] tabular-nums text-base-400">
                                  {doneSteps}/{requiredSteps.length}
                                </span>
                              </div>

                              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                                <MissingChip count={outstandingDocs} />
                                {loan.status !== "ACTIVE" ? (
                                  <Badge
                                    tone={
                                      loan.status === "FUNDED"
                                        ? "emerald"
                                        : loan.status === "DENIED"
                                          ? "red"
                                          : "amber"
                                    }
                                  >
                                    {loan.status}
                                  </Badge>
                                ) : null}
                              </div>
                            </div>
                          </Link>

                          <div className="mt-2.5 border-t border-base-800 pt-2">
                            <StageMover loanId={loan.id} stage={loan.stage} />
                          </div>
                        </article>
                      );
                    })
                  )}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </>
  );
}
