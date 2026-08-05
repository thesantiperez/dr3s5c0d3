"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { db } from "@/lib/db";
import { buildDocuments, buildMilestones } from "@/lib/templates";
import { CLOSED_LOAN_STATUSES, LOAN_STAGE_META } from "@/lib/constants";
import {
  type ActionResult,
  checkbox,
  failure,
  nullify,
  optionalDate,
  optionalId,
  optionalInt,
  optionalNumber,
  optionalText,
} from "@/lib/validation";
import {
  LoanProgram,
  LoanStage,
  LoanStatus,
  LoanType,
  Occupancy,
  Priority,
  PropertyType,
} from "@/generated/prisma/enums";

const loanFormSchema = z.object({
  clientId: z.string().min(1, "Choose a borrower"),
  coBorrowerId: optionalId,
  loanOfficerId: optionalId,
  referralPartnerId: optionalId,

  loanType: z.enum(LoanType),
  loanProgram: z.enum(LoanProgram),
  occupancy: z.enum(Occupancy),
  propertyType: z.enum(PropertyType),
  stage: z.enum(LoanStage),
  status: z.enum(LoanStatus),
  priority: z.enum(Priority),

  propertyStreet: optionalText,
  propertyCity: optionalText,
  propertyState: optionalText,
  propertyZip: optionalText,

  purchasePrice: optionalNumber,
  appraisedValue: optionalNumber,
  loanAmount: optionalNumber,
  downPayment: optionalNumber,
  interestRate: optionalNumber,
  apr: optionalNumber,
  termMonths: optionalInt,
  monthlyPayment: optionalNumber,
  estimatedClosingCosts: optionalNumber,
  lenderCredit: optionalNumber,
  points: optionalNumber,

  rateLocked: checkbox,
  rateLockExpiresAt: optionalDate,

  lenderName: optionalText,
  lenderContact: optionalText,
  lenderLoanId: optionalText,
  titleCompany: optionalText,
  escrowNumber: optionalText,
  appraiserName: optionalText,

  applicationDate: optionalDate,
  targetCloseDate: optionalDate,
  actualCloseDate: optionalDate,
  fundedDate: optionalDate,
  lostReason: optionalText,
});

/** Loan numbers look like LN-2026-0007, sequential within the year. */
async function nextLoanNumber(): Promise<string> {
  const year = new Date().getFullYear();
  const prefix = `LN-${year}-`;

  const latest = await db.loan.findFirst({
    where: { loanNumber: { startsWith: prefix } },
    orderBy: { loanNumber: "desc" },
    select: { loanNumber: true },
  });

  const sequence = latest ? Number(latest.loanNumber.slice(prefix.length)) + 1 : 1;
  return `${prefix}${String(sequence).padStart(4, "0")}`;
}

function parseLoanForm(formData: FormData) {
  return loanFormSchema.safeParse(Object.fromEntries(formData));
}

export async function createLoan(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const parsed = parseLoanForm(formData);
  if (!parsed.success) return failure(parsed.error);

  const data = parsed.data;
  if (data.coBorrowerId === data.clientId) {
    return failure("A borrower cannot also be the co-borrower on the same loan.");
  }

  const selfEmployed = formData.get("selfEmployed") === "on";
  const seedChecklists = formData.get("seedChecklists") !== "off";

  let loanId: string;

  try {
    const client = await db.client.findUnique({
      where: { id: data.clientId },
      select: { id: true, firstName: true, lastName: true },
    });
    if (!client) return failure("That borrower no longer exists.");

    const loanNumber = await nextLoanNumber();

    const milestones = seedChecklists
      ? buildMilestones(data.loanType, data.loanProgram)
      : [];
    const documents = seedChecklists
      ? buildDocuments(data.loanType, data.loanProgram, { selfEmployed })
      : [];

    const loan = await db.loan.create({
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
            message: `Loan ${loanNumber} created for ${client.firstName} ${client.lastName}`,
            clientId: client.id,
          },
        },
      },
      select: { id: true },
    });

    loanId = loan.id;

    // A borrower with a live file is no longer just a lead.
    await db.client.updateMany({
      where: { id: data.clientId, status: { in: ["LEAD", "PROSPECT"] } },
      data: { status: "ACTIVE" },
    });
  } catch (error) {
    console.error("createLoan failed", error);
    return failure("Could not create the loan. Please try again.");
  }

  revalidatePath("/loans");
  revalidatePath("/pipeline");
  revalidatePath("/");
  redirect(`/loans/${loanId}`);
}

