"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { db } from "@/lib/db";
import {
  type ActionResult,
  checkbox,
  failure,
  nullify,
  optionalDate,
  optionalEmail,
  optionalId,
  optionalText,
  requiredText,
} from "@/lib/validation";
import { PartnerType, Priority, TaskStatus } from "@/generated/prisma/enums";

// ---------------------------------------------------------------------------
// Notes — updates on a loan or client
// ---------------------------------------------------------------------------

const noteSchema = z.object({
  body: z.string().trim().min(1, "Write something first").max(5000),
  loanId: optionalId,
  clientId: optionalId,
  author: optionalText,
});

export async function addNote(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const parsed = noteSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return failure(parsed.error);

  const { body, loanId, clientId, author } = parsed.data;
  if (!loanId && !clientId) {
    return failure("A note must be attached to a loan or a client.");
  }

  try {
    await db.note.create({ data: { body, loanId, clientId, author } });
    await db.activity.create({
      data: {
        loanId,
        clientId,
        type: "NOTE_ADDED",
        message: body.length > 120 ? `${body.slice(0, 117)}...` : body,
      },
    });
  } catch (error) {
    console.error("addNote failed", error);
    return failure("Could not save the note. Please try again.");
  }

  if (loanId) revalidatePath(`/loans/${loanId}`);
  if (clientId) revalidatePath(`/clients/${clientId}`);
  return { ok: true, message: "Note added." };
}

export async function toggleNotePin(noteId: string) {
  const note = await db.note.findUnique({
    where: { id: noteId },
    select: { pinned: true, loanId: true, clientId: true },
  });
  if (!note) return;

  await db.note.update({ where: { id: noteId }, data: { pinned: !note.pinned } });

  if (note.loanId) revalidatePath(`/loans/${note.loanId}`);
  if (note.clientId) revalidatePath(`/clients/${note.clientId}`);
}

export async function deleteNote(noteId: string) {
  const note = await db.note.delete({
    where: { id: noteId },
    select: { loanId: true, clientId: true },
  });
  if (note.loanId) revalidatePath(`/loans/${note.loanId}`);
  if (note.clientId) revalidatePath(`/clients/${note.clientId}`);
}

// ---------------------------------------------------------------------------
// Tasks — follow-ups
// ---------------------------------------------------------------------------

const taskSchema = z.object({
  title: requiredText,
  description: optionalText,
  priority: z.enum(Priority),
  status: z.enum(TaskStatus).optional(),
  dueDate: optionalDate,
  loanId: optionalId,
  clientId: optionalId,
  assigneeId: optionalId,
});

export async function createTask(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const parsed = taskSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return failure(parsed.error);

  const { status, ...data } = parsed.data;

  try {
    await db.task.create({ data: { ...data, status: status ?? "OPEN" } });
    if (data.loanId || data.clientId) {
      await db.activity.create({
        data: {
          loanId: data.loanId,
          clientId: data.clientId,
          type: "TASK_CREATED",
          message: `Task created: ${data.title}`,
        },
      });
    }
  } catch (error) {
    console.error("createTask failed", error);
    return failure("Could not create the task. Please try again.");
  }

  revalidatePath("/tasks");
  revalidatePath("/");
  if (data.loanId) revalidatePath(`/loans/${data.loanId}`);
  if (data.clientId) revalidatePath(`/clients/${data.clientId}`);
  return { ok: true, message: "Task created." };
}

export async function updateTask(
  taskId: string,
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const parsed = taskSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return failure(parsed.error);

  const { status, ...rest } = parsed.data;

  try {
    await db.task.update({
      where: { id: taskId },
      data: {
        ...nullify(rest),
        status: status ?? "OPEN",
        completedAt: status === "DONE" ? new Date() : null,
      },
    });
  } catch (error) {
    console.error("updateTask failed", error);
    return failure("Could not save the task. Please try again.");
  }

  revalidatePath("/tasks");
  revalidatePath("/");
  return { ok: true, message: "Task saved." };
}

export async function setTaskStatus(taskId: string, status: TaskStatus) {
  const task = await db.task.findUnique({
    where: { id: taskId },
    select: { loanId: true, clientId: true, title: true, status: true },
  });
  if (!task || task.status === status) return;

  await db.task.update({
    where: { id: taskId },
    data: { status, completedAt: status === "DONE" ? new Date() : null },
  });

  if (status === "DONE" && (task.loanId || task.clientId)) {
    await db.activity.create({
      data: {
        loanId: task.loanId,
        clientId: task.clientId,
        type: "TASK_COMPLETED",
        message: `Task completed: ${task.title}`,
      },
    });
  }

  revalidatePath("/tasks");
  revalidatePath("/");
  if (task.loanId) revalidatePath(`/loans/${task.loanId}`);
  if (task.clientId) revalidatePath(`/clients/${task.clientId}`);
}

export async function deleteTask(taskId: string) {
  const task = await db.task.delete({
    where: { id: taskId },
    select: { loanId: true, clientId: true },
  });
  revalidatePath("/tasks");
  revalidatePath("/");
  if (task.loanId) revalidatePath(`/loans/${task.loanId}`);
  if (task.clientId) revalidatePath(`/clients/${task.clientId}`);
}

// ---------------------------------------------------------------------------
// Referral partners
// ---------------------------------------------------------------------------

const partnerSchema = z.object({
  name: requiredText,
  company: optionalText,
  type: z.enum(PartnerType),
  email: optionalEmail,
  phone: optionalText,
  notes: optionalText,
  active: checkbox,
});

export async function createPartner(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const parsed = partnerSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return failure(parsed.error);

  let partnerId: string;
  try {
    const partner = await db.referralPartner.create({
      data: parsed.data,
      select: { id: true },
    });
    partnerId = partner.id;
  } catch (error) {
    console.error("createPartner failed", error);
    return failure("Could not create the partner. Please try again.");
  }

  revalidatePath("/partners");
  redirect(`/partners/${partnerId}`);
}

export async function updatePartner(
  partnerId: string,
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const parsed = partnerSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return failure(parsed.error);

  try {
    await db.referralPartner.update({
      where: { id: partnerId },
      data: nullify(parsed.data),
    });
  } catch (error) {
    console.error("updatePartner failed", error);
    return failure("Could not save the partner. Please try again.");
  }

  revalidatePath("/partners");
  revalidatePath(`/partners/${partnerId}`);
  return { ok: true, message: "Partner saved." };
}

export async function deletePartner(partnerId: string) {
  await db.referralPartner.delete({ where: { id: partnerId } });
  revalidatePath("/partners");
  redirect("/partners");
}
