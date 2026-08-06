"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";

import { db } from "@/lib/db";
import { verifyPassword, hashPassword, validatePasswordStrength } from "@/lib/password";
import {
  SESSION_COOKIE,
  SESSION_MAX_AGE_SECONDS,
  createSessionToken,
} from "@/lib/session";
import { getCurrentUser } from "@/lib/auth";
import type { ActionResult } from "@/lib/validation";

const loginSchema = z.object({
  email: z.string().trim().min(1, "Enter your email").toLowerCase(),
  password: z.string().min(1, "Enter your password"),
  redirectTo: z.string().optional(),
});

/** Deliberately vague so the form cannot be used to enumerate accounts. */
const BAD_CREDENTIALS = "That email and password combination is not recognised.";

export async function login(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  // Echoed back on failure so the field is not cleared. Never the password.
  const typedEmail = String(formData.get("email") ?? "");

  const parsed = loginSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? BAD_CREDENTIALS,
      values: { email: typedEmail },
    };
  }

  const { email, password, redirectTo } = parsed.data;
  let destination = "/";

  try {
    const user = await db.user.findUnique({
      where: { email },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        active: true,
        passwordHash: true,
      },
    });

    const valid = await verifyPassword(password, user?.passwordHash ?? null);
    if (!user || !valid || !user.active) {
      return { ok: false, error: BAD_CREDENTIALS, values: { email: typedEmail } };
    }

    const token = await createSessionToken({
      userId: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
    });

    const store = await cookies();
    store.set(SESSION_COOKIE, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: SESSION_MAX_AGE_SECONDS,
    });

    await db.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    // Only ever redirect within this app.
    if (redirectTo && redirectTo.startsWith("/") && !redirectTo.startsWith("//")) {
      destination = redirectTo;
    }
  } catch (error) {
    console.error("login failed", error);
    return {
      ok: false,
      error:
        "Could not sign in. Check that the database is reachable and AUTH_SECRET is set.",
      values: { email: typedEmail },
    };
  }

  redirect(destination);
}

export async function logout() {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
  redirect("/login");
}

const firstUserSchema = z
  .object({
    name: z.string().trim().min(1, "Enter your name").max(120),
    email: z.string().trim().toLowerCase().pipe(z.email("Enter a valid email address")),
    password: z.string().min(1, "Choose a password"),
    confirmPassword: z.string().min(1, "Confirm your password"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "The passwords do not match",
    path: ["confirmPassword"],
  });

/**
 * Creates the very first account, so a fresh deployment can be set up from a
 * browser without a terminal. Refuses to run once any account exists, which
 * closes the route permanently after setup.
 */
export async function createFirstUser(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  // Echoed back on failure so a rejected form keeps what was typed.
  const typed = {
    name: String(formData.get("name") ?? ""),
    email: String(formData.get("email") ?? ""),
  };

  const parsed = firstUserSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Check the form.",
      values: typed,
    };
  }

  const { name, email, password } = parsed.data;

  const strengthError = validatePasswordStrength(password);
  if (strengthError) return { ok: false, error: strengthError, values: typed };

  try {
    // Re-check inside the request: the page guard alone would race two tabs.
    const existing = await db.user.count({ where: { passwordHash: { not: null } } });
    if (existing > 0) {
      return {
        ok: false,
        error:
          "An account already exists, so setup is closed. Sign in instead, or use `npm run create-user` to add another person.",
        values: typed,
      };
    }

    await db.user.create({
      data: {
        name,
        email,
        title: "Broker",
        role: "ADMIN",
        active: true,
        passwordHash: await hashPassword(password),
      },
    });
  } catch (error) {
    console.error("createFirstUser failed", error);
    return {
      ok: false,
      error:
        "Could not create the account. Check that DATABASE_URL is reachable and the tables have been created.",
      values: typed,
    };
  }

  redirect("/login?created=1");
}

const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Enter your current password"),
    newPassword: z.string().min(1, "Enter a new password"),
    confirmPassword: z.string().min(1, "Confirm your new password"),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "The new passwords do not match",
    path: ["confirmPassword"],
  });

export async function changePassword(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const session = await getCurrentUser();
  if (!session) return { ok: false, error: "You are signed out. Sign in again." };

  const parsed = changePasswordSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the form." };
  }

  const { currentPassword, newPassword } = parsed.data;

  const strengthError = validatePasswordStrength(newPassword);
  if (strengthError) return { ok: false, error: strengthError };

  try {
    const user = await db.user.findUnique({
      where: { id: session.userId },
      select: { passwordHash: true },
    });

    if (!user || !(await verifyPassword(currentPassword, user.passwordHash))) {
      return { ok: false, error: "Your current password is not correct." };
    }

    await db.user.update({
      where: { id: session.userId },
      data: { passwordHash: await hashPassword(newPassword) },
    });
  } catch (error) {
    console.error("changePassword failed", error);
    return { ok: false, error: "Could not change the password. Please try again." };
  }

  return { ok: true, message: "Password updated." };
}
