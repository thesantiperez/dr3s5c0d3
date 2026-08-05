import Link from "next/link";
import { notFound } from "next/navigation";

import { db } from "@/lib/db";
import {
  CLIENT_STATUS_META,
  CLOSED_LOAN_STATUSES,
  LOAN_STAGE_META,
  LOAN_STATUS_META,
  LOAN_TYPE_META,
} from "@/lib/constants";
import {
  formatAddress,
  formatCurrency,
  formatDate,
  formatDateTime,
  formatPhone,
  fullName,
  initials,
  toNumber,
} from "@/lib/format";
import { Badge, Card, DetailRow, EmptyState, PageHeader } from "@/components/ui";
import { AddNoteForm, NoteActions } from "@/components/loan-detail-widgets";
import { TaskCheckbox } from "@/components/task-widgets";

export const dynamic = "force-dynamic";

export default async function ClientDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const client = await db.client.findUnique({
    where: { id },
    include: {
      referralPartner: { select: { id: true, name: true, company: true } },
      loans: {
        orderBy: { createdAt: "desc" },
        include: {
          documents: { select: { status: true, required: true } },
        },
      },
      coBorrowerOn: {
        orderBy: { createdAt: "desc" },
        include: { client: { select: { firstName: true, lastName: true } } },
      },
      notes: { orderBy: [{ pinned: "desc" }, { createdAt: "desc" }] },
      tasks: { orderBy: [{ status: "asc" }, { dueDate: "asc" }] },
      activities: { orderBy: { createdAt: "desc" }, take: 20 },
    },
  });

  if (!client) notFound();

  const activeLoans = client.loans.filter(
    (loan) => !CLOSED_LOAN_STATUSES.includes(loan.status),
  );
  const fundedVolume = client.loans
    .filter((loan) => loan.status === "FUNDED")
    .reduce((sum, loan) => sum + (toNumber(loan.loanAmount) ?? 0), 0);

  const monthlyDebts = toNumber(client.monthlyDebts);
  const annualIncome = toNumber(client.annualIncome);
  const backEndDti =
    annualIncome && annualIncome > 0 && monthlyDebts !== null
      ? (monthlyDebts / (annualIncome / 12)) * 100
      : null;

  return (
    <>
      <PageHeader
        title={fullName(client)}
        subtitle={
          <span className="flex flex-wrap items-center gap-2">
            <Badge tone={CLIENT_STATUS_META[client.status].tone}>
              {CLIENT_STATUS_META[client.status].label}
            </Badge>
            {client.firstTimeBuyer ? <Badge tone="cyan">First-time buyer</Badge> : null}
            {client.referralPartner ? (
              <span className="text-sm text-slate-500">
                via{" "}
                <Link
                  href={`/partners/${client.referralPartner.id}`}
                  className="text-blue-600 hover:underline"
                >
                  {client.referralPartner.name}
                </Link>
              </span>
            ) : null}
          </span>
        }
        actions={
          <>
            <Link href={`/clients/${client.id}/edit`} className="btn-secondary">
              Edit
            </Link>
            <Link href={`/loans/new?clientId=${client.id}`} className="btn-primary">
              New loan for this client
            </Link>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card title={`Loans (${client.loans.length})`} bodyClassName="p-0">
            {client.loans.length === 0 ? (
              <div className="p-5">
                <EmptyState
                  title="No loans yet"
                  description="Start a file for this borrower."
                  action={
                    <Link href={`/loans/new?clientId=${client.id}`} className="btn-primary">
                      New loan
                    </Link>
                  }
                />
              </div>
            ) : (
              <ul className="divide-y divide-slate-100">
                {client.loans.map((loan) => (
                  <li key={loan.id}>
                    <Link
                      href={`/loans/${loan.id}`}
                      className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 transition hover:bg-slate-50"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-medium text-slate-900">
                            {loan.loanNumber}
                          </span>
                          <Badge tone={LOAN_STAGE_META[loan.stage].tone}>
                            {LOAN_STAGE_META[loan.stage].label}
                          </Badge>
                          {loan.status !== "ACTIVE" ? (
                            <Badge tone={LOAN_STATUS_META[loan.status].tone}>
                              {LOAN_STATUS_META[loan.status].label}
                            </Badge>
                          ) : null}
                        </div>
                        <p className="mt-0.5 text-xs text-slate-500">
                          {LOAN_TYPE_META[loan.loanType].label}
                          {loan.propertyStreet ? ` · ${loan.propertyStreet}` : ""}
                        </p>
                      </div>
                      <div className="text-right">
                        <div className="text-sm font-semibold text-slate-900">
                          {formatCurrency(loan.loanAmount)}
                        </div>
                        <div className="text-xs text-slate-500">
                          {loan.targetCloseDate
                            ? `Close ${formatDate(loan.targetCloseDate)}`
                            : "No close date"}
                        </div>
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          {client.coBorrowerOn.length > 0 ? (
            <Card title="Co-borrower on" bodyClassName="p-0">
              <ul className="divide-y divide-slate-100">
                {client.coBorrowerOn.map((loan) => (
                  <li key={loan.id}>
                    <Link
                      href={`/loans/${loan.id}`}
                      className="flex items-center justify-between px-5 py-3 transition hover:bg-slate-50"
                    >
                      <span className="text-sm text-slate-900">
                        {loan.loanNumber} · {fullName(loan.client)}
                      </span>
                      <span className="text-sm text-slate-500">
                        {formatCurrency(loan.loanAmount)}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </Card>
          ) : null}

          <Card title="Notes">
            <AddNoteForm clientId={client.id} />
            {client.notes.length > 0 ? (
              <ul className="mt-5 space-y-3 border-t border-slate-100 pt-5">
                {client.notes.map((note) => (
                  <li
                    key={note.id}
                    className={`group rounded-lg p-3 ${
                      note.pinned ? "bg-amber-50 ring-1 ring-amber-200" : "bg-slate-50"
                    }`}
                  >
                    <p className="text-sm whitespace-pre-wrap text-slate-800">{note.body}</p>
                    <div className="mt-1.5 flex items-center justify-between gap-3">
                      <p className="text-xs text-slate-400">
                        {note.author ? `${note.author} · ` : ""}
                        {formatDateTime(note.createdAt)}
                      </p>
                      <span className="opacity-0 transition group-hover:opacity-100">
                        <NoteActions noteId={note.id} pinned={note.pinned} />
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            ) : null}
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <div className="flex items-center gap-3">
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-blue-50 text-base font-semibold text-blue-700">
                {initials(client)}
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-slate-900">
                  {fullName(client)}
                </p>
                <p className="text-xs text-slate-500">
                  {activeLoans.length} active · {formatCurrency(fundedVolume, { compact: true })}{" "}
                  funded
                </p>
              </div>
            </div>
            <dl className="mt-4 space-y-2.5 border-t border-slate-100 pt-4">
              <DetailRow label="Email" value={client.email ?? "—"} />
              <DetailRow label="Phone" value={formatPhone(client.phone)} />
              {client.altPhone ? (
                <DetailRow label="Alt phone" value={formatPhone(client.altPhone)} />
              ) : null}
              <DetailRow
                label="Preferred contact"
                value={client.preferredContact ?? "—"}
              />
              <DetailRow label="Address" value={formatAddress(client)} />
              <DetailRow label="Date of birth" value={formatDate(client.dateOfBirth)} />
              <DetailRow
                label="SSN"
                value={client.ssnLast4 ? `•••-••-${client.ssnLast4}` : "—"}
              />
              <DetailRow label="Marital status" value={client.maritalStatus ?? "—"} />
            </dl>
          </Card>

          <Card title="Qualification">
            <dl className="space-y-2.5">
              <DetailRow label="Credit score" value={client.creditScore ?? "—"} />
              <DetailRow label="Annual income" value={formatCurrency(client.annualIncome)} />
              <DetailRow
                label="Monthly debts"
                value={formatCurrency(client.monthlyDebts)}
              />
              <DetailRow
                label="Debt-to-income"
                value={backEndDti !== null ? `${backEndDti.toFixed(1)}%` : "—"}
              />
              <DetailRow label="Employer" value={client.employer ?? "—"} />
              <DetailRow label="Job title" value={client.jobTitle ?? "—"} />
              <DetailRow
                label="Years employed"
                value={toNumber(client.yearsEmployed) ?? "—"}
              />
            </dl>
          </Card>

          {client.background ? (
            <Card title="Background">
              <p className="text-sm whitespace-pre-wrap text-slate-700">
                {client.background}
              </p>
            </Card>
          ) : null}

          <Card title={`Tasks (${client.tasks.filter((t) => t.status !== "DONE").length} open)`}>
            {client.tasks.length === 0 ? (
              <p className="text-sm text-slate-500">No tasks for this client.</p>
            ) : (
              <ul className="space-y-2.5">
                {client.tasks.map((task) => (
                  <li key={task.id} className="flex items-start gap-2.5">
                    <TaskCheckbox taskId={task.id} status={task.status} />
                    <div className="min-w-0 flex-1">
                      <p
                        className={`text-sm ${
                          task.status === "DONE"
                            ? "text-slate-400 line-through"
                            : "text-slate-800"
                        }`}
                      >
                        {task.title}
                      </p>
                      {task.dueDate ? (
                        <p className="text-xs text-slate-500">
                          Due {formatDate(task.dueDate)}
                        </p>
                      ) : null}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card title="History">
            {client.activities.length === 0 ? (
              <p className="text-sm text-slate-500">Nothing recorded yet.</p>
            ) : (
              <ul className="space-y-2.5">
                {client.activities.map((entry) => (
                  <li key={entry.id} className="text-sm">
                    <p className="text-slate-700">{entry.message}</p>
                    <p className="text-xs text-slate-400">
                      {formatDateTime(entry.createdAt)}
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
