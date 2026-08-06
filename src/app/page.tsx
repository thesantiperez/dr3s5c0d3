import Link from "next/link";

import { db } from "@/lib/db";
import {
  CLOSED_LOAN_STATUSES,
  LOAN_STAGE_META,
  LOAN_STAGE_ORDER,
  LOAN_TYPE_META,
  OUTSTANDING_DOCUMENT_STATUSES,
  PRIORITY_META,
} from "@/lib/constants";
import {
  daysUntil,
  formatCurrency,
  formatDate,
  fullName,
  relativeDays,
  toNumber,
} from "@/lib/format";
import { Badge, Card, EmptyState, PageHeader, StatCard } from "@/components/ui";
import { TaskCheckbox } from "@/components/task-widgets";

export const dynamic = "force-dynamic";

const RATE_LOCK_WARNING_DAYS = 14;
const CLOSING_SOON_DAYS = 30;

export default async function DashboardPage() {
  const now = new Date();
  const closingHorizon = new Date(now);
  closingHorizon.setDate(closingHorizon.getDate() + CLOSING_SOON_DAYS);

  const lockHorizon = new Date(now);
  lockHorizon.setDate(lockHorizon.getDate() + RATE_LOCK_WARNING_DAYS);

  const activeLoanFilter = { status: { notIn: CLOSED_LOAN_STATUSES } };

  const [
    activeLoans,
    fundedThisMonth,
    overdueTasks,
    upcomingTasks,
    closingSoon,
    expiringLocks,
    docsOutstanding,
    stageCounts,
    recentActivity,
  ] = await Promise.all([
    db.loan.findMany({
      where: activeLoanFilter,
      select: { id: true, loanAmount: true, stage: true },
    }),
    db.loan.findMany({
      where: {
        status: "FUNDED",
        fundedDate: { gte: new Date(now.getFullYear(), now.getMonth(), 1) },
      },
      select: { id: true, loanAmount: true },
    }),
    db.task.findMany({
      where: {
        status: { in: ["OPEN", "IN_PROGRESS"] },
        dueDate: { lt: new Date(now.getFullYear(), now.getMonth(), now.getDate()) },
      },
      orderBy: { dueDate: "asc" },
      take: 8,
      include: {
        loan: { select: { id: true, loanNumber: true } },
        client: { select: { id: true, firstName: true, lastName: true } },
      },
    }),
    db.task.findMany({
      where: {
        status: { in: ["OPEN", "IN_PROGRESS"] },
        dueDate: {
          gte: new Date(now.getFullYear(), now.getMonth(), now.getDate()),
          lte: new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000),
        },
      },
      orderBy: { dueDate: "asc" },
      take: 8,
      include: {
        loan: { select: { id: true, loanNumber: true } },
        client: { select: { id: true, firstName: true, lastName: true } },
      },
    }),
    db.loan.findMany({
      where: {
        ...activeLoanFilter,
        targetCloseDate: { gte: now, lte: closingHorizon },
      },
      orderBy: { targetCloseDate: "asc" },
      take: 8,
      include: {
        client: { select: { firstName: true, lastName: true } },
        documents: { select: { status: true, required: true } },
      },
    }),
    db.loan.findMany({
      where: {
        ...activeLoanFilter,
        rateLocked: true,
        rateLockExpiresAt: { gte: now, lte: lockHorizon },
      },
      orderBy: { rateLockExpiresAt: "asc" },
      take: 5,
      include: { client: { select: { firstName: true, lastName: true } } },
    }),
    db.loanDocument.count({
      where: {
        required: true,
        status: { in: OUTSTANDING_DOCUMENT_STATUSES },
        loan: activeLoanFilter,
      },
    }),
    db.loan.groupBy({
      by: ["stage"],
      where: activeLoanFilter,
      _count: { _all: true },
      _sum: { loanAmount: true },
    }),
    db.activity.findMany({
      orderBy: { createdAt: "desc" },
      take: 10,
      include: {
        loan: { select: { id: true, loanNumber: true } },
        client: { select: { id: true, firstName: true, lastName: true } },
      },
    }),
  ]);

  const pipelineVolume = activeLoans.reduce(
    (sum, loan) => sum + (toNumber(loan.loanAmount) ?? 0),
    0,
  );
  const fundedVolume = fundedThisMonth.reduce(
    (sum, loan) => sum + (toNumber(loan.loanAmount) ?? 0),
    0,
  );

  const countsByStage = new Map(stageCounts.map((row) => [row.stage, row._count._all]));

  return (
    <>
      <PageHeader
        title="Dashboard"
        subtitle={`${activeLoans.length} active ${activeLoans.length === 1 ? "file" : "files"} · ${formatCurrency(pipelineVolume, { compact: true })} in the pipeline`}
        actions={
          <>
            <Link href="/clients/new" className="btn-secondary">
              New Client
            </Link>
            <Link href="/loans/new" className="btn-primary">
              New Loan
            </Link>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Active pipeline"
          value={formatCurrency(pipelineVolume, { compact: true })}
          hint={`${activeLoans.length} open ${activeLoans.length === 1 ? "loan" : "loans"}`}
          tone="blue"
          href="/pipeline"
        />
        <StatCard
          label="Funded this month"
          value={formatCurrency(fundedVolume, { compact: true })}
          hint={`${fundedThisMonth.length} closed`}
          tone="emerald"
          href="/loans?status=FUNDED"
        />
        <StatCard
          label="Overdue tasks"
          value={overdueTasks.length}
          hint={overdueTasks.length > 0 ? "Needs attention today" : "Nothing overdue"}
          tone={overdueTasks.length > 0 ? "red" : "slate"}
          href="/tasks?filter=overdue"
        />
        <StatCard
          label="Documents outstanding"
          value={docsOutstanding}
          hint="Required docs not yet received"
          tone={docsOutstanding > 0 ? "amber" : "slate"}
        />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card
            title="Closing in the next 30 days"
            actions={
              <Link href="/loans" className="text-xs font-medium text-accent-400 hover:underline">
                All loans
              </Link>
            }
            bodyClassName="p-0"
          >
            {closingSoon.length === 0 ? (
              <div className="p-5">
                <EmptyState
                  title="Nothing closing in the next 30 days"
                  description="Loans with a target close date inside the next month will appear here."
                />
              </div>
            ) : (
              <ul className="divide-y divide-base-800">
                {closingSoon.map((loan) => {
                  const outstanding = loan.documents.filter(
                    (doc) =>
                      doc.required &&
                      OUTSTANDING_DOCUMENT_STATUSES.includes(doc.status),
                  ).length;
                  const days = daysUntil(loan.targetCloseDate);

                  return (
                    <li key={loan.id}>
                      <Link
                        href={`/loans/${loan.id}`}
                        className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 transition hover:bg-base-800/60"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="truncate text-sm font-medium text-base-50">
                              {fullName(loan.client)}
                            </span>
                            <Badge tone={LOAN_STAGE_META[loan.stage].tone}>
                              {LOAN_STAGE_META[loan.stage].label}
                            </Badge>
                          </div>
                          <div className="mt-0.5 text-xs text-base-400">
                            {loan.loanNumber} · {LOAN_TYPE_META[loan.loanType].short} ·{" "}
                            {formatCurrency(loan.loanAmount)}
                            {outstanding > 0 ? (
                              <span className="text-wait-400">
                                {" "}
                                · {outstanding} doc{outstanding === 1 ? "" : "s"} outstanding
                              </span>
                            ) : null}
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-sm font-medium text-base-50">
                            {formatDate(loan.targetCloseDate)}
                          </div>
                          <div
                            className={`text-xs ${
                              days !== null && days <= 7 ? "text-stop-400" : "text-base-400"
                            }`}
                          >
                            {relativeDays(loan.targetCloseDate)}
                          </div>
                        </div>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>

          <Card
            title={
              overdueTasks.length > 0
                ? `Follow-ups — ${overdueTasks.length} overdue`
                : "Follow-ups"
            }
            actions={
              <Link href="/tasks" className="text-xs font-medium text-accent-400 hover:underline">
                All tasks
              </Link>
            }
            bodyClassName="p-0"
          >
            {overdueTasks.length === 0 && upcomingTasks.length === 0 ? (
              <div className="p-5">
                <EmptyState title="No tasks due" description="You are all caught up." />
              </div>
            ) : (
              <ul className="divide-y divide-base-800">
                {[...overdueTasks, ...upcomingTasks].map((task) => {
                  const overdue = (daysUntil(task.dueDate) ?? 0) < 0;
                  return (
                    <li key={task.id} className="flex items-start gap-3 px-5 py-3">
                      <TaskCheckbox taskId={task.id} status={task.status} overdue={overdue} />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-medium text-base-50">
                            {task.title}
                          </span>
                          {task.priority !== "NORMAL" ? (
                            <Badge tone={PRIORITY_META[task.priority].tone}>
                              {PRIORITY_META[task.priority].label}
                            </Badge>
                          ) : null}
                        </div>
                        <div className="mt-0.5 text-xs text-base-400">
                          <span className={overdue ? "font-medium text-stop-400" : ""}>
                            Due {relativeDays(task.dueDate) ?? "—"}
                          </span>
                          {task.loan ? (
                            <>
                              {" · "}
                              <Link
                                href={`/loans/${task.loan.id}`}
                                className="text-accent-400 hover:underline"
                              >
                                {task.loan.loanNumber}
                              </Link>
                            </>
                          ) : null}
                          {task.client ? (
                            <>
                              {" · "}
                              <Link
                                href={`/clients/${task.client.id}`}
                                className="text-accent-400 hover:underline"
                              >
                                {fullName(task.client)}
                              </Link>
                            </>
                          ) : null}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>
        </div>

        <div className="space-y-6">
          <Card title="Pipeline by stage" bodyClassName="p-2">
            <ul>
              {LOAN_STAGE_ORDER.filter((stage) => stage !== "FUNDED").map((stage) => {
                const count = countsByStage.get(stage) ?? 0;
                return (
                  <li key={stage}>
                    <Link
                      href={`/pipeline#${stage}`}
                      className="flex items-center justify-between rounded-lg px-3 py-2 text-sm transition hover:bg-base-800/60"
                    >
                      <span className="flex items-center gap-2">
                        <span
                          className={`h-2 w-2 rounded-full ${
                            count > 0 ? "bg-accent-500/150" : "bg-base-600"
                          }`}
                        />
                        <span className="text-base-200">{LOAN_STAGE_META[stage].label}</span>
                      </span>
                      <span className="font-medium tabular-nums text-base-50">{count}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </Card>

          {expiringLocks.length > 0 ? (
            <Card title="Rate locks expiring soon">
              <ul className="space-y-3">
                {expiringLocks.map((loan) => (
                  <li key={loan.id}>
                    <Link href={`/loans/${loan.id}`} className="group block">
                      <div className="text-sm font-medium text-base-50 group-hover:text-accent-400">
                        {fullName(loan.client)}
                      </div>
                      <div className="text-xs text-wait-400">
                        Lock expires {relativeDays(loan.rateLockExpiresAt)} ·{" "}
                        {formatDate(loan.rateLockExpiresAt)}
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            </Card>
          ) : null}

          <Card title="Recent activity">
            {recentActivity.length === 0 ? (
              <p className="text-sm text-base-400">Nothing yet.</p>
            ) : (
              <ul className="space-y-3">
                {recentActivity.map((entry) => (
                  <li key={entry.id} className="text-sm">
                    <p className="text-base-200">{entry.message}</p>
                    <p className="mt-0.5 text-xs text-base-500">
                      {formatDate(entry.createdAt)}
                      {entry.loan ? (
                        <>
                          {" · "}
                          <Link
                            href={`/loans/${entry.loan.id}`}
                            className="text-accent-400 hover:underline"
                          >
                            {entry.loan.loanNumber}
                          </Link>
                        </>
                      ) : null}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </>
  );
}
