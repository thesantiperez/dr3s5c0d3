import Link from "next/link";

import { db } from "@/lib/db";
import { PRIORITY_META, TASK_STATUS_META } from "@/lib/constants";
import { daysUntil, formatDate, fullName, relativeDays } from "@/lib/format";
import { Badge, Card, EmptyState, PageHeader } from "@/components/ui";
import { TaskCheckbox } from "@/components/task-widgets";
import { DeleteTaskButton, NewTaskForm } from "@/components/task-form";
import type { Prisma } from "@/generated/prisma/client";

export const dynamic = "force-dynamic";

type TaskFilter = "open" | "overdue" | "today" | "week" | "done" | "all";

const FILTERS: { value: TaskFilter; label: string }[] = [
  { value: "open", label: "Open" },
  { value: "overdue", label: "Overdue" },
  { value: "today", label: "Due today" },
  { value: "week", label: "Next 7 days" },
  { value: "done", label: "Completed" },
  { value: "all", label: "All" },
];

function buildWhere(filter: TaskFilter, loanId?: string): Prisma.TaskWhereInput {
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const endOfToday = new Date(startOfToday);
  endOfToday.setDate(endOfToday.getDate() + 1);
  const inSevenDays = new Date(startOfToday);
  inSevenDays.setDate(inSevenDays.getDate() + 7);

  const open: Prisma.TaskWhereInput = {
    status: { in: ["OPEN", "IN_PROGRESS"] },
  };
  const scope = loanId ? { loanId } : {};

  switch (filter) {
    case "overdue":
      return { ...scope, ...open, dueDate: { lt: startOfToday } };
    case "today":
      return { ...scope, ...open, dueDate: { gte: startOfToday, lt: endOfToday } };
    case "week":
      return { ...scope, ...open, dueDate: { gte: startOfToday, lt: inSevenDays } };
    case "done":
      return { ...scope, status: "DONE" };
    case "all":
      return scope;
    default:
      return { ...scope, ...open };
  }
}

export default async function TasksPage({
  searchParams,
}: {
  searchParams: Promise<{ filter?: string; loanId?: string }>;
}) {
  const { filter: rawFilter, loanId } = await searchParams;
  const filter = (FILTERS.find((f) => f.value === rawFilter)?.value ?? "open") as TaskFilter;

  const [tasks, loans, clients, officers] = await Promise.all([
    db.task.findMany({
      where: buildWhere(filter, loanId),
      orderBy: [{ status: "asc" }, { dueDate: "asc" }, { createdAt: "desc" }],
      include: {
        loan: { select: { id: true, loanNumber: true } },
        client: { select: { id: true, firstName: true, lastName: true } },
        assignee: { select: { id: true, name: true } },
      },
    }),
    db.loan.findMany({
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        loanNumber: true,
        client: { select: { firstName: true, lastName: true } },
      },
    }),
    db.client.findMany({
      orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
      select: { id: true, firstName: true, lastName: true },
    }),
    db.user.findMany({
      where: { active: true },
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
  ]);

  const scopedLoan = loanId ? loans.find((loan) => loan.id === loanId) : undefined;

  return (
    <>
      <PageHeader
        title="Tasks"
        subtitle={
          scopedLoan
            ? `Scoped to ${scopedLoan.loanNumber} — ${fullName(scopedLoan.client)}`
            : `${tasks.length} ${tasks.length === 1 ? "task" : "tasks"}`
        }
        actions={
          scopedLoan ? (
            <Link href={`/loans/${scopedLoan.id}`} className="btn-secondary">
              Back to loan
            </Link>
          ) : null
        }
      />

      <Card className="mb-4" bodyClassName="p-4">
        <div className="flex flex-wrap items-center gap-1.5">
          {FILTERS.map((option) => {
            const params = new URLSearchParams();
            params.set("filter", option.value);
            if (loanId) params.set("loanId", loanId);
            return (
              <Link
                key={option.value}
                href={`/tasks?${params.toString()}`}
                className={`rounded-full px-3 py-1 text-xs font-medium ring-1 ring-inset transition ${
                  filter === option.value
                    ? "bg-accent-500 text-white ring-accent-500"
                    : "bg-base-850 text-base-300 ring-base-600 hover:bg-base-800/60"
                }`}
              >
                {option.label}
              </Link>
            );
          })}
        </div>
      </Card>

      <div className="mb-4">
        <NewTaskForm
          defaultLoanId={loanId}
          loans={loans.map((loan) => ({
            value: loan.id,
            label: `${loan.loanNumber} — ${fullName(loan.client)}`,
          }))}
          clients={clients.map((client) => ({
            value: client.id,
            label: fullName(client),
          }))}
          officers={officers.map((officer) => ({
            value: officer.id,
            label: officer.name,
          }))}
        />
      </div>

      {tasks.length === 0 ? (
        <EmptyState
          title="Nothing here"
          description={
            filter === "open"
              ? "No open tasks — you are caught up."
              : "No tasks match this filter."
          }
        />
      ) : (
        <Card bodyClassName="p-0">
          <ul className="divide-y divide-base-800">
            {tasks.map((task) => {
              const days = daysUntil(task.dueDate);
              const overdue = task.status !== "DONE" && days !== null && days < 0;

              return (
                <li key={task.id} className="group flex items-start gap-3 px-5 py-3.5">
                  <TaskCheckbox taskId={task.id} status={task.status} overdue={overdue} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`text-sm font-medium ${
                          task.status === "DONE"
                            ? "text-base-500 line-through"
                            : "text-base-50"
                        }`}
                      >
                        {task.title}
                      </span>
                      {task.priority !== "NORMAL" ? (
                        <Badge tone={PRIORITY_META[task.priority].tone}>
                          {PRIORITY_META[task.priority].label}
                        </Badge>
                      ) : null}
                      {task.status !== "OPEN" ? (
                        <Badge tone={TASK_STATUS_META[task.status].tone}>
                          {TASK_STATUS_META[task.status].label}
                        </Badge>
                      ) : null}
                    </div>

                    {task.description ? (
                      <p className="mt-0.5 text-xs text-base-400">{task.description}</p>
                    ) : null}

                    <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-base-400">
                      {task.dueDate ? (
                        <span className={overdue ? "font-medium text-stop-400" : ""}>
                          Due {formatDate(task.dueDate)}
                          {task.status !== "DONE" ? ` (${relativeDays(task.dueDate)})` : ""}
                        </span>
                      ) : (
                        <span>No due date</span>
                      )}
                      {task.loan ? (
                        <>
                          <span>·</span>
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
                          <span>·</span>
                          <Link
                            href={`/clients/${task.client.id}`}
                            className="text-accent-400 hover:underline"
                          >
                            {fullName(task.client)}
                          </Link>
                        </>
                      ) : null}
                      {task.assignee ? (
                        <>
                          <span>·</span>
                          <span>{task.assignee.name}</span>
                        </>
                      ) : null}
                    </div>
                  </div>

                  <span className="opacity-0 transition group-hover:opacity-100">
                    <DeleteTaskButton taskId={task.id} />
                  </span>
                </li>
              );
            })}
          </ul>
        </Card>
      )}
    </>
  );
}
