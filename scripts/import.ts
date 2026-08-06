import "dotenv/config";
import { readFileSync, existsSync } from "node:fs";
import { PrismaPg } from "@prisma/adapter-pg";

import { PrismaClient } from "../src/generated/prisma/client";
import { buildDocuments, buildMilestones } from "../src/lib/templates";
import type {
  ClientStatus,
  LoanProgram,
  LoanStage,
  LoanStatus,
  LoanType,
  Occupancy,
  PropertyType,
} from "../src/generated/prisma/enums";

/**
 * Bulk import of existing clients and loans from CSV.
 *
 *   npm run import -- --clients data/clients.csv --loans data/loans.csv
 *   npm run import -- --clients data/clients.csv --loans data/loans.csv --dry-run
 *
 * Both files are optional, but clients should be imported before loans since
 * loans reference borrowers by email (preferred) or full name.
 *
 * Re-running is safe: clients are matched on email and loans on loan_number,
 * so rows already imported are updated rather than duplicated. Loan checklists
 * are only generated the first time a loan is created, so progress you have
 * already recorded in the app is never overwritten.
 */

const connectionString =
  process.env.DATABASE_URL ||
  process.env.POSTGRES_PRISMA_URL ||
  process.env.POSTGRES_URL;
if (!connectionString) {
  console.error("DATABASE_URL is not set. Copy .env.example to .env first.");
  process.exit(1);
}

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });

const DRY_RUN = process.argv.includes("--dry-run");

function readFlag(name: string): string | undefined {
  const index = process.argv.indexOf(`--${name}`);
  return index !== -1 ? process.argv[index + 1] : undefined;
}

// ---------------------------------------------------------------------------
// CSV parsing (RFC 4180: quoted fields, escaped quotes, newlines inside quotes)
// ---------------------------------------------------------------------------

