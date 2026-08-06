import {
  BlockedIcon,
  CheckIcon,
  InProgressIcon,
  NotApplicableIcon,
  PendingIcon,
  WaitingIcon,
  XIcon,
} from "@/components/icons";
import type { DocumentStatus, MilestoneStatus } from "@/generated/prisma/enums";

/**
 * One place that decides how a status looks. Every state pairs a distinct
 * shape with a distinct colour, so nothing depends on colour alone.
 */

export type StatusKind = "done" | "missing" | "waiting" | "progress" | "idle" | "na";

const KIND_STYLE: Record<
  StatusKind,
  { className: string; Icon: typeof CheckIcon; label: string; rowClass: string }
> = {
  done: {
    className: "text-go-400",
    Icon: CheckIcon,
    label: "Done",
    rowClass: "row-go",
  },
  missing: {
    className: "text-stop-500",
    Icon: XIcon,
    label: "Missing",
    rowClass: "row-stop",
  },
  waiting: {
    className: "text-wait-400",
    Icon: WaitingIcon,
    label: "Waiting",
    rowClass: "row-wait",
  },
  progress: {
    className: "text-info-400",
    Icon: InProgressIcon,
    label: "In progress",
    rowClass: "row-wait",
  },
  idle: {
    className: "text-base-500",
    Icon: PendingIcon,
    label: "Not started",
    rowClass: "row-idle",
  },
  na: {
    className: "text-base-600",
    Icon: NotApplicableIcon,
    label: "N/A",
    rowClass: "row-idle",
  },
};

export function milestoneKind(status: MilestoneStatus): StatusKind {
  switch (status) {
    case "COMPLETE":
      return "done";
    case "IN_PROGRESS":
      return "progress";
    case "BLOCKED":
      return "missing";
    case "NOT_APPLICABLE":
      return "na";
    default:
      return "idle";
  }
}

export function documentKind(status: DocumentStatus): StatusKind {
  switch (status) {
    case "APPROVED":
    case "RECEIVED":
      return "done";
    case "IN_REVIEW":
      return "progress";
    case "REQUESTED":
      return "waiting";
    case "WAIVED":
      return "na";
    default:
      // NEEDED and REJECTED both mean "we do not have this".
      return "missing";
  }
}

export function rowClassFor(kind: StatusKind) {
  return KIND_STYLE[kind].rowClass;
}

/** The icon on its own. */
export function StatusIcon({
  kind,
  size = 18,
  className = "",
}: {
  kind: StatusKind;
  size?: number;
  className?: string;
}) {
  const { className: toneClass, Icon, label } = KIND_STYLE[kind];
  return (
    <span
      role="img"
      aria-label={label}
      className={`inline-flex shrink-0 ${toneClass} ${className}`}
    >
      <Icon size={size} />
    </span>
  );
}

/** Blocked-specific marker used by the blockers panel. */
export function BlockedMarker({ size = 18 }: { size?: number }) {
  return (
    <span role="img" aria-label="Blocked" className="inline-flex shrink-0 text-stop-500">
      <BlockedIcon size={size} />
    </span>
  );
}

/**
 * A count rendered as "7 / 12" with a coloured bar underneath — the fastest
 * read of "how much of this is done".
 */
export function CountMeter({
  done,
  total,
  label,
  tone,
}: {
  done: number;
  total: number;
  label: string;
  tone?: "go" | "stop" | "wait";
}) {
  const pct = total > 0 ? Math.round((done / total) * 100) : 0;
  const complete = total > 0 && done === total;

  const resolved = tone ?? (complete ? "go" : pct >= 60 ? "wait" : "stop");
  const barClass = {
    go: "bg-go-500",
    wait: "bg-wait-500",
    stop: "bg-stop-500",
  }[resolved];
  const textClass = {
    go: "text-go-400",
    wait: "text-wait-400",
    stop: "text-stop-400",
  }[resolved];

  return (
    <div>
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-xs font-medium tracking-wide text-base-400 uppercase">
          {label}
        </span>
        <span className={`text-sm font-semibold tabular-nums ${textClass}`}>
          {done}
          <span className="text-base-500">/{total}</span>
        </span>
      </div>
      <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-base-800">
        <div
          className={`h-full rounded-full transition-all ${barClass}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
