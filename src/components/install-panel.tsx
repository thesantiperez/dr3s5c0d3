"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { installSchema } from "@/lib/actions/install";
import { FormMessage } from "@/components/form";
import { AlertIcon } from "@/components/icons";
import type { ActionResult } from "@/lib/validation";

/**
 * Offered when the database is reachable but empty. Creates the tables in
 * place so nobody has to open a SQL console.
 */
export function InstallSchemaPanel() {
  const router = useRouter();
  const [result, setResult] = useState<ActionResult | null>(null);
  const [pending, startTransition] = useTransition();

  return (
    <div className="card mt-5 border-wait-500/40 p-6">
      <div className="flex items-start gap-3">
        <span className="mt-0.5 text-wait-400">
          <AlertIcon size={20} />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="text-sm font-semibold text-wait-400">
            Database connected, but empty
          </h2>
          <p className="mt-2 text-sm text-base-300">
            The tables the CRM needs are not there yet. This creates them —
            loans, clients, checklists, tasks, notes, and partners. It takes a
            few seconds and only touches an empty database.
          </p>

          {result ? (
            <div className="mt-3">
              <FormMessage result={result} />
            </div>
          ) : null}

          <button
            type="button"
            className="btn-primary mt-4"
            disabled={pending}
            onClick={() =>
              startTransition(async () => {
                const outcome = await installSchema();
                setResult(outcome);
                // Re-render the page so it advances to the account step.
                if (outcome.ok) router.refresh();
              })
            }
          >
            {pending ? "Creating tables…" : "Create the tables"}
          </button>

          <p className="mt-3 text-xs text-base-500">
            Prefer to do it yourself? Paste{" "}
            <code className="rounded bg-base-800 px-1 py-0.5">supabase-schema.sql</code>{" "}
            from the repository into the Supabase SQL Editor instead.
          </p>
        </div>
      </div>
    </div>
  );
}
