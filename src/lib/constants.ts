import {
  ClientStatus,
  DocumentCategory,
  DocumentStatus,
  LoanProgram,
  LoanStage,
  LoanStatus,
  LoanType,
  MilestoneStatus,
  Occupancy,
  PartnerType,
  Priority,
  PropertyType,
  TaskStatus,
} from "@/generated/prisma/enums";

/** Tailwind class pairs used for the coloured pills throughout the app. */
export type Tone =
  | "slate"
  | "blue"
  | "indigo"
  | "violet"
  | "amber"
  | "orange"
  | "emerald"
  | "red"
  | "cyan";

export const TONE_CLASSES: Record<Tone, string> = {
  slate: "bg-slate-100 text-slate-700 ring-slate-200",
  blue: "bg-blue-50 text-blue-700 ring-blue-200",
  indigo: "bg-indigo-50 text-indigo-700 ring-indigo-200",
  violet: "bg-violet-50 text-violet-700 ring-violet-200",
  amber: "bg-amber-50 text-amber-800 ring-amber-200",
  orange: "bg-orange-50 text-orange-700 ring-orange-200",
  emerald: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  red: "bg-red-50 text-red-700 ring-red-200",
  cyan: "bg-cyan-50 text-cyan-700 ring-cyan-200",
};

// ---------------------------------------------------------------------------
// Pipeline stages
// ---------------------------------------------------------------------------

/** Stage order drives the pipeline board and the progress bar on a loan. */
export const LOAN_STAGE_ORDER: LoanStage[] = [
  "LEAD",
  "PRE_APPROVAL",
  "APPLICATION",
  "PROCESSING",
  "UNDERWRITING",
  "CONDITIONAL_APPROVAL",
  "CLEAR_TO_CLOSE",
  "CLOSING",
  "FUNDED",
];

export const LOAN_STAGE_META: Record<
  LoanStage,
  { label: string; tone: Tone; blurb: string }
> = {
  LEAD: {
    label: "Lead",
    tone: "slate",
    blurb: "New enquiry, not yet qualified",
  },
  PRE_APPROVAL: {
    label: "Pre-Approval",
    tone: "cyan",
    blurb: "Credit pulled, pre-approval letter issued",
  },
  APPLICATION: {
    label: "Application",
    tone: "blue",
    blurb: "1003 signed, disclosures out",
  },
  PROCESSING: {
    label: "Processing",
    tone: "indigo",
    blurb: "Docs collected, appraisal and title ordered",
  },
  UNDERWRITING: {
    label: "Underwriting",
    tone: "violet",
    blurb: "Submitted to the lender, awaiting decision",
  },
  CONDITIONAL_APPROVAL: {
    label: "Conditional Approval",
    tone: "amber",
    blurb: "Approved with conditions to clear",
  },
  CLEAR_TO_CLOSE: {
    label: "Clear to Close",
    tone: "emerald",
    blurb: "All conditions signed off",
  },
  CLOSING: {
    label: "Closing",
    tone: "emerald",
    blurb: "Docs at title, signing scheduled",
  },
  FUNDED: {
    label: "Funded",
    tone: "emerald",
    blurb: "Loan funded and recorded",
  },
};

export const LOAN_STATUS_META: Record<LoanStatus, { label: string; tone: Tone }> = {
  ACTIVE: { label: "Active", tone: "blue" },
  ON_HOLD: { label: "On Hold", tone: "amber" },
  FUNDED: { label: "Funded", tone: "emerald" },
  DENIED: { label: "Denied", tone: "red" },
  WITHDRAWN: { label: "Withdrawn", tone: "slate" },
};

/** Statuses that mean the file is no longer being worked. */
export const CLOSED_LOAN_STATUSES: LoanStatus[] = ["FUNDED", "DENIED", "WITHDRAWN"];

export const LOAN_TYPE_META: Record<LoanType, { label: string; short: string }> = {
  PURCHASE: { label: "Purchase", short: "Purchase" },
  REFINANCE_RATE_TERM: { label: "Refinance — Rate & Term", short: "Refi R/T" },
  REFINANCE_CASH_OUT: { label: "Refinance — Cash Out", short: "Cash Out" },
  HELOC: { label: "HELOC", short: "HELOC" },
  CONSTRUCTION: { label: "Construction", short: "Construction" },
  REVERSE: { label: "Reverse Mortgage", short: "Reverse" },
};

export const LOAN_PROGRAM_LABELS: Record<LoanProgram, string> = {
  CONVENTIONAL: "Conventional",
  FHA: "FHA",
  VA: "VA",
  USDA: "USDA",
  JUMBO: "Jumbo",
  NON_QM: "Non-QM",
  PORTFOLIO: "Portfolio",
};

