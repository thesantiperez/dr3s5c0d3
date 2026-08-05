"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { db } from "@/lib/db";
import { buildDocuments, buildMilestones } from "@/lib/templates";
import {
  type ActionResult,
  checkbox,
  failure,
  optionalDate,
  optionalText,
  requiredText,
} from "@/lib/validation";
import {
  DocumentCategory,
  DocumentSource,
  DocumentStatus,
  LoanStage,
  MilestoneStatus,
} from "@/generated/prisma/enums";

// ---------------------------------------------------------------------------
// Milestones — the steps needed to close
// ---------------------------------------------------------------------------

export async function setMilestoneStatus(
  milestoneId: string,
  status: MilestoneStatus,
) {
  const milestone = await db.loanMilestone.findUnique({
    where: { id: milestoneId },
    select: { loanId: true, name: true, status: true },
  });
  if (!milestone || milestone.status === status) return;

  const completing = status === "COMPLETE";

  await db.loanMilestone.update({
    where: { id: milestoneId },
    data: {
      status,
      completedAt: completing ? new Date() : null,
    },
  });

  // Only log the transitions worth reading back later.
  if (completing || milestone.status === "COMPLETE") {
    await db.activity.create({
      data: {
        loanId: milestone.loanId,
        type: completing ? "MILESTONE_COMPLETED" : "MILESTONE_REOPENED",
        message: completing
          ? `Completed step: ${milestone.name}`
          : `Reopened step: ${milestone.name}`,
      },
    });
  }

  revalidatePath(`/loans/${milestone.loanId}`);
  revalidatePath("/pipeline");
  revalidatePath("/");
}

const milestoneSchema = z.object({
  name: requiredText,
  description: optionalText,
  stage: z.enum(LoanStage),
  dueDate: optionalDate,
  required: checkbox,
});

export async function addMilestone(
  loanId: string,
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const parsed = milestoneSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return failure(parsed.error);

  try {
    const last = await db.loanMilestone.findFirst({
      where: { loanId },
      orderBy: { position: "desc" },
      select: { position: true },
    });

    await db.loanMilestone.create({
      data: {
        ...parsed.data,
        loanId,
        position: (last?.position ?? -1) + 1,
      },
    });
  } catch (error) {
    console.error("addMilestone failed", error);
    return failure("Could not add the step. Please try again.");
  }

  revalidatePath(`/loans/${loanId}`);
  return { ok: true, message: "Step added." };
}

export async function updateMilestoneNotes(milestoneId: string, notes: string) {
  const milestone = await db.loanMilestone.update({
    where: { id: milestoneId },
    data: { notes: notes.trim() || null },
    select: { loanId: true },
  });
  revalidatePath(`/loans/${milestone.loanId}`);
}

export async function deleteMilestone(milestoneId: string) {
  const milestone = await db.loanMilestone.delete({
    where: { id: milestoneId },
    select: { loanId: true },
  });
  revalidatePath(`/loans/${milestone.loanId}`);
}

/**
 * Re-apply the templates to an existing loan, adding any steps or documents the
 * file is missing. Existing rows are never touched, so progress is preserved
 * when the loan type or program changes mid-file.
 */
export async function syncChecklistsFromTemplate(loanId: string) {
  const loan = await db.loan.findUnique({
    where: { id: loanId },
    select: {
      loanType: true,
      loanProgram: true,
      milestones: { select: { name: true, position: true } },
      documents: { select: { name: true } },
    },
  });
  if (!loan) return;

  const existingMilestones = new Set(
    loan.milestones.map((milestone) => milestone.name.toLowerCase()),
  );
  const existingDocuments = new Set(loan.documents.map((doc) => doc.name.toLowerCase()));

  const missingMilestones = buildMilestones(loan.loanType, loan.loanProgram).filter(
    (milestone) => !existingMilestones.has(milestone.name.toLowerCase()),
  );
  const missingDocuments = buildDocuments(loan.loanType, loan.loanProgram).filter(
    (doc) => !existingDocuments.has(doc.name.toLowerCase()),
  );

  if (missingMilestones.length === 0 && missingDocuments.length === 0) return;

  const maxPosition = loan.milestones.reduce(
    (max, milestone) => Math.max(max, milestone.position),
    -1,
  );

  await db.$transaction([
    db.loanMilestone.createMany({
      data: missingMilestones.map((milestone, index) => ({
        loanId,
        name: milestone.name,
        description: milestone.description ?? null,
        stage: milestone.stage,
        position: maxPosition + 1 + index,
        required: milestone.required ?? true,
      })),
    }),
    db.loanDocument.createMany({
      data: missingDocuments.map((doc) => ({
        loanId,
        name: doc.name,
        description: doc.description ?? null,
        category: doc.category,
        source: doc.source ?? "BORROWER",
        required: doc.required ?? true,
      })),
    }),
  ]);

  revalidatePath(`/loans/${loanId}`);
}

// ---------------------------------------------------------------------------
// Documents — what the file still needs
// ---------------------------------------------------------------------------

export async function setDocumentStatus(documentId: string, status: DocumentStatus) {
  const doc = await db.loanDocument.findUnique({
    where: { id: documentId },
    select: { loanId: true, name: true, status: true },
  });
  if (!doc || doc.status === status) return;

  const received = status === "RECEIVED" || status === "APPROVED";

  await db.loanDocument.update({
    where: { id: documentId },
    data: {
      status,
      receivedAt: received ? new Date() : null,
      requestedAt: status === "REQUESTED" ? new Date() : undefined,
    },
  });

  await db.activity.create({
    data: {
      loanId: doc.loanId,
      type: "DOCUMENT_STATUS_CHANGED",
      message: `${doc.name}: ${doc.status.replace(/_/g, " ").toLowerCase()} → ${status
        .replace(/_/g, " ")
        .toLowerCase()}`,
    },
  });

  revalidatePath(`/loans/${doc.loanId}`);
  revalidatePath("/");
}

const documentSchema = z.object({
  name: requiredText,
  description: optionalText,
  category: z.enum(DocumentCategory),
  source: z.enum(DocumentSource),
  dueDate: optionalDate,
  required: checkbox,
});

export async function addDocument(
  loanId: string,
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const parsed = documentSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return failure(parsed.error);

  try {
    await db.loanDocument.create({ data: { ...parsed.data, loanId } });
    await db.activity.create({
      data: {
        loanId,
        type: "DOCUMENT_ADDED",
        message: `Requested document: ${parsed.data.name}`,
      },
    });
  } catch (error) {
    console.error("addDocument failed", error);
    return failure("Could not add the document. Please try again.");
  }

  revalidatePath(`/loans/${loanId}`);
  return { ok: true, message: "Document added." };
}

export async function updateDocumentDetails(
  documentId: string,
  values: { notes?: string; fileUrl?: string; dueDate?: string },
) {
  const doc = await db.loanDocument.update({
    where: { id: documentId },
    data: {
      notes: values.notes?.trim() || null,
      fileUrl: values.fileUrl?.trim() || null,
      dueDate: values.dueDate ? new Date(`${values.dueDate}T12:00:00.000Z`) : null,
    },
    select: { loanId: true },
  });
  revalidatePath(`/loans/${doc.loanId}`);
}

export async function deleteDocument(documentId: string) {
  const doc = await db.loanDocument.delete({
    where: { id: documentId },
    select: { loanId: true },
  });
  revalidatePath(`/loans/${doc.loanId}`);
}
