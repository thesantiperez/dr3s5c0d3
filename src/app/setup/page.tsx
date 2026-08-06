import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { db } from "@/lib/db";
import { SetupForm } from "@/components/setup-form";
import { CheckIcon, XIcon } from "@/components/icons";

export const metadata: Metadata = { title: "Set up · Mortgage CRM" };
export const dynamic = "force-dynamic";

/**
 * First-run setup. Only reachable while no account has a password — once one
 * exists this redirects to the sign-in page, so the route closes itself.
 */
export default async function SetupPage() {
  let ready = true;
  let dbError: string | null = null;
  let alreadySetUp = false;

  try {
    alreadySetUp =
      (await db.user.count({ where: { passwordHash: { not: null } } })) > 0;
  } catch (error) {
    // Most likely the tables have not been created yet.
    ready = false;
    dbError =
      error instanceof Error ? error.message.split("\n")[0] : "Unknown database error";
  }

  // Outside the try: redirect() signals by throwing, and a catch here would
  // swallow it and leave setup permanently open.
  if (alreadySetUp) redirect("/login");

  return (
    <div className="flex min-h-[70vh] items-center justify-center px-4">
      <div className="w-full max-w-md">
        <div className="mb-6 flex flex-col items-center text-center">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-accent-500 text-lg font-bold text-white">
            M
          </span>
          <h1 className="mt-4 text-xl font-semibold tracking-tight text-base-50">
            Set up your CRM
          </h1>
          <p className="mt-1 text-sm text-base-400">
            Create the first account. This page closes itself once you do.
          </p>
        </div>

        {ready ? (
          <>
            <div className="card p-6">
              <SetupForm />
            </div>
            <p className="mt-4 flex items-start gap-2 text-center text-xs text-base-500">
              <span className="mt-0.5 text-go-400">
                <CheckIcon size={14} />
              </span>
              <span className="text-left">
                Database connected and tables found. You are one step from being live.
              </span>
            </p>
          </>
        ) : (
          <div className="card border-stop-500/40 p-6">
            <div className="flex items-start gap-3">
              <span className="mt-0.5 text-stop-500">
                <XIcon size={20} />
              </span>
              <div className="min-w-0">
                <h2 className="text-sm font-semibold text-stop-400">
                  Cannot reach the database yet
                </h2>
                <p className="mt-1 text-sm text-base-300">
                  Two things cause this, in order of likelihood:
                </p>
                <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm text-base-300">
                  <li>
                    The tables have not been created. Open your Supabase project →{" "}
                    <strong className="text-base-100">SQL Editor</strong>, paste the
                    contents of{" "}
                    <code className="rounded bg-base-800 px-1 py-0.5 text-xs">
                      supabase-schema.sql
                    </code>{" "}
                    from the repository, and press Run.
                  </li>
                  <li>
                    <code className="rounded bg-base-800 px-1 py-0.5 text-xs">
                      DATABASE_URL
                    </code>{" "}
                    is wrong or missing. Check it is set, and that you replaced{" "}
                    <code className="rounded bg-base-800 px-1 py-0.5 text-xs">
                      [YOUR-PASSWORD]
                    </code>{" "}
                    with your real database password.
                  </li>
                </ol>
                {dbError ? (
                  <p className="mt-3 rounded-lg bg-base-900 p-2 font-mono text-xs break-words text-base-400">
                    {dbError}
                  </p>
                ) : null}
                <p className="mt-3 text-xs text-base-400">
                  Fix it and reload this page.
                </p>
              </div>
            </div>
          </div>
        )}

        <p className="mt-4 text-center text-xs text-base-500">
          Already set up?{" "}
          <Link href="/login" className="text-accent-400 hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
