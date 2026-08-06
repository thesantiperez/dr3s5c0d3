import type { SVGProps } from "react";

/**
 * Status icons. Every state has a distinct SHAPE as well as a colour, so the
 * meaning survives a glance, a small screen, and colour-blindness.
 *
 *   ✓ filled green circle   done / received / approved
 *   ✗ filled red circle     missing / rejected / blocked
 *   ◷ amber ring            waiting / requested / in progress
 *   – grey ring             not applicable / skipped
 */

type IconProps = SVGProps<SVGSVGElement> & { size?: number };

function Svg({ size = 18, children, ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.25}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      {children}
    </svg>
  );
}

/** Solid green tick — unambiguous "done". */
export function CheckIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      aria-hidden="true"
      {...props}
    >
      <circle cx="12" cy="12" r="10" fill="currentColor" />
      <path
        d="M7.5 12.4l3.1 3.1 6-6.4"
        fill="none"
        stroke="#0b1f12"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Solid red cross — unambiguous "missing". */
export function XIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      aria-hidden="true"
      {...props}
    >
      <circle cx="12" cy="12" r="10" fill="currentColor" />
      <path
        d="M8.4 8.4l7.2 7.2M15.6 8.4l-7.2 7.2"
        fill="none"
        stroke="#2a0b0b"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

/** Hollow ring with a clock hand — "waiting on someone". */
export function WaitingIcon({ size = 18, ...props }: IconProps) {
  return (
    <Svg size={size} {...props}>
      <circle cx="12" cy="12" r="9.25" />
      <path d="M12 7.5V12l3 1.75" />
    </Svg>
  );
}

/** Half-filled ring — "in progress". */
export function InProgressIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      aria-hidden="true"
      {...props}
    >
      <circle
        cx="12"
        cy="12"
        r="9.25"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.25"
      />
      <path d="M12 2.75a9.25 9.25 0 010 18.5z" fill="currentColor" />
    </svg>
  );
}

/** Empty ring — "not started". */
export function PendingIcon({ size = 18, ...props }: IconProps) {
  return (
    <Svg size={size} strokeWidth={2} {...props}>
      <circle cx="12" cy="12" r="9.25" strokeDasharray="3 3" />
    </Svg>
  );
}

/** Dash in a ring — "not applicable". */
export function NotApplicableIcon({ size = 18, ...props }: IconProps) {
  return (
    <Svg size={size} strokeWidth={2} {...props}>
      <circle cx="12" cy="12" r="9.25" />
      <path d="M8 12h8" />
    </Svg>
  );
}

/** Triangle warning — blocked, needs a decision. */
export function BlockedIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      aria-hidden="true"
      {...props}
    >
      <path
        d="M12 3.2l9.3 16.1H2.7z"
        fill="currentColor"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d="M12 9.4v4.4M12 16.6v.05"
        stroke="#2a0b0b"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function AlertIcon({ size = 18, ...props }: IconProps) {
  return (
    <Svg size={size} {...props}>
      <circle cx="12" cy="12" r="9.25" />
      <path d="M12 7.75v4.75M12 16.1v.05" />
    </Svg>
  );
}

export function ClockIcon({ size = 16, ...props }: IconProps) {
  return (
    <Svg size={size} strokeWidth={2} {...props}>
      <circle cx="12" cy="12" r="9.25" />
      <path d="M12 7.5V12l3 1.75" />
    </Svg>
  );
}

export function ChevronRightIcon({ size = 16, ...props }: IconProps) {
  return (
    <Svg size={size} {...props}>
      <path d="M9 5l7 7-7 7" />
    </Svg>
  );
}

export function DocumentIcon({ size = 16, ...props }: IconProps) {
  return (
    <Svg size={size} strokeWidth={2} {...props}>
      <path d="M14 3v5h5" />
      <path d="M19 8v11a2 2 0 01-2 2H7a2 2 0 01-2-2V5a2 2 0 012-2h7z" />
    </Svg>
  );
}

export function StepsIcon({ size = 16, ...props }: IconProps) {
  return (
    <Svg size={size} strokeWidth={2} {...props}>
      <path d="M4 18h4v-4h4v-4h4V6h4" />
    </Svg>
  );
}
