import type {
  DocumentCategory,
  DocumentSource,
  LoanProgram,
  LoanStage,
  LoanType,
} from "@/generated/prisma/enums";

/**
 * Templates for the two checklists that drive a loan file: the steps needed to
 * close it, and the documents needed to close it. When a loan is created these
 * are expanded into real LoanMilestone / LoanDocument rows that the broker can
 * then edit, add to, or mark N/A per file.
 */

export type MilestoneTemplate = {
  name: string;
  description?: string;
  stage: LoanStage;
  required?: boolean;
};

export type DocumentTemplate = {
  name: string;
  description?: string;
  category: DocumentCategory;
  source?: DocumentSource;
  required?: boolean;
};

// ---------------------------------------------------------------------------
// Steps to close
// ---------------------------------------------------------------------------

/** Steps every file goes through, regardless of loan type. */
const BASE_MILESTONES: MilestoneTemplate[] = [
  // Lead
  {
    name: "Initial consultation",
    description: "Discuss goals, timeline, and rough numbers with the borrower.",
    stage: "LEAD",
  },
  {
    name: "Collect borrower contact + basic info",
    stage: "LEAD",
  },

  // Pre-approval
  {
    name: "Pull credit report",
    description: "Tri-merge credit pull; review scores and derogatory items.",
    stage: "PRE_APPROVAL",
  },
  {
    name: "Verify income and assets (preliminary)",
    stage: "PRE_APPROVAL",
  },
  {
    name: "Run AUS (DU/LP)",
    description: "Automated underwriting findings for the chosen program.",
    stage: "PRE_APPROVAL",
  },
  {
    name: "Issue pre-approval letter",
    stage: "PRE_APPROVAL",
  },

  // Application
  {
    name: "Complete 1003 application",
    description: "Uniform Residential Loan Application, signed by all borrowers.",
    stage: "APPLICATION",
  },
  {
    name: "Send initial disclosures",
    description: "Loan Estimate and initial disclosure package — 3-day rule applies.",
    stage: "APPLICATION",
  },
  {
    name: "Receive signed disclosures",
    stage: "APPLICATION",
  },
  {
    name: "Collect intent to proceed",
    stage: "APPLICATION",
  },
  {
    name: "Lock the rate",
    description: "Confirm lock period covers the target close date.",
    stage: "APPLICATION",
  },

  // Processing
  {
    name: "Order appraisal",
    stage: "PROCESSING",
  },
  {
    name: "Appraisal received and reviewed",
    stage: "PROCESSING",
  },
  {
    name: "Order title / escrow",
    stage: "PROCESSING",
  },
  {
    name: "Title commitment reviewed",
    stage: "PROCESSING",
  },
  {
    name: "Verify employment (VOE)",
    stage: "PROCESSING",
  },
  {
    name: "Collect full document package",
    description: "Everything on the document checklist marked received.",
    stage: "PROCESSING",
  },
  {
    name: "Submit file to underwriting",
    stage: "PROCESSING",
  },

  // Underwriting
  {
    name: "Initial underwriting decision",
    stage: "UNDERWRITING",
  },
  {
    name: "Receive conditions list",
    stage: "UNDERWRITING",
  },

  // Conditional approval
  {
    name: "Clear borrower conditions",
    description: "Gather and submit everything underwriting asked the borrower for.",
    stage: "CONDITIONAL_APPROVAL",
  },
  {
    name: "Clear lender / third-party conditions",
    stage: "CONDITIONAL_APPROVAL",
  },
  {
    name: "Final verification of employment",
    stage: "CONDITIONAL_APPROVAL",
  },

  // Clear to close
  {
    name: "Clear to close issued",
    stage: "CLEAR_TO_CLOSE",
  },
  {
    name: "Send Closing Disclosure",
    description: "CD must be received at least 3 business days before signing.",
    stage: "CLEAR_TO_CLOSE",
  },
  {
    name: "Confirm cash to close with borrower",
    stage: "CLEAR_TO_CLOSE",
  },

  // Closing
  {
    name: "Schedule signing appointment",
    stage: "CLOSING",
  },
  {
    name: "Closing docs to title",
    stage: "CLOSING",
  },
  {
    name: "Signing completed",
    stage: "CLOSING",
  },

  // Funded
  {
    name: "Loan funded",
    stage: "FUNDED",
  },
  {
    name: "Recording confirmed",
    stage: "FUNDED",
  },
  {
    name: "Send closing gift / review request",
    stage: "FUNDED",
    required: false,
  },
];