export const OCCUPANCY_LABELS: Record<Occupancy, string> = {
  PRIMARY_RESIDENCE: "Primary Residence",
  SECOND_HOME: "Second Home",
  INVESTMENT: "Investment",
};

export const PROPERTY_TYPE_LABELS: Record<PropertyType, string> = {
  SINGLE_FAMILY: "Single Family",
  CONDO: "Condo",
  TOWNHOUSE: "Townhouse",
  MULTI_FAMILY_2_4: "Multi-Family (2-4 units)",
  MANUFACTURED: "Manufactured",
  LAND: "Land",
};

export const CLIENT_STATUS_META: Record<ClientStatus, { label: string; tone: Tone }> = {
  LEAD: { label: "Lead", tone: "slate" },
  PROSPECT: { label: "Prospect", tone: "cyan" },
  ACTIVE: { label: "Active", tone: "blue" },
  PAST_CLIENT: { label: "Past Client", tone: "emerald" },
  ARCHIVED: { label: "Archived", tone: "slate" },
};

export const MILESTONE_STATUS_META: Record<
  MilestoneStatus,
  { label: string; tone: Tone }
> = {
  PENDING: { label: "Pending", tone: "slate" },
  IN_PROGRESS: { label: "In Progress", tone: "blue" },
  COMPLETE: { label: "Complete", tone: "emerald" },
  BLOCKED: { label: "Blocked", tone: "red" },
  NOT_APPLICABLE: { label: "N/A", tone: "slate" },
};

export const DOCUMENT_STATUS_META: Record<
  DocumentStatus,
  { label: string; tone: Tone }
> = {
  NEEDED: { label: "Needed", tone: "red" },
  REQUESTED: { label: "Requested", tone: "amber" },
  RECEIVED: { label: "Received", tone: "blue" },
  IN_REVIEW: { label: "In Review", tone: "indigo" },
  APPROVED: { label: "Approved", tone: "emerald" },
  REJECTED: { label: "Rejected", tone: "red" },
  WAIVED: { label: "Waived", tone: "slate" },
};

/** Document statuses that count as "we still need this". */
export const OUTSTANDING_DOCUMENT_STATUSES: DocumentStatus[] = ["NEEDED", "REQUESTED", "REJECTED"];

export const DOCUMENT_CATEGORY_LABELS: Record<DocumentCategory, string> = {
  IDENTITY: "Identity",
  INCOME: "Income",
  ASSETS: "Assets",
  CREDIT: "Credit",
  PROPERTY: "Property",
  INSURANCE: "Insurance",
  DISCLOSURE: "Disclosures",
  TITLE: "Title & Escrow",
  OTHER: "Other",
};

export const DOCUMENT_CATEGORY_ORDER: DocumentCategory[] = [
  "IDENTITY",
  "INCOME",
  "ASSETS",
  "CREDIT",
  "PROPERTY",
  "INSURANCE",
  "TITLE",
  "DISCLOSURE",
  "OTHER",
];

export const TASK_STATUS_META: Record<TaskStatus, { label: string; tone: Tone }> = {
  OPEN: { label: "Open", tone: "blue" },
  IN_PROGRESS: { label: "In Progress", tone: "indigo" },
  DONE: { label: "Done", tone: "emerald" },
  CANCELLED: { label: "Cancelled", tone: "slate" },
};

export const PRIORITY_META: Record<Priority, { label: string; tone: Tone }> = {
  LOW: { label: "Low", tone: "slate" },
  NORMAL: { label: "Normal", tone: "blue" },
  HIGH: { label: "High", tone: "orange" },
  URGENT: { label: "Urgent", tone: "red" },
};

export const PARTNER_TYPE_LABELS: Record<PartnerType, string> = {
  REALTOR: "Realtor",
  BUILDER: "Builder",
  CPA: "CPA",
  ATTORNEY: "Attorney",
  FINANCIAL_ADVISOR: "Financial Advisor",
  INSURANCE_AGENT: "Insurance Agent",
  PAST_CLIENT: "Past Client",
  ONLINE: "Online / Web",
  OTHER: "Other",
};

/** Helper for building <select> options from a label map. */
export function optionsFrom<T extends string>(
  labels: Record<T, string> | Record<T, { label: string }>,
): { value: T; label: string }[] {
  return (Object.entries(labels) as [T, string | { label: string }][]).map(
    ([value, entry]) => ({
      value,
      label: typeof entry === "string" ? entry : entry.label,
    }),
  );
}
