import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { db } from "@/lib/db";
import { LoginForm } from "@/components/login-form";
import { CheckIcon } from "@/components/icons";

export const metadata: Metadata = { title: "Sign in · Mortgage CRM" };
export const dynamic = "force-dynamic";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; created?: string }>;
}) {
  const { next, created } = await searchParams;

  // A brand-new deployment has no accounts yet — send them to setup instead of
  // a sign-in form nobody can get through.
  let needsSetup = false;
  try {
    needsSetup = (await db.user.count({ where: { passwordHash: { not: null } } })) === 0;
  } catch {
    // Database unreachable; let the setup page explain what is wrong.
    needsSetup = true;
  }
  if (needsSetup) redirect("/setup");

  return (
    <div className="flex min-h-[70vh] items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex flex-col items-center text-center">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-accent-500 text-lg font-bold text-white">
            M
          </span>
          <h1 className="mt-4 text-xl font-semibold tracking-tight text-base-50">
            Sign in
          </h1>
          <p className="mt-1 text-sm text-base-400">
            Mortgage CRM — pipeline, clients, and loan files.
          </p>
        </div>

        {created ? (
          <p className="mb-4 flex items-center gap-2 rounded-lg bg-go-500/10 px-3 py-2 text-sm text-go-400 ring-1 ring-go-500/30 ring-inset">
            <CheckIcon size={16} />
            Account created — sign in below.
          </p>
        ) : null}

        <div className="card p-6">
          <LoginForm redirectTo={next} />
        </div>

        <p className="mt-4 text-center text-xs text-base-500">
          Accounts are created from the command line with{" "}
          <code className="rounded bg-base-800 px-1 py-0.5">npm run create-user</code>.
        </p>
      </div>
    </div>
  );
}