export async function updateLoan(
  loanId: string,
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const parsed = parseLoanForm(formData);
  if (!parsed.success) return failure(parsed.error);

  const data = parsed.data;
  if (data.coBorrowerId === data.clientId) {
    return failure("A borrower cannot also be the co-borrower on the same loan.");
  }

  try {
    const existing = await db.loan.findUnique({
      where: { id: loanId },
      select: { stage: true, status: true, rateLocked: true, rateLockedAt: true },
    });
    if (!existing) return failure("That loan no longer exists.");

    await db.loan.update({
      where: { id: loanId },
      data: {
        ...nullify(data),
        // Stamp the lock the first time it is set, keep the original after.
        rateLockedAt: data.rateLocked
          ? (existing.rateLockedAt ?? new Date())
          : null,
      },
    });

    const events: { type: "STAGE_CHANGED" | "STATUS_CHANGED" | "RATE_LOCKED"; message: string }[] =
      [];

    if (existing.stage !== data.stage) {
      events.push({
        type: "STAGE_CHANGED",
        message: `Stage moved from ${LOAN_STAGE_META[existing.stage].label} to ${LOAN_STAGE_META[data.stage].label}`,
      });
    }
    if (existing.status !== data.status) {
      events.push({
        type: "STATUS_CHANGED",
        message: `Status changed from ${existing.status} to ${data.status}`,
      });
    }
    if (!existing.rateLocked && data.rateLocked) {
      events.push({
        type: "RATE_LOCKED",
        message: data.interestRate
          ? `Rate locked at ${data.interestRate}%`
          : "Rate locked",
      });
    }

    if (events.length > 0) {
      await db.activity.createMany({
        data: events.map((event) => ({ ...event, loanId })),
      });
    }
  } catch (error) {
    console.error("updateLoan failed", error);
    return failure("Could not save the loan. Please try again.");
  }

  revalidatePath(`/loans/${loanId}`);
  revalidatePath("/loans");
  revalidatePath("/pipeline");
  revalidatePath("/");
  return { ok: true, message: "Loan saved." };
}

/** Used by the pipeline board and the stage stepper on the loan page. */
export async function moveLoanStage(loanId: string, stage: LoanStage) {
  const loan = await db.loan.findUnique({
    where: { id: loanId },
    select: { stage: true, status: true },
  });
  if (!loan || loan.stage === stage) return;

  const reachedEnd = stage === "FUNDED";

  await db.loan.update({
    where: { id: loanId },
    data: {
      stage,
      // Landing on Funded closes the file out; moving back reopens it.
      status: reachedEnd
        ? "FUNDED"
        : loan.status === "FUNDED"
          ? "ACTIVE"
          : loan.status,
      fundedDate: reachedEnd ? new Date() : null,
      actualCloseDate: reachedEnd ? new Date() : undefined,
      activities: {
        create: {
          type: "STAGE_CHANGED",
          message: `Stage moved from ${LOAN_STAGE_META[loan.stage].label} to ${LOAN_STAGE_META[stage].label}`,
        },
      },
    },
  });

  if (reachedEnd) {
    const funded = await db.loan.findUnique({
      where: { id: loanId },
      select: { clientId: true },
    });
    if (funded) {
      await db.client.update({
        where: { id: funded.clientId },
        data: { status: "PAST_CLIENT" },
      });
    }
  }

  revalidatePath("/pipeline");
  revalidatePath(`/loans/${loanId}`);
  revalidatePath("/loans");
  revalidatePath("/");
}

export async function setLoanStatus(loanId: string, status: LoanStatus, lostReason?: string) {
  const loan = await db.loan.findUnique({
    where: { id: loanId },
    select: { status: true },
  });
  if (!loan || loan.status === status) return;

  await db.loan.update({
    where: { id: loanId },
    data: {
      status,
      lostReason: CLOSED_LOAN_STATUSES.includes(status) ? (lostReason ?? null) : null,
      activities: {
        create: {
          type: "STATUS_CHANGED",
          message: `Status changed from ${loan.status} to ${status}`,
        },
      },
    },
  });

  revalidatePath("/pipeline");
  revalidatePath(`/loans/${loanId}`);
  revalidatePath("/loans");
  revalidatePath("/");
}

export async function deleteLoan(loanId: string) {
  await db.loan.delete({ where: { id: loanId } });
  revalidatePath("/loans");
  revalidatePath("/pipeline");
  revalidatePath("/");
  redirect("/loans");
}