/** Extra steps that only apply to certain loan types. */
const MILESTONES_BY_LOAN_TYPE: Partial<Record<LoanType, MilestoneTemplate[]>> = {
  PURCHASE: [
    {
      name: "Collect fully executed purchase contract",
      stage: "APPLICATION",
    },
    {
      name: "Confirm earnest money deposit",
      stage: "PROCESSING",
    },
    {
      name: "Confirm inspection contingency cleared",
      stage: "PROCESSING",
      required: false,
    },
    {
      name: "Coordinate closing date with realtor + title",
      stage: "CLOSING",
    },
  ],
  REFINANCE_RATE_TERM: [
    {
      name: "Order payoff statement from current servicer",
      stage: "PROCESSING",
    },
    {
      name: "Confirm right of rescission period (owner-occupied)",
      stage: "CLOSING",
    },
  ],
  REFINANCE_CASH_OUT: [
    {
      name: "Order payoff statement from current servicer",
      stage: "PROCESSING",
    },
    {
      name: "Document use of cash-out proceeds",
      stage: "UNDERWRITING",
    },
    {
      name: "Confirm right of rescission period (owner-occupied)",
      stage: "CLOSING",
    },
  ],
  HELOC: [
    {
      name: "Confirm combined LTV against lender limits",
      stage: "UNDERWRITING",
    },
    {
      name: "Subordination agreement from first lien holder",
      stage: "PROCESSING",
      required: false,
    },
  ],
  CONSTRUCTION: [
    {
      name: "Review builder contract and cost breakdown",
      stage: "PROCESSING",
    },
    {
      name: "Confirm builder approval with lender",
      stage: "PROCESSING",
    },
    {
      name: "Set up draw schedule",
      stage: "CONDITIONAL_APPROVAL",
    },
  ],
  REVERSE: [
    {
      name: "Complete HUD-approved counselling session",
      stage: "PRE_APPROVAL",
    },
    {
      name: "Confirm borrower age and residency eligibility",
      stage: "PRE_APPROVAL",
    },
  ],
};

/** Extra steps driven by the loan program. */
const MILESTONES_BY_PROGRAM: Partial<Record<LoanProgram, MilestoneTemplate[]>> = {
  FHA: [
    { name: "Confirm FHA case number assigned", stage: "PROCESSING" },
    { name: "Confirm property meets FHA minimum standards", stage: "PROCESSING" },
  ],
  VA: [
    { name: "Obtain Certificate of Eligibility (COE)", stage: "PRE_APPROVAL" },
    { name: "Order VA appraisal / NOV", stage: "PROCESSING" },
    { name: "Confirm funding fee exemption status", stage: "UNDERWRITING" },
  ],
  USDA: [
    { name: "Confirm property is in an eligible rural area", stage: "PRE_APPROVAL" },
    { name: "Confirm household income within USDA limits", stage: "UNDERWRITING" },
    { name: "Obtain USDA conditional commitment", stage: "CONDITIONAL_APPROVAL" },
  ],
  JUMBO: [
    { name: "Confirm reserve requirements", stage: "UNDERWRITING" },
    { name: "Second appraisal if required", stage: "PROCESSING", required: false },
  ],
  NON_QM: [
    { name: "Confirm alternative income documentation method", stage: "PRE_APPROVAL" },
  ],
};

const STAGE_SORT: Record<LoanStage, number> = {
  LEAD: 0,
  PRE_APPROVAL: 1,
  APPLICATION: 2,
  PROCESSING: 3,
  UNDERWRITING: 4,
  CONDITIONAL_APPROVAL: 5,
  CLEAR_TO_CLOSE: 6,
  CLOSING: 7,
  FUNDED: 8,
};

/**
 * Build the ordered list of steps for a new loan. Base steps keep their
 * authored order; type- and program-specific steps are merged into the right
 * stage rather than tacked on at the end.
 */
export function buildMilestones(
  loanType: LoanType,
  loanProgram: LoanProgram,
): (MilestoneTemplate & { position: number })[] {
  const combined = [
    ...BASE_MILESTONES,
    ...(MILESTONES_BY_LOAN_TYPE[loanType] ?? []),
    ...(MILESTONES_BY_PROGRAM[loanProgram] ?? []),
  ];

  // Stable sort by stage so extras land inside their stage, not after FUNDED.
  return combined
    .map((template, index) => ({ template, index }))
    .sort((a, b) => {
      const stageDelta = STAGE_SORT[a.template.stage] - STAGE_SORT[b.template.stage];
      return stageDelta !== 0 ? stageDelta : a.index - b.index;
    })
    .map(({ template }, position) => ({ ...template, position }));
}

// ---------------------------------------------------------------------------
// Documents to close
// ---------------------------------------------------------------------------

const BASE_DOCUMENTS: DocumentTemplate[] = [
  {
    name: "Government-issued photo ID",
    category: "IDENTITY",
  },
  {
    name: "Social Security card",
    category: "IDENTITY",
    required: false,
  },
  {
    name: "Last 2 years W-2s",
    category: "INCOME",
  },
  {
    name: "Last 2 years federal tax returns",
    description: "All schedules, signed.",
    category: "INCOME",
  },
  {
    name: "Most recent 30 days of pay stubs",
    category: "INCOME",
  },
  {
    name: "Last 2 months bank statements",
    description: "All pages, all accounts used for funds to close and reserves.",
    category: "ASSETS",
  },
  {
    name: "Retirement / investment account statements",
    category: "ASSETS",
    required: false,
  },
  {
    name: "Gift letter + donor sourcing",
    category: "ASSETS",
    required: false,
  },
  {
    name: "Credit report authorization",
    category: "CREDIT",
  },
  {
    name: "Letter of explanation — credit inquiries",
    category: "CREDIT",
    required: false,
  },
  {
    name: "Homeowners insurance quote / binder",
    category: "INSURANCE",
    source: "BORROWER",
  },
  {
    name: "Appraisal report",
    category: "PROPERTY",
    source: "APPRAISER",
  },
  {
    name: "Title commitment",
    category: "TITLE",
    source: "TITLE_COMPANY",
  },
  {
    name: "Signed initial disclosures",
    category: "DISCLOSURE",
  },
  {
    name: "Signed Loan Estimate",
    category: "DISCLOSURE",
  },
  {
    name: "Closing Disclosure acknowledgement",
    category: "DISCLOSURE",
  },
];

