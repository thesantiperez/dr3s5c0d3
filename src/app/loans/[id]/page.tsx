import Link from "next/link";
import { notFound } from "next/navigation";

import { db } from "@/lib/db";
import {
  DOCUMENT_CATEGORY_LABELS,
  DOCUMENT_CATEGORY_ORDER,
  DOCUMENT_STATUS_META,
  LOAN_PROGRAM_LABELS,
  LOAN_STAGE_META,
  LOAN_STAGE_ORDER,
  LOAN_TYPE_META,
  MILESTONE_STATUS_META,
  OCCUPANCY_LABELS,
  OUTSTANDING_DOCUMENT_STATUSES,
  PRIORITY_META,
  PROPERTY_TYPE_LABELS,
} from "@/lib/constants";
import {
  calculateLtv,
  calculateMonthlyPayment,
  formatAddress,
  formatCurrency,
  formatDate,
  formatDateTime,
  formatPercent,
  formatPhone,
  fullName,
  relativeDays,
  toDateInputValue,
  toNumber,
} from "@/lib/format";
import { Badge, Card, DetailRow, EmptyState, PageHeader } from "@/components/ui";
import {
  DocumentStatusPicker,
  DocumentToggle,
  LoanStatusPicker,
  MilestoneStatusPicker,
  MilestoneToggle,
  StageMover,
} from "@/components/loan-widgets";
import { BlockersPanel } from "@/components/blockers";
import {
  CountMeter,
  StatusIcon,
  documentKind,
  milestoneKind,
  rowClassFor,
} from "@/components/status";
import { CheckIcon } from "@/components/icons";
import {
  AddDocumentForm,
  AddMilestoneForm,
  AddNoteForm,
  DeleteDocumentButton,
  DeleteMilestoneButton,
  DocumentDetailsEditor,
  MilestoneNotes,
  NoteActions,
  SyncChecklistsButton,
} from "@/components/loan-detail-widgets";
import { TaskCheckbox } from "@/components/task-widgets";
import type { DocumentCategory, LoanStage } from "@/generated/prisma/enums";

export const dynamic = "force-dynamic";

