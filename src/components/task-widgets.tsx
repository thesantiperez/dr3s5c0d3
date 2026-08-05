"use client";

import { setTaskStatus } from "@/lib/actions/workspace";
import { ToggleCheckbox } from "@/components/form";
import type { TaskStatus } from "@/generated/prisma/enums";

/** Tick a task off from any list it appears in. */
export function TaskCheckbox({
  taskId,
  status,
}: {
  taskId: string;
  status: TaskStatus;
}) {
  return (
    <ToggleCheckbox
      ariaLabel="Mark task complete"
      checked={status === "DONE"}
      onToggle={async (next) => {
        await setTaskStatus(taskId, next ? "DONE" : "OPEN");
      }}
    />
  );
}