function parseCsv(text: string): Record<string, string>[] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;

  const source = text.replace(/^﻿/, "").replace(/\r\n/g, "\n");

  for (let i = 0; i < source.length; i++) {
    const char = source[i];

    if (inQuotes) {
      if (char === '"') {
        if (source[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += char;
      }
      continue;
    }

    if (char === '"') {
      inQuotes = true;
    } else if (char === ",") {
      row.push(field);
      field = "";
    } else if (char === "\n") {
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else {
      field += char;
    }
  }

  if (field !== "" || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  const nonEmpty = rows.filter((r) => r.some((cell) => cell.trim() !== ""));
  if (nonEmpty.length === 0) return [];

  const headers = nonEmpty[0].map((h) => h.trim().toLowerCase().replace(/\s+/g, "_"));

  return nonEmpty.slice(1).map((cells) => {
    const record: Record<string, string> = {};
    headers.forEach((header, index) => {
      record[header] = (cells[index] ?? "").trim();
    });
    return record;
  });
}

// ---------------------------------------------------------------------------
// Field coercion
// ---------------------------------------------------------------------------

function text(value: string | undefined): string | null {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

function number(value: string | undefined): number | null {
  if (!value) return null;
  const cleaned = value.replace(/[$,%\s]/g, "").trim();
  if (!cleaned) return null;
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? parsed : null;
}

function integer(value: string | undefined): number | null {
  const n = number(value);
  return n === null ? null : Math.trunc(n);
}

function bool(value: string | undefined): boolean {
  const v = value?.trim().toLowerCase();
  return v === "yes" || v === "y" || v === "true" || v === "1" || v === "x";
}

function date(value: string | undefined): Date | null {
  const raw = value?.trim();
  if (!raw) return null;

  // Accept YYYY-MM-DD and M/D/YYYY, anchored at midday UTC so the calendar
  // date cannot slip backwards in western timezones.
  const iso = raw.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (iso) {
    return new Date(
      `${iso[1]}-${iso[2].padStart(2, "0")}-${iso[3].padStart(2, "0")}T12:00:00.000Z`,
    );
  }

  const us = raw.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (us) {
    return new Date(
      `${us[3]}-${us[1].padStart(2, "0")}-${us[2].padStart(2, "0")}T12:00:00.000Z`,
    );
  }

  const parsed = new Date(raw);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

/**
 * Map a free-text value onto an enum. Accepts the exact enum name, or a
 * loose human spelling ("Clear to Close", "clear-to-close", "CTC").
 */
function enumValue<T extends string>(
  value: string | undefined,
  allowed: readonly T[],
  aliases: Record<string, T> = {},
): T | null {
  const raw = value?.trim();
  if (!raw) return null;

  const normalised = raw.toLowerCase().replace(/[\s\-/&]+/g, "_");

  const alias = aliases[normalised];
  if (alias) return alias;

  const exact = allowed.find((option) => option.toLowerCase() === normalised);
  if (exact) return exact;

  const loose = allowed.find(
    (option) => option.toLowerCase().replace(/_/g, "") === normalised.replace(/_/g, ""),
  );
  return loose ?? null;
}

const STAGES: LoanStage[] = [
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

const STAGE_ALIASES: Record<string, LoanStage> = {
  new_lead: "LEAD",
  prospect: "LEAD",
  preapproval: "PRE_APPROVAL",
  pre_qual: "PRE_APPROVAL",
  prequalification: "PRE_APPROVAL",
  pre_qualification: "PRE_APPROVAL",
  app: "APPLICATION",
  applied: "APPLICATION",
  submitted: "UNDERWRITING",
  in_underwriting: "UNDERWRITING",
  uw: "UNDERWRITING",
  conditional: "CONDITIONAL_APPROVAL",
  conditions: "CONDITIONAL_APPROVAL",
  approved_with_conditions: "CONDITIONAL_APPROVAL",
  ctc: "CLEAR_TO_CLOSE",
  cleared_to_close: "CLEAR_TO_CLOSE",
  docs_out: "CLOSING",
  signing: "CLOSING",
  closed: "FUNDED",
  funded_closed: "FUNDED",
};

const LOAN_TYPES: LoanType[] = [
  "PURCHASE",
  "REFINANCE_RATE_TERM",
  "REFINANCE_CASH_OUT",
  "HELOC",
  "CONSTRUCTION",
  "REVERSE",
];

const LOAN_TYPE_ALIASES: Record<string, LoanType> = {
  refi: "REFINANCE_RATE_TERM",
  refinance: "REFINANCE_RATE_TERM",
  rate_term: "REFINANCE_RATE_TERM",
  rate_and_term: "REFINANCE_RATE_TERM",
  cash_out: "REFINANCE_CASH_OUT",
  cashout: "REFINANCE_CASH_OUT",
  cash_out_refi: "REFINANCE_CASH_OUT",
  purchase_loan: "PURCHASE",
  buy: "PURCHASE",
  new_construction: "CONSTRUCTION",
  reverse_mortgage: "REVERSE",
  heloc_line: "HELOC",
};

const PROGRAMS: LoanProgram[] = [
  "CONVENTIONAL",
  "FHA",
  "VA",
  "USDA",
  "JUMBO",
  "NON_QM",
  "PORTFOLIO",
];

const PROGRAM_ALIASES: Record<string, LoanProgram> = {
  conv: "CONVENTIONAL",
  conventional_loan: "CONVENTIONAL",
  fha_loan: "FHA",
  va_loan: "VA",
  usda_rural: "USDA",
  non_qm_loan: "NON_QM",
  nonqm: "NON_QM",
  bank_statement: "NON_QM",
};

const STATUSES: LoanStatus[] = ["ACTIVE", "ON_HOLD", "FUNDED", "DENIED", "WITHDRAWN"];
const STATUS_ALIASES: Record<string, LoanStatus> = {
  open: "ACTIVE",
  in_progress: "ACTIVE",
  hold: "ON_HOLD",
  paused: "ON_HOLD",
  closed: "FUNDED",
  complete: "FUNDED",
  declined: "DENIED",
  denied_declined: "DENIED",
  cancelled: "WITHDRAWN",
  canceled: "WITHDRAWN",
  lost: "WITHDRAWN",
};

const OCCUPANCIES: Occupancy[] = ["PRIMARY_RESIDENCE", "SECOND_HOME", "INVESTMENT"];
const OCCUPANCY_ALIASES: Record<string, Occupancy> = {
  primary: "PRIMARY_RESIDENCE",
  owner_occupied: "PRIMARY_RESIDENCE",
  second: "SECOND_HOME",
  vacation: "SECOND_HOME",
  rental: "INVESTMENT",
  investment_property: "INVESTMENT",
};

const PROPERTY_TYPES: PropertyType[] = [
  "SINGLE_FAMILY",
  "CONDO",
  "TOWNHOUSE",
  "MULTI_FAMILY_2_4",
  "MANUFACTURED",
  "LAND",
];
const PROPERTY_TYPE_ALIASES: Record<string, PropertyType> = {
  sfr: "SINGLE_FAMILY",
  single_family_residence: "SINGLE_FAMILY",
  condominium: "CONDO",
  town_home: "TOWNHOUSE",
  duplex: "MULTI_FAMILY_2_4",
  triplex: "MULTI_FAMILY_2_4",
  fourplex: "MULTI_FAMILY_2_4",
  multi_family: "MULTI_FAMILY_2_4",
  "2_4_unit": "MULTI_FAMILY_2_4",
  mobile: "MANUFACTURED",
};

const CLIENT_STATUSES: ClientStatus[] = [
  "LEAD",
  "PROSPECT",
  "ACTIVE",
  "PAST_CLIENT",
  "ARCHIVED",
];

// ---------------------------------------------------------------------------
// Import
// ---------------------------------------------------------------------------

const problems: string[] = [];
function warn(file: string, line: number, message: string) {
  problems.push(`  ${file} row ${line}: ${message}`);
}

async function findOrCreatePartner(name: string | null): Promise<string | null> {
  if (!name) return null;
  const existing = await db.referralPartner.findFirst({
    where: { name: { equals: name, mode: "insensitive" } },
    select: { id: true },
  });
  if (existing) return existing.id;
  if (DRY_RUN) return null;

  const created = await db.referralPartner.create({
    data: { name, type: "OTHER" },
    select: { id: true },
  });
  return created.id;
}

async function importClients(path: string) {
  const rows = parseCsv(readFileSync(path, "utf8"));
  console.log(`\nClients: ${rows.length} row(s) in ${path}`);

  let created = 0;
  let updated = 0;

  for (const [index, row] of rows.entries()) {
    const line = index + 2; // header is line 1

    const firstName = text(row.first_name);
    const lastName = text(row.last_name);
    if (!firstName || !lastName) {
      warn("clients", line, "missing first_name or last_name — skipped");
      continue;
    }

    const email = text(row.email)?.toLowerCase() ?? null;

    const data = {
      firstName,
      lastName,
      email,
      phone: text(row.phone),
      altPhone: text(row.alt_phone),
      status: enumValue(row.status, CLIENT_STATUSES) ?? "ACTIVE",
      dateOfBirth: date(row.date_of_birth),
      ssnLast4: text(row.ssn_last4)?.replace(/\D/g, "").slice(-4) || null,
      maritalStatus: text(row.marital_status),
      street: text(row.street),
      city: text(row.city),
      state: text(row.state),
      zip: text(row.zip),
      employer: text(row.employer),
      jobTitle: text(row.job_title),
      yearsEmployed: number(row.years_employed),
      annualIncome: number(row.annual_income),
      monthlyDebts: number(row.monthly_debts),
      creditScore: integer(row.credit_score),
      firstTimeBuyer: bool(row.first_time_buyer),
      preferredContact: text(row.preferred_contact),
      background: text(row.background) ?? text(row.notes),
      referralPartnerId: await findOrCreatePartner(text(row.referral_partner)),
    };

    if (data.creditScore !== null && (data.creditScore < 300 || data.creditScore > 850)) {
      warn("clients", line, `credit score ${data.creditScore} out of range — ignored`);
      data.creditScore = null;
    }

    if (DRY_RUN) {
      created++;
      continue;
    }

    // Email is the natural key. Without one, fall back to exact name match so a
    // re-run does not duplicate the record.
    const existing = email
      ? await db.client.findFirst({ where: { email }, select: { id: true } })
      : await db.client.findFirst({
          where: { firstName, lastName },
          select: { id: true },
        });

    if (existing) {
      await db.client.update({ where: { id: existing.id }, data });
      updated++;
    } else {
      await db.client.create({
        data: {
          ...data,
          activities: {
            create: {
              type: "CLIENT_CREATED",
              message: `${firstName} ${lastName} imported`,
            },
          },
        },
      });
      created++;
    }
  }

  console.log(
    DRY_RUN
      ? `  would import ${created} client(s)`
      : `  ${created} created, ${updated} updated`,
  );
}

async function resolveClient(
  emailRaw: string | null,
  nameRaw: string | null,
): Promise<{ id: string } | null> {
  if (emailRaw) {
    // Client.email is not a unique column (borrowers may share or lack one),
    // so match on the first exact hit rather than findUnique.
    const byEmail = await db.client.findFirst({
      where: { email: { equals: emailRaw.toLowerCase(), mode: "insensitive" } },
      select: { id: true },
    });
    if (byEmail) return byEmail;
  }

  if (nameRaw) {
    const parts = nameRaw.trim().split(/\s+/);
    const firstName = parts[0];
    const lastName = parts.slice(1).join(" ");
    if (firstName && lastName) {
      const byName = await db.client.findFirst({
        where: {
          firstName: { equals: firstName, mode: "insensitive" },
          lastName: { equals: lastName, mode: "insensitive" },
        },
        select: { id: true },
      });
      if (byName) return byName;
    }
  }

  return null;
}

async function nextLoanNumber(offset: number): Promise<string> {
  const year = new Date().getFullYear();
  const prefix = `LN-${year}-`;
  const latest = await db.loan.findFirst({
    where: { loanNumber: { startsWith: prefix } },
    orderBy: { loanNumber: "desc" },
    select: { loanNumber: true },
  });
  const base = latest ? Number(latest.loanNumber.slice(prefix.length)) : 0;
  return `${prefix}${String(base + offset).padStart(4, "0")}`;
}

async function importLoans(path: string) {
  const rows = parseCsv(readFileSync(path, "utf8"));
  console.log(`\nLoans: ${rows.length} row(s) in ${path}`);

  let created = 0;
  let updated = 0;
  let generated = 0;

  for (const [index, row] of rows.entries()) {
    const line = index + 2;

    const client = await resolveClient(
      text(row.borrower_email),
      text(row.borrower_name),
    );
    if (!client) {
      warn(
        "loans",
        line,
        `no client matched "${row.borrower_name || row.borrower_email || "(blank)"}" — skipped. Import clients first.`,
      );
      continue;
    }

    const coBorrower = await resolveClient(
      text(row.co_borrower_email),
      text(row.co_borrower_name),
    );

    const loanType =
      enumValue(row.loan_type, LOAN_TYPES, LOAN_TYPE_ALIASES) ?? "PURCHASE";
    const loanProgram =
      enumValue(row.loan_program, PROGRAMS, PROGRAM_ALIASES) ?? "CONVENTIONAL";
    const stage = enumValue(row.stage, STAGES, STAGE_ALIASES) ?? "LEAD";

    if (row.stage && !enumValue(row.stage, STAGES, STAGE_ALIASES)) {
      warn("loans", line, `stage "${row.stage}" not recognised — defaulted to Lead`);
    }

    const status =
      enumValue(row.status, STATUSES, STATUS_ALIASES) ??
      (stage === "FUNDED" ? "FUNDED" : "ACTIVE");

    const officerName = text(row.loan_officer);
    const officer = officerName
      ? await db.user.findFirst({
          where: { name: { equals: officerName, mode: "insensitive" } },
          select: { id: true },
        })
      : null;

    const data = {
      clientId: client.id,
      coBorrowerId: coBorrower?.id ?? null,
      loanOfficerId: officer?.id ?? null,
      referralPartnerId: await findOrCreatePartner(text(row.referral_partner)),
      stage,
      status,
      loanType,
      loanProgram,
      occupancy:
        enumValue(row.occupancy, OCCUPANCIES, OCCUPANCY_ALIASES) ?? "PRIMARY_RESIDENCE",
      propertyType:
        enumValue(row.property_type, PROPERTY_TYPES, PROPERTY_TYPE_ALIASES) ??
        "SINGLE_FAMILY",
      propertyStreet: text(row.property_street),
      propertyCity: text(row.property_city),
      propertyState: text(row.property_state),
      propertyZip: text(row.property_zip),
      purchasePrice: number(row.purchase_price),
      appraisedValue: number(row.appraised_value),
      loanAmount: number(row.loan_amount),
      downPayment: number(row.down_payment),
      interestRate: number(row.interest_rate),
      apr: number(row.apr),
      termMonths: integer(row.term_months) ?? 360,
      monthlyPayment: number(row.monthly_payment),
      estimatedClosingCosts: number(row.estimated_closing_costs),
      points: number(row.points),
      rateLocked: bool(row.rate_locked),
      rateLockExpiresAt: date(row.rate_lock_expires),
      lenderName: text(row.lender),
      lenderContact: text(row.lender_contact),
      lenderLoanId: text(row.lender_loan_number),
      titleCompany: text(row.title_company),
      escrowNumber: text(row.escrow_number),
      applicationDate: date(row.application_date),
      targetCloseDate: date(row.target_close_date),
      actualCloseDate: date(row.actual_close_date),
      fundedDate: date(row.funded_date),
      lostReason: text(row.lost_reason),
    };

    if (DRY_RUN) {
      created++;
      continue;
    }

    const providedNumber = text(row.loan_number);

    // Match on loan_number when the sheet supplies one. When it does not, fall
    // back to a natural key (same borrower + loan type + subject property) so
    // re-running the import updates the file instead of duplicating it.
    const existing = providedNumber
      ? await db.loan.findUnique({
          where: { loanNumber: providedNumber },
          select: { id: true },
        })
      : await db.loan.findFirst({
          where: {
            clientId: client.id,
            loanType,
            propertyStreet: data.propertyStreet,
          },
          select: { id: true },
        });

    if (existing) {
      // Update the file in place — leave its checklists and progress alone.
      await db.loan.update({ where: { id: existing.id }, data });
      updated++;
      continue;
    }

    const loanNumber = providedNumber ?? (await nextLoanNumber(1));

    const selfEmployed = bool(row.self_employed);
    const milestones = buildMilestones(loanType, loanProgram);
    const documents = buildDocuments(loanType, loanProgram, { selfEmployed });

    // Mark every step belonging to a stage the file has already passed as
    // complete, so the checklist reflects where the loan actually is.
    const stageIndex = STAGES.indexOf(stage);

    await db.loan.create({
      data: {
        ...data,
        loanNumber,
        rateLockedAt: data.rateLocked ? new Date() : null,
        milestones: {
          create: milestones.map((milestone) => ({
            name: milestone.name,
            description: milestone.description ?? null,
            stage: milestone.stage,
            position: milestone.position,
            required: milestone.required ?? true,
            status:
              STAGES.indexOf(milestone.stage) < stageIndex ? "COMPLETE" : "PENDING",
            completedAt:
              STAGES.indexOf(milestone.stage) < stageIndex ? new Date() : null,
          })),
        },
        documents: {
          create: documents.map((doc) => ({
            name: doc.name,
            description: doc.description ?? null,
            category: doc.category,
            source: doc.source ?? "BORROWER",
            required: doc.required ?? true,
          })),
        },
        activities: {
          create: {
            type: "LOAN_CREATED",
            message: `Loan ${loanNumber} imported at stage ${stage.replace(/_/g, " ").toLowerCase()}`,
          },
        },
      },
    });

    if (text(row.notes)) {
      const loan = await db.loan.findUnique({
        where: { loanNumber },
        select: { id: true },
      });
      if (loan) {
        await db.note.create({
          data: { loanId: loan.id, body: text(row.notes)!, author: "Import" },
        });
      }
    }

    created++;
    if (!providedNumber) generated++;
  }

  console.log(
    DRY_RUN
      ? `  would import ${created} loan(s)`
      : `  ${created} created (${generated} auto-numbered), ${updated} updated`,
  );
}

async function main() {
  const clientsPath = readFlag("clients");
  const loansPath = readFlag("loans");

  if (!clientsPath && !loansPath) {
    console.log(
      [
        "Usage:",
        "  npm run import -- --clients data/clients.csv --loans data/loans.csv",
        "  npm run import -- --clients data/clients.csv --dry-run",
        "",
        "Templates with the expected columns are in data/.",
      ].join("\n"),
    );
    return;
  }

  if (DRY_RUN) console.log("DRY RUN — nothing will be written.\n");

  for (const path of [clientsPath, loansPath]) {
    if (path && !existsSync(path)) {
      throw new Error(`File not found: ${path}`);
    }
  }

  if (clientsPath) await importClients(clientsPath);
  if (loansPath) await importLoans(loansPath);

  if (problems.length > 0) {
    console.log(`\n${problems.length} row(s) needed attention:`);
    console.log(problems.join("\n"));
  }

  console.log("\nDone.");
}

main()
  .catch((error) => {
    console.error(`\n✗ ${error instanceof Error ? error.message : String(error)}`);
    process.exit(1);
  })
  .finally(async () => {
    await db.$disconnect();
  });
