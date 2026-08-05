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
  optionalInt,
  optionalNumber,
  optionalText,
  requiredText,
} from "@/lib/validation";
import { ClientStatus } from "@/generated/prisma/enums";

const clientFormSchema = z.object({
  firstName: requiredText,
  lastName: requiredText,
  email: optionalEmail,
  phone: optionalText,
  altPhone: optionalText,
  status: z.enum(ClientStatus),

  dateOfBirth: optionalDate,
  ssnLast4: z.preprocess(
    (value) => (typeof value === "string" && value.trim() === "" ? undefined : value),
    z
      .string()
      .regex(/^\d{4}$/, "Enter the last 4 digits only")
      .optional(),
  ),
  maritalStatus: optionalText,

  street: optionalText,
  city: optionalText,
  state: optionalText,
  zip: optionalText,

  employer: optionalText,
  jobTitle: optionalText,
  yearsEmployed: optionalNumber,
  annualIncome: optionalNumber,
  monthlyDebts: optionalNumber,
  creditScore: z.preprocess(
    (value) => (typeof value === "string" && value.trim() === "" ? undefined : value),
    optionalInt,
  ),
  firstTimeBuyer: checkbox,

  preferredContact: optionalText,
  background: optionalText,
  referralPartnerId: optionalId,
});

function parseClientForm(formData: FormData) {
  const parsed = clientFormSchema.safeParse(Object.fromEntries(formData));
  if (parsed.success && parsed.data.creditScore !== undefined) {
    const score = parsed.data.creditScore;
    if (score < 300 || score > 850) {
      return {
        success: false as const,
        error: new z.ZodError([
          {
            code: "custom" as const,
            path: ["creditScore"],
            message: "Credit score must be between 300 and 850",
            input: score,
          },
        ]),
      };
    }
  }
  return parsed;
}

export async function createClient(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const parsed = parseClientForm(formData);
  if (!parsed.success) return failure(parsed.error);

  let clientId: string;
  try {
    const client = await db.client.create({
      data: {
        ...parsed.data,
        activities: {
          create: {
            type: "CLIENT_CREATED",
            message: `${parsed.data.firstName} ${parsed.data.lastName} added to the CRM`,
          },
        },
      },
      select: { id: true },
    });
    clientId = client.id;
  } catch (error) {
    console.error("createClient failed", error);
    return failure("Could not create the client. Please try again.");
  }

  revalidatePath("/clients");
  revalidatePath("/");
  redirect(`/clients/${clientId}`);
}

export async function updateClient(
  clientId: string,
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const parsed = parseClientForm(formData);
  if (!parsed.success) return failure(parsed.error);

  try {
    await db.client.update({
      where: { id: clientId },
      data: nullify(parsed.data),
    });
  } catch (error) {
    console.error("updateClient failed", error);
    return failure("Could not save the client. Please try again.");
  }

  revalidatePath(`/clients/${clientId}`);
  revalidatePath("/clients");
  return { ok: true, message: "Client saved." };
}

export async function deleteClient(clientId: string) {
  await db.client.delete({ where: { id: clientId } });
  revalidatePath("/clients");
  revalidatePath("/loans");
  revalidatePath("/");
  redirect("/clients");
}
