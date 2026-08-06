import { CheckIcon } from "@/components/icons";
import { StatusIcon } from "@/components/status";
import { daysUntil, formatDate } from "@/lib/format";
import { DOCUMENT_CATEGORY_LABELS, LOAN_STAGE_META } from "@/lib/constants";
import type {
  DocumentCategory,
  DocumentStatus,
  LoanStage,
  MilestoneStatus,
} from "@/generated/prisma/enums";

/**
 * "What is stopping this loan closing" — the single panel to look at when you
 * open a file. Pulls every outstanding item into one list so nothing has to be
 * hunted for across three checklists.
 */

type Milestone = {
  id: string;
  name: string;
  stage: LoanStage;
  status: MilestoneStatus;
  required: boolean;
  dueDate: Date | null;
};

type Document = {
  id: string;
  name: string;
  category: DocumentCategory;
  status: DocumentStatus;
  required: boolean;
  dueDate: Date | null;
};

type Task = {
  id: string;
  title: string;
  status: string;
  dueDate: Date | null;
};

export function BlockersPanel({
  stage,
  milestones,
  documents,
  tasks,
  rateLockExpiresAt,
  targetCloseDate,
}: {
  stage: LoanStage;
  milestones: Milestone[];
  documents: Document[];
  tasks: Task[];
  rateLockExpiresAt: Date | null;
  targetCloseDate: Date | null;
}) {
  // Steps that belong to the current stage or anything already passed — those
  // are the ones actually holding the file up right now.
  const stageIndex = Object.keys(LOAN_STAGE_META).indexOf(stage);
  const stageOrder = Object.keys(LOAN_STAGE_META) as LoanStage[];

  const blockedSteps = milestones.filter((m) => m.status === "BLOCKED");
  const dueSteps = milestones.filter(
    (m) =>
      m.required &&
      m.status !== "COMPLETE" &&
      m.status !== "NOT_APPLICABLE" &&
      m.status !== "BLOCKED" &&
      stageOrder.indexOf(m.stage) <= stageIndex,
  );

  const missingDocs = documents.filter(
    (d) => d.required && (d.status === "NEEDED" || d.status === "REJECTED"),
  );
  const chasingDocs = documents.filter((d) => d.required && d.status === "REQUESTED");

  const openTasks = tasks.filter((t) => t.status === "OPEN" || t.status === "IN_PROGRESS");
  const overdueTasks = openTasks.filter((t) => (daysUntil(t.dueDate) ?? 1) < 0);

  const lockDays = daysUntil(rateLockExpiresAt);
  const lockUrgent = lockDays !== null && lockDays <= 10;

  const closeDays = daysUntil(targetCloseDate);

  const totalBlocking =
    blockedSteps.length + dueSteps.length + missingDocs.length + overdueTasks.length;

  if (totalBlocking === 0 && chasingDocs.length === 0 && !lockUrgent) {
    return (
      <section className="card border-go-500/40 bg-go-500/5 p-5">
        <div className="flex items-center gap-3">
          <span className="text-go-400">
            <CheckIcon size={26} />
          </span>
          <div>
            <h2 className="text-sm font-semibold text-go-400">Nothing outstanding</h2>
            <p className="mt-0.5 text-xs text-base-300">
              Every required step and document for this stage is done.
            </p>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      className={`card p-0 ${
        totalBlocking > 0 ? "border-stop-500/40" : "border-wait-500/40"
      }`}
    >
      <header className="flex items-center justify-between gap-3 border-b border-base-700/80 px-5 py-3.5">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-base-50">
          <StatusIcon kind={totalBlocking > 0 ? "missing" : "waiting"} size={18} />
          What&apos;s missing
        </h2>
        {totalBlocking > 0 ? (
          <span className="rounded-full bg-stop-500/15 px-2 py-0.5 text-xs font-semibold text-stop-400 ring-1 ring-stop-500/40 ring-inset">
            {totalBlocking} blocking
          </span>
        ) : null}
      </header>

      <div className="divide-y divide-base-800">
        <BlockerGroup
          kind="missing"
          title="Documents not received"
          items={missingDocs.map((doc) => ({
            id: doc.id,
            label: doc.name,
            meta: DOCUMENT_CATEGORY_LABELS[doc.category],
          }))}
        />
        <BlockerGroup
          kind="missing"
          title="Steps blocked"
          items={blockedSteps.map((step) => ({
            id: step.id,
            label: step.name,
            meta: LOAN_STAGE_META[step.stage].label,
          }))}
        />
        <BlockerGroup
          kind="idle"
          title="Steps still to do at this stage"
          items={dueSteps.map((step) => ({
            id: step.id,
            label: step.name,
            meta: LOAN_STAGE_META[step.stage].label,
          }))}
        />
        <BlockerGroup
          kind="waiting"
          title="Documents requested, not back yet"
          items={chasingDocs.map((doc) => ({
            id: doc.id,
            label: doc.name,
            meta: doc.dueDate ? `due ${formatDate(doc.dueDate)}` : "no due date",
          }))}
        />
        <BlockerGroup
          kind="missing"
          title="Overdue tasks"
          items={overdueTasks.map((task) => ({
            id: task.id,
            label: task.title,
            meta: `due ${formatDate(task.dueDate)}`,
          }))}
        />

        {lockUrgent ? (
          <div className="flex items-center gap-3 px-5 py-3">
            <StatusIcon kind="waiting" size={18} />
            <div>
              <p className="text-sm font-medium text-wait-400">
                Rate lock expires in {lockDays} {lockDays === 1 ? "day" : "days"}
              </p>
              <p className="text-xs text-base-400">
                {formatDate(rateLockExpiresAt)}
                {closeDays !== null && lockDays !== null && closeDays > lockDays
                  ? " — before the target close date. Extend or re-lock."
                  : ""}
              </p>
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
}

function BlockerGroup({
  title,
  items,
  kind,
}: {
  title: string;
  items: { id: string; label: string; meta?: string }[];
  kind: "missing" | "waiting" | "idle";
}) {
  if (items.length === 0) return null;

  const MAX = 6;
  const shown = items.slice(0, MAX);
  const rest = items.length - shown.length;

  return (
    <div className="px-5 py-3">
      <p className="mb-2 text-xs font-semibold tracking-wide text-base-400 uppercase">
        {title} ({items.length})
      </p>
      <ul className="space-y-1.5">
        {shown.map((item) => (
          <li key={item.id} className="flex items-start gap-2.5">
            <StatusIcon kind={kind} size={16} className="mt-0.5" />
            <span className="text-sm text-base-100">
              {item.label}
              {item.meta ? (
                <span className="ml-1.5 text-xs text-base-500">· {item.meta}</span>
              ) : null}
            </span>
          </li>
        ))}
      </ul>
      {rest > 0 ? (
        <p className="mt-1.5 pl-6 text-xs text-base-500">+ {rest} more</p>
      ) : null}
    </div>
  );
}

/** Compact "N missing" chip used on list and board views. */
export function MissingChip({ count }: { count: number }) {
  if (count === 0) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-go-500/15 px-2 py-0.5 text-xs font-medium text-go-400 ring-1 ring-go-500/40 ring-inset">
        <CheckIcon size={12} />
        All in
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-stop-500/15 px-2 py-0.5 text-xs font-medium text-stop-400 ring-1 ring-stop-500/40 ring-inset">
      <StatusIcon kind="missing" size={12} />
      {count} missing
    </span>
  );
}