const DOCUMENTS_BY_LOAN_TYPE: Partial<Record<LoanType, DocumentTemplate[]>> = {
  PURCHASE: [
    {
      name: "Fully executed purchase agreement",
      category: "PROPERTY",
      source: "REALTOR",
    },
    {
      name: "Earnest money deposit receipt",
      category: "ASSETS",
    },
    {
      name: "Home inspection report",
      category: "PROPERTY",
      required: false,
    },
  ],
  REFINANCE_RATE_TERM: [
    {
      name: "Current mortgage statement",
      category: "PROPERTY",
    },
    {
      name: "Payoff statement",
      category: "PROPERTY",
      source: "LENDER",
    },
    {
      name: "Current homeowners insurance policy",
      category: "INSURANCE",
    },
    {
      name: "Most recent property tax bill",
      category: "PROPERTY",
    },
  ],
  REFINANCE_CASH_OUT: [
    {
      name: "Current mortgage statement",
      category: "PROPERTY",
    },
    {
      name: "Payoff statement",
      category: "PROPERTY",
      source: "LENDER",
    },
    {
      name: "Current homeowners insurance policy",
      category: "INSURANCE",
    },
    {
      name: "Most recent property tax bill",
      category: "PROPERTY",
    },
    {
      name: "Letter of explanation — use of proceeds",
      category: "OTHER",
      required: false,
    },
  ],
  HELOC: [
    {
      name: "Current mortgage statement (first lien)",
      category: "PROPERTY",
    },
    {
      name: "Current homeowners insurance policy",
      category: "INSURANCE",
    },
  ],
  CONSTRUCTION: [
    {
      name: "Builder contract",
      category: "PROPERTY",
    },
    {
      name: "Construction cost breakdown",
      category: "PROPERTY",
    },
    {
      name: "Plans and specifications",
      category: "PROPERTY",
    },
    {
      name: "Builder's risk insurance",
      category: "INSURANCE",
    },
  ],
  REVERSE: [
    {
      name: "HUD counselling certificate",
      category: "OTHER",
    },
    {
      name: "Most recent property tax bill",
      category: "PROPERTY",
    },
  ],
};

const DOCUMENTS_BY_PROGRAM: Partial<Record<LoanProgram, DocumentTemplate[]>> = {
  FHA: [
    { name: "FHA amendatory clause (signed)", category: "DISCLOSURE" },
    { name: "FHA informed consumer choice disclosure", category: "DISCLOSURE" },
  ],
  VA: [
    { name: "Certificate of Eligibility (COE)", category: "IDENTITY" },
    { name: "DD-214 / statement of service", category: "IDENTITY" },
    { name: "VA loan comparison + counselling disclosure", category: "DISCLOSURE" },
  ],
  USDA: [{ name: "USDA household income worksheet", category: "INCOME" }],
  JUMBO: [
    { name: "Additional reserve account statements", category: "ASSETS" },
    { name: "CPA letter (if self-employed)", category: "INCOME", required: false },
  ],
  NON_QM: [
    { name: "12-24 months bank statements (income documentation)", category: "INCOME" },
    { name: "P&L statement", category: "INCOME", required: false },
  ],
};

/** Documents required when a borrower is self-employed. */
export const SELF_EMPLOYED_DOCUMENTS: DocumentTemplate[] = [
  { name: "Last 2 years business tax returns", category: "INCOME" },
  { name: "Year-to-date profit & loss statement", category: "INCOME" },
  { name: "Business license or CPA letter", category: "INCOME" },
  { name: "Last 3 months business bank statements", category: "ASSETS" },
];

export function buildDocuments(
  loanType: LoanType,
  loanProgram: LoanProgram,
  options: { selfEmployed?: boolean } = {},
): DocumentTemplate[] {
  const combined = [
    ...BASE_DOCUMENTS,
    ...(DOCUMENTS_BY_LOAN_TYPE[loanType] ?? []),
    ...(DOCUMENTS_BY_PROGRAM[loanProgram] ?? []),
    ...(options.selfEmployed ? SELF_EMPLOYED_DOCUMENTS : []),
  ];

  // Two templates can legitimately name the same document (e.g. a program and a
  // loan type both asking for tax returns) — keep the first of each name.
  const seen = new Set<string>();
  return combined.filter((doc) => {
    const key = doc.name.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
