import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { db } from "@/lib/db";
import { describeDatabaseEnv, resolveDatabaseUrl } from "@/lib/env";
import { SetupForm } from "@/components/setup-form";
import { InstallSchemaPanel } from "@/components/install-panel";
import { CheckIcon, XIcon } from "@/components/icons";

export const metadata: Metadata = { title: "Set up · Mortgage CRM" };
export const dynamic = "force-dynamic";

type State = "no-database" | "no-tables" | "ready" | "done";

/**
 * First-run setup. Works out for itself which of the three things is missing —
 * a database, the tables, or an account — and offers only that. Redirects away
 * entirely once an account exists, so the route closes itself.
 */
export default async function SetupPage() {
  let state: State = "ready";
  let detail: string | null = null;

  if (!resolveDatabaseUrl()) {
    state = "no-database";
  } else {
    try {
      const accounts = await db.user.count({ where: { passwordHash: { not: null } } });
      state = accounts > 0 ? "done" : "ready";
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown database error";

      // Match against the whole message: Prisma's first line is only
      // "Invalid `prisma.user.count()` invocation:" and the reason follows it.
      state = /does not exist|undefined table|P2021/i.test(message)
        ? "no-tables"
        : "no-database";

      // Show the last meaningful line — that is the part worth reading.
      const lines = message
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean);
      detail = lines[lines.length - 1] ?? message;
    }
  }

  // Outside the try: redirect() signals by throwing, and a catch would swallow
  // it and leave setup permanently open.
  if (state === "done") redirect("/login");

  return (
    <div className="flex min-h-[70vh] items-center justify-center px-4 py-10">
      <div className="w-full max-w-lg">
        <div className="mb-6 flex flex-col items-center text-center">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-accent-500 text-lg font-bold text-white">
            M
          </span>
          <h1 className="mt-4 text-xl font-semibold tracking-tight text-base-50">
            Set up your CRM
          </h1>
          <p className="mt-1 text-sm text-base-400">
            Three things need to be true. Whatever is missing is below.
          </p>
        </div>

        <Steps state={state} />

        {state === "no-database" ? (
          <div className="card mt-5 border-stop-500/40 p-6">
            <div className="flex items-start gap-3">
              <span className="mt-0.5 text-stop-500">
                <XIcon size={20} />
              </span>
              <div className="min-w-0">
                <h2 className="text-sm font-semibold text-stop-400">
                  No database connected
                </h2>
                <p className="mt-2 text-sm text-base-300">
                  In your Vercel project, open{" "}
                  <strong className="text-base-100">Storage</strong> and add a{" "}
                  <strong className="text-base-100">Supabase</strong> database. Vercel
                  creates it and fills in the credentials for you — nothing to copy.
                </p>
                <p className="mt-2 text-sm text-base-300">
                  Then <strong className="text-base-100">redeploy</strong> (Deployments →
                  ⋯ → Redeploy) and reload this page. New settings only reach the app on
                  a fresh deployment.
                </p>
                {detail ? (
                  <p className="mt-3 rounded-lg bg-base-900 p-2 font-mono text-xs break-words text-base-400">
                    {detail}
                  </p>
                ) : null}

                <EnvDiagnostic />
              </div>
            </div>
          </div>
        ) : null}

        {state === "no-tables" ? <InstallSchemaPanel /> : null}

        {state === "ready" ? (
          <>
            <div className="card mt-5 p-6">
              <h2 className="mb-4 text-sm font-semibold text-base-50">
                Create your account
              </h2>
              <SetupForm />
            </div>
            <p className="mt-4 flex items-start justify-center gap-2 text-xs text-base-500">
              <span className="mt-0.5 text-go-400">
                <CheckIcon size={14} />
              </span>
              <span>Database connected and tables found. One step to go.</span>
            </p>
          </>
        ) : null}

        <p className="mt-6 text-center text-xs text-base-500">
          Already set up?{" "}
          <Link href="/login" className="text-accent-400 hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}

/**
 * Lists which database-ish environment variables the platform actually set.
 * Names only — a connection string contains the database password, so values
 * are never rendered.
 */
function EnvDiagnostic() {
  const vars = describeDatabaseEnv();

  return (
    <details className="mt-4 rounded-lg bg-base-900 p-3">
      <summary className="cursor-pointer text-xs font-medium text-base-300">
        What the app can see ({vars.length} database{" "}
        {vars.length === 1 ? "setting" : "settings"})
      </summary>

      {vars.length === 0 ? (
        <p className="mt-2 text-xs text-base-400">
          No database settings at all. Either the database was never attached to
          this project, or it was added after the current deployment was built —
          redeploy to pick it up.
        </p>
      ) : (
        <>
          <ul className="mt-2 space-y-1">
            {vars.map((entry) => (
              <li
                key={entry.name}
                className="flex items-start gap-2 font-mono text-xs text-base-300"
              >
                <span className={entry.looksLikeUrl ? "text-go-400" : "text-base-500"}>
                  {entry.looksLikeUrl ? "✓" : "·"}
                </span>
                <span className="break-all">{entry.name}</span>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-base-500">
            ✓ marks a value that looks like a Postgres connection string. Values
            are never shown — they contain your database password.
          </p>
        </>
      )}
    </details>
  );
}

/** Three-step progress so it is obvious how much is left. */
function Steps({ state }: { state: State }) {
  const order: State[] = ["no-database", "no-tables", "ready"];
  const current = order.indexOf(state);

  const steps = [
    { label: "Database connected" },
    { label: "Tables created" },
    { label: "Account created" },
  ];

  return (
    <ol className="flex items-center justify-center gap-2">
      {steps.map((step, index) => {
        const done = index < current;
        const active = index === current;

        return (
          <li key={step.label} className="flex items-center gap-2">
            <div className="flex flex-col items-center gap-1.5">
              {done ? (
                <span className="text-go-400">
                  <CheckIcon size={20} />
                </span>
              ) : active ? (
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-accent-500 ring-4 ring-accent-500/25">
                  <span className="h-1.5 w-1.5 rounded-full bg-white" />
                </span>
              ) : (
                <span className="flex h-5 w-5 items-center justify-center">
                  <span className="h-2 w-2 rounded-full bg-base-700" />
                </span>
              )}
              <span
                className={`text-[10px] whitespace-nowrap ${
                  active
                    ? "font-semibold text-accent-300"
                    : done
                      ? "text-base-300"
                      : "text-base-500"
                }`}
              >
                {step.label}
              </span>
            </div>
            {index < steps.length - 1 ? (
              <span
                className={`-mt-4 h-1 w-8 rounded-full ${
                  index < current ? "bg-go-500" : "bg-base-700"
                }`}
              />
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}
