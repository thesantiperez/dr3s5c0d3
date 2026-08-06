"use client";

import { useTransition } from "react";

import { setTaskStatus } from "@/lib/actions/workspace";
import { StatusIcon } from "@/components/status";
import type { TaskStatus } from "@/generated/prisma/enums";

/**
 * Tick a task off from any list it appears in. Uses the same green ✓ / grey ○
 * language as loan steps and documents so one glance reads the same everywhere.
 */
export function TaskCheckbox({
  taskId,
  status,
  overdue = false,
}: {
  taskId: string;
  status: TaskStatus;
  /** Draws the empty state in red instead of grey. */
  overdue?: boolean;
}) {
  const [pending, startTransition] = useTransition();
  const done = status === "DONE";

  return (
    <button
      type="button"
      aria-label={done ? "Mark task not done" : "Mark task complete"}
      title={done ? "Mark task not done" : "Mark task complete"}
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          await setTaskStatus(taskId, done ? "OPEN" : "DONE");
        })
      }
      className={`-m-1 mt-0 shrink-0 rounded-full p-1 transition hover:scale-110 hover:bg-base-800 focus:ring-2 focus:ring-accent-500 focus:outline-none disabled:opacity-50 ${
        pending ? "animate-pulse" : ""
      }`}
    >
      <StatusIcon
        kind={done ? "done" : overdue ? "missing" : "idle"}
        size={20}
      />
    </button>
  );
}