export default async function LoanDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const loan = await db.loan.findUnique({
    where: { id },
    include: {
      client: true,
      coBorrower: true,
      loanOfficer: { select: { id: true, name: true, email: true } },
      referralPartner: { select: { id: true, name: true, company: true } },
      milestones: { orderBy: { position: "asc" } },
      documents: { orderBy: [{ status: "asc" }, { name: "asc" }] },
      notes: { orderBy: [{ pinned: "desc" }, { createdAt: "desc" }] },
      tasks: { orderBy: [{ status: "asc" }, { dueDate: "asc" }] },
      activities: { orderBy: { createdAt: "desc" }, take: 25 },
    },
  });

  if (!loan) notFound();

  const ltv = calculateLtv(loan);
  const payment =
    toNumber(loan.monthlyPayment) ??
    calculateMonthlyPayment(loan.loanAmount, loan.interestRate, loan.termMonths);

  const requiredMilestones = loan.milestones.filter((m) => m.required);
  const completedMilestones = requiredMilestones.filter((m) => m.status === "COMPLETE");

  const requiredDocs = loan.documents.filter((doc) => doc.required);
  const receivedDocs = requiredDocs.filter(
    (doc) => !OUTSTANDING_DOCUMENT_STATUSES.includes(doc.status),
  );

  const openTasks = loan.tasks.filter(
    (task) => task.status === "OPEN" || task.status === "IN_PROGRESS",
  );

  // Group the steps by stage so the checklist reads as a timeline.
  const milestonesByStage = new Map<LoanStage, typeof loan.milestones>();
  for (const milestone of loan.milestones) {
    const bucket = milestonesByStage.get(milestone.stage) ?? [];
    bucket.push(milestone);
    milestonesByStage.set(milestone.stage, bucket);
  }

  const documentsByCategory = new Map<DocumentCategory, typeof loan.documents>();
  for (const doc of loan.documents) {
    const bucket = documentsByCategory.get(doc.category) ?? [];
    bucket.push(doc);
    documentsByCategory.set(doc.category, bucket);
  }

  const currentStageIndex = LOAN_STAGE_ORDER.indexOf(loan.stage);

  return (
    <>
      <PageHeader
        title={fullName(loan.client)}
        subtitle={
          <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="font-medium text-base-200">{loan.loanNumber}</span>
            <span>·</span>
            <span>{LOAN_TYPE_META[loan.loanType].label}</span>
            <span>·</span>
            <span>{LOAN_PROGRAM_LABELS[loan.loanProgram]}</span>
            {loan.priority !== "NORMAL" ? (
              <Badge tone={PRIORITY_META[loan.priority].tone}>
                {PRIORITY_META[loan.priority].label} priority
              </Badge>
            ) : null}
          </span>
        }
        actions={
          <>
            <LoanStatusPicker loanId={loan.id} status={loan.status} />
            <Link href={`/loans/${loan.id}/edit`} className="btn-secondary">
              Edit loan
            </Link>
          </>
        }
      />

      {/* Stage rail — filled green behind you, pink where you are */}
      <Card className="mb-6" bodyClassName="p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="min-w-0 flex-1 overflow-x-auto no-scrollbar">
            <ol className="flex items-center">
              {LOAN_STAGE_ORDER.map((s, index) => {
                const passed = index < currentStageIndex;
                const current = index === currentStageIndex;

                return (
                  <li key={s} className="flex shrink-0 items-center">
                    <div className="flex w-[4.75rem] flex-col items-center gap-1.5">
                      {passed ? (
                        <span className="text-go-400">
                          <CheckIcon size={22} />
                        </span>
                      ) : current ? (
                        <span className="flex h-[22px] w-[22px] items-center justify-center rounded-full bg-accent-500 ring-4 ring-accent-500/25">
                          <span className="h-2 w-2 rounded-full bg-white" />
                        </span>
                      ) : (
                        <span className="flex h-[22px] w-[22px] items-center justify-center">
                          <span className="h-2.5 w-2.5 rounded-full bg-base-700" />
                        </span>
                      )}
                      <span
                        className={`text-center text-[10px] leading-tight ${
                          current
                            ? "font-semibold text-accent-300"
                            : passed
                              ? "text-base-300"
                              : "text-base-500"
                        }`}
                      >
                        {LOAN_STAGE_META[s].label}
                      </span>
                    </div>
                    {index < LOAN_STAGE_ORDER.length - 1 ? (
                      <span
                        className={`-mt-5 h-1 w-5 rounded-full ${
                          index < currentStageIndex ? "bg-go-500" : "bg-base-700"
                        }`}
                      />
                    ) : null}
                  </li>
                );
              })}
            </ol>
          </div>
          <div className="w-48 shrink-0">
            <StageMover loanId={loan.id} stage={loan.stage} />
          </div>
        </div>
      </Card>

      <div className="mb-6">
        <BlockersPanel
          stage={loan.stage}
          milestones={loan.milestones}
          documents={loan.documents}
          tasks={loan.tasks}
          rateLockExpiresAt={loan.rateLockExpiresAt}
          targetCloseDate={loan.targetCloseDate}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card bodyClassName="p-4">
          <div className="text-xs font-medium tracking-wide text-base-400 uppercase">
            Loan amount
          </div>
          <div className="mt-1 text-2xl font-semibold text-base-50">
            {formatCurrency(loan.loanAmount)}
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-base-400">
            {formatPercent(loan.interestRate)} ·{" "}
            {loan.termMonths ? `${Math.round(loan.termMonths / 12)} yr` : "—"}
            {loan.rateLocked ? <Badge tone="emerald">Locked</Badge> : null}
          </div>
        </Card>
        <Card bodyClassName="p-4">
          <div className="text-xs font-medium tracking-wide text-base-400 uppercase">
            Monthly P&amp;I
          </div>
          <div className="mt-1 text-2xl font-semibold text-base-50">
            {payment !== null ? formatCurrency(payment) : "—"}
          </div>
          <div className="mt-1 text-xs text-base-400">
            LTV {ltv !== null ? `${ltv.toFixed(1)}%` : "—"}
          </div>
        </Card>
        <Card bodyClassName="p-4">
          <CountMeter
            label="Steps complete"
            done={completedMilestones.length}
            total={requiredMilestones.length}
          />
          <p className="mt-2 text-xs text-base-400">
            {requiredMilestones.length - completedMilestones.length} left to close
          </p>
        </Card>
        <Card bodyClassName="p-4">
          <CountMeter
            label="Documents in"
            done={receivedDocs.length}
            total={requiredDocs.length}
          />
          <p className="mt-2 text-xs text-base-400">
            {requiredDocs.length - receivedDocs.length} still outstanding
          </p>
        </Card>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {/* Steps to close */}
          <Card
            title={
              <span className="flex items-center gap-2">
                Steps to close
                <span className="text-xs font-normal text-base-400">
                  {completedMilestones.length}/{requiredMilestones.length}
                </span>
              </span>
            }
            actions={<SyncChecklistsButton loanId={loan.id} />}
            bodyClassName="p-0"
          >
            {loan.milestones.length === 0 ? (
              <div className="p-5">
                <EmptyState
                  title="No steps yet"
                  description="Sync the standard checklist from the template, or add steps by hand."
                />
              </div>
            ) : (
              <div>
                {LOAN_STAGE_ORDER.filter((s) => milestonesByStage.has(s)).map((s) => {
                  const items = milestonesByStage.get(s) ?? [];
                  const done = items.filter((m) => m.status === "COMPLETE").length;
                  const allDone = done === items.length;

                  return (
                    <div key={s} className="border-b border-base-800 last:border-0">
                      <div className="flex items-center justify-between gap-2 bg-base-900/70 px-5 py-2">
                        <span className="flex items-center gap-2">
                          {allDone ? (
                            <span className="text-go-400">
                              <CheckIcon size={14} />
                            </span>
                          ) : null}
                          <Badge tone={LOAN_STAGE_META[s].tone}>
                            {LOAN_STAGE_META[s].label}
                          </Badge>
                        </span>
                        <span
                          className={`text-xs font-semibold tabular-nums ${
                            allDone ? "text-go-400" : "text-base-400"
                          }`}
                        >
                          {done}/{items.length}
                        </span>
                      </div>
                      <ul>
                        {items.map((milestone, i) => (
                          <li
                            key={milestone.id}
                            className={`group relative flex items-start gap-3 py-2.5 pr-5 pl-5 transition hover:bg-base-800/40 ${rowClassFor(
                              milestoneKind(milestone.status),
                            )}`}
                          >
                            {/* rail connecting one step to the next */}
                            {i < items.length - 1 ? (
                              <span
                                aria-hidden
                                className={`absolute top-9 left-[2.05rem] h-[calc(100%-1.15rem)] w-px ${
                                  milestone.status === "COMPLETE"
                                    ? "bg-go-500/50"
                                    : "bg-base-700"
                                }`}
                              />
                            ) : null}

                            <span className="relative z-10 mt-0.5">
                              <MilestoneToggle
                                milestoneId={milestone.id}
                                status={milestone.status}
                              />
                            </span>

                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span
                                  className={`text-sm ${
                                    milestone.status === "COMPLETE"
                                      ? "text-base-500 line-through"
                                      : milestone.status === "BLOCKED"
                                        ? "font-medium text-stop-400"
                                        : "text-base-50"
                                  }`}
                                >
                                  {milestone.name}
                                </span>
                                {!milestone.required ? (
                                  <span className="text-[10px] text-base-500 uppercase">
                                    optional
                                  </span>
                                ) : null}
                              </div>
                              {milestone.description ? (
                                <p className="mt-0.5 text-xs text-base-400">
                                  {milestone.description}
                                </p>
                              ) : null}
                              <MilestoneNotes
                                milestoneId={milestone.id}
                                notes={milestone.notes}
                              />
                              {milestone.completedAt ? (
                                <p className="mt-1 text-xs text-base-500">
                                  Completed {formatDate(milestone.completedAt)}
                                </p>
                              ) : milestone.dueDate ? (
                                <p className="mt-1 text-xs text-base-400">
                                  Due {formatDate(milestone.dueDate)}
                                </p>
                              ) : null}
                            </div>

                            <div className="flex shrink-0 flex-col items-end gap-1.5">
                              <MilestoneStatusPicker
                                milestoneId={milestone.id}
                                status={milestone.status}
                              />
                              <span className="hidden group-hover:block">
                                <DeleteMilestoneButton milestoneId={milestone.id} />
                              </span>
                            </div>
                          </li>
                        ))}
                      </ul>
                    </div>
                  );
                })}
              </div>
            )}
            <div className="border-t border-base-700/80 p-5">
              <AddMilestoneForm loanId={loan.id} />
            </div>
          </Card>

          {/* Documents */}
          <Card
            title={
              <span className="flex items-center gap-2">
                Documents
                <span className="text-xs font-normal text-base-400">
                  {receivedDocs.length}/{requiredDocs.length} in
                </span>
              </span>
            }
            bodyClassName="p-0"
          >
            {loan.documents.length === 0 ? (
              <div className="p-5">
                <EmptyState
                  title="No documents on the checklist"
                  description="Add the documents this file needs, or sync the standard list from the template."
                />
              </div>
            ) : (
              <div>
                {DOCUMENT_CATEGORY_ORDER.filter((category) =>
                  documentsByCategory.has(category),
                ).map((category) => {
                  const items = documentsByCategory.get(category) ?? [];
                  const outstanding = items.filter(
                    (doc) =>
                      doc.required && OUTSTANDING_DOCUMENT_STATUSES.includes(doc.status),
                  ).length;

                  return (
                    <div key={category} className="border-b border-base-800 last:border-0">
                      <div className="flex items-center justify-between bg-base-900/70 px-5 py-2">
                        <span className="text-xs font-semibold tracking-wide text-base-300 uppercase">
                          {DOCUMENT_CATEGORY_LABELS[category]}
                        </span>
                        {outstanding > 0 ? (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-stop-400">
                            <StatusIcon kind="missing" size={13} />
                            {outstanding} missing
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-go-400">
                            <CheckIcon size={13} />
                            All in
                          </span>
                        )}
                      </div>
                      <ul>
                        {items.map((doc) => (
                          <li
                            key={doc.id}
                            className={`group px-5 py-2.5 transition hover:bg-base-800/40 ${rowClassFor(
                              documentKind(doc.status),
                            )}`}
                          >
                            <div className="flex flex-wrap items-start justify-between gap-3">
                              <div className="flex min-w-0 flex-1 items-start gap-3">
                                <span className="mt-0.5">
                                  <DocumentToggle documentId={doc.id} status={doc.status} />
                                </span>
                                <div className="min-w-0">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span
                                      className={`text-sm ${
                                        documentKind(doc.status) === "done"
                                          ? "text-base-400 line-through"
                                          : "text-base-50"
                                      }`}
                                    >
                                      {doc.name}
                                    </span>
                                    {!doc.required ? (
                                      <span className="text-[10px] text-base-500 uppercase">
                                        optional
                                      </span>
                                    ) : null}
                                    {doc.fileUrl ? (
                                      <a
                                        href={doc.fileUrl}
                                        target="_blank"
                                        rel="noreferrer noopener"
                                        className="text-xs text-accent-400 hover:underline"
                                      >
                                        View file
                                      </a>
                                    ) : null}
                                  </div>
                                  <p className="mt-0.5 text-xs text-base-400">
                                    From {doc.source.replace(/_/g, " ").toLowerCase()}
                                    {doc.receivedAt
                                      ? ` · received ${formatDate(doc.receivedAt)}`
                                      : doc.dueDate
                                        ? ` · due ${formatDate(doc.dueDate)}`
                                        : ""}
                                  </p>
                                  {doc.notes ? (
                                    <p className="mt-0.5 text-xs text-base-400 italic">
                                      {doc.notes}
                                    </p>
                                  ) : null}
                                </div>
                              </div>
                              <div className="flex shrink-0 items-center gap-2">
                                <DocumentStatusPicker
                                  documentId={doc.id}
                                  status={doc.status}
                                />
                                <span className="hidden group-hover:block">
                                  <DocumentDetailsEditor
                                    documentId={doc.id}
                                    notes={doc.notes}
                                    fileUrl={doc.fileUrl}
                                    dueDate={toDateInputValue(doc.dueDate)}
                                  />
                                </span>
                                <span className="hidden group-hover:block">
                                  <DeleteDocumentButton documentId={doc.id} />
                                </span>
                              </div>
                            </div>
                          </li>
                        ))}
                      </ul>
                    </div>
                  );
                })}
              </div>
            )}
            <div className="border-t border-base-700/80 p-5">
              <AddDocumentForm loanId={loan.id} />
            </div>
          </Card>

          {/* Notes */}
          <Card title="Updates & notes">
            <AddNoteForm loanId={loan.id} />
            {loan.notes.length > 0 ? (
              <ul className="mt-5 space-y-3 border-t border-base-800 pt-5">
                {loan.notes.map((note) => (
                  <li
                    key={note.id}
                    className={`group rounded-lg p-3 ${
                      note.pinned ? "bg-wait-500/10 ring-1 ring-wait-500/30" : "bg-base-800/60"
                    }`}
                  >
                    <p className="text-sm whitespace-pre-wrap text-base-100">{note.body}</p>
                    <div className="mt-1.5 flex items-center justify-between gap-3">
                      <p className="text-xs text-base-500">
                        {note.author ? `${note.author} · ` : ""}
                        {formatDateTime(note.createdAt)}
                        {note.pinned ? " · pinned" : ""}
                      </p>
                      <span className="hidden group-hover:block">
                        <NoteActions noteId={note.id} pinned={note.pinned} />
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            ) : null}
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          <Card title="Borrower">
            <div className="space-y-3">
              <Link
                href={`/clients/${loan.client.id}`}
                className="text-sm font-medium text-accent-400 hover:underline"
              >
                {fullName(loan.client)}
              </Link>
              <dl className="space-y-2.5">
                <DetailRow label="Email" value={loan.client.email ?? "—"} />
                <DetailRow label="Phone" value={formatPhone(loan.client.phone)} />
                <DetailRow
                  label="Credit score"
                  value={loan.client.creditScore ?? "—"}
                />
                <DetailRow
                  label="Annual income"
                  value={formatCurrency(loan.client.annualIncome)}
                />
                <DetailRow label="Employer" value={loan.client.employer ?? "—"} />
              </dl>
              {loan.coBorrower ? (
                <div className="border-t border-base-800 pt-3">
                  <p className="text-xs font-medium text-base-400">Co-borrower</p>
                  <Link
                    href={`/clients/${loan.coBorrower.id}`}
                    className="text-sm text-accent-400 hover:underline"
                  >
                    {fullName(loan.coBorrower)}
                  </Link>
                </div>
              ) : null}
            </div>
          </Card>

          <Card title="Property & terms">
            <dl className="space-y-2.5">
              <DetailRow
                label="Subject property"
                value={formatAddress({
                  street: loan.propertyStreet,
                  city: loan.propertyCity,
                  state: loan.propertyState,
                  zip: loan.propertyZip,
                })}
              />
              <DetailRow
                label="Property type"
                value={PROPERTY_TYPE_LABELS[loan.propertyType]}
              />
              <DetailRow label="Occupancy" value={OCCUPANCY_LABELS[loan.occupancy]} />
              <DetailRow
                label="Purchase price"
                value={formatCurrency(loan.purchasePrice)}
              />
              <DetailRow
                label="Appraised value"
                value={formatCurrency(loan.appraisedValue)}
              />
              <DetailRow label="Down payment" value={formatCurrency(loan.downPayment)} />
              <DetailRow label="APR" value={formatPercent(loan.apr)} />
              <DetailRow label="Points" value={formatPercent(loan.points, 3)} />
              <DetailRow
                label="Est. closing costs"
                value={formatCurrency(loan.estimatedClosingCosts)}
              />
              <DetailRow
                label="Lender credit"
                value={formatCurrency(loan.lenderCredit)}
              />
            </dl>
          </Card>

          <Card title="Dates & parties">
            <dl className="space-y-2.5">
              <DetailRow
                label="Application"
                value={formatDate(loan.applicationDate)}
              />
              <DetailRow
                label="Target close"
                value={
                  <span>
                    {formatDate(loan.targetCloseDate)}
                    {loan.targetCloseDate ? (
                      <span className="ml-1 text-xs text-base-400">
                        ({relativeDays(loan.targetCloseDate)})
                      </span>
                    ) : null}
                  </span>
                }
              />
              <DetailRow label="Funded" value={formatDate(loan.fundedDate)} />
              <DetailRow
                label="Rate lock expires"
                value={
                  loan.rateLockExpiresAt ? (
                    <span>
                      {formatDate(loan.rateLockExpiresAt)}
                      <span className="ml-1 text-xs text-wait-400">
                        ({relativeDays(loan.rateLockExpiresAt)})
                      </span>
                    </span>
                  ) : (
                    "—"
                  )
                }
              />
              <DetailRow label="Lender" value={loan.lenderName ?? "—"} />
              <DetailRow label="Lender contact" value={loan.lenderContact ?? "—"} />
              <DetailRow label="Lender loan #" value={loan.lenderLoanId ?? "—"} />
              <DetailRow label="Title company" value={loan.titleCompany ?? "—"} />
              <DetailRow label="Escrow #" value={loan.escrowNumber ?? "—"} />
              <DetailRow label="Appraiser" value={loan.appraiserName ?? "—"} />
              <DetailRow
                label="Loan officer"
                value={loan.loanOfficer?.name ?? "Unassigned"}
              />
              <DetailRow
                label="Referral source"
                value={
                  loan.referralPartner ? (
                    <Link
                      href={`/partners/${loan.referralPartner.id}`}
                      className="text-accent-400 hover:underline"
                    >
                      {loan.referralPartner.name}
                    </Link>
                  ) : (
                    "—"
                  )
                }
              />
              {loan.lostReason ? (
                <DetailRow label="Lost reason" value={loan.lostReason} />
              ) : null}
            </dl>
          </Card>

          <Card
            title={`Tasks (${openTasks.length} open)`}
            actions={
              <Link
                href={`/tasks?loanId=${loan.id}`}
                className="text-xs font-medium text-accent-400 hover:underline"
              >
                Manage
              </Link>
            }
          >
            {loan.tasks.length === 0 ? (
              <p className="text-sm text-base-400">No tasks on this file.</p>
            ) : (
              <ul className="space-y-2.5">
                {loan.tasks.map((task) => (
                  <li key={task.id} className="flex items-start gap-2.5">
                    <TaskCheckbox taskId={task.id} status={task.status} />
                    <div className="min-w-0 flex-1">
                      <p
                        className={`text-sm ${
                          task.status === "DONE"
                            ? "text-base-500 line-through"
                            : "text-base-100"
                        }`}
                      >
                        {task.title}
                      </p>
                      {task.dueDate ? (
                        <p className="text-xs text-base-400">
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
            {loan.activities.length === 0 ? (
              <p className="text-sm text-base-400">Nothing recorded yet.</p>
            ) : (
              <ul className="space-y-2.5">
                {loan.activities.map((entry) => (
                  <li key={entry.id} className="text-sm">
                    <p className="text-base-200">{entry.message}</p>
                    <p className="text-xs text-base-500">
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
