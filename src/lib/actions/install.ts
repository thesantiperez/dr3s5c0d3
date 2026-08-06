"use server";

import { Client } from "pg";

import { MISSING_DATABASE_URL_MESSAGE, resolveDirectDatabaseUrl } from "@/lib/env";
import { SCHEMA_SQL } from "@/lib/schema-sql";
import type { ActionResult } from "@/lib/validation";

/**
 * Creates the database tables from the setup page, so standing the app up does
 * not require a terminal or pasting SQL into a database console.
 *
 * Uses `pg` directly rather than Prisma because the schema is many statements
 * and Prisma's raw helpers only run one at a time.
 */
export async function installSchema(): Promise<ActionResult> {
  const connectionString = resolveDirectDatabaseUrl();
  if (!connectionString) {
    return { ok: false, error: MISSING_DATABASE_URL_MESSAGE };
  }

  const isLocal =
    connectionString.includes("localhost") || connectionString.includes("127.0.0.1");

  const client = new Client({
    connectionString,
    // Managed Postgres requires TLS but often presents a chain Node has no
    // root for; local databases generally have TLS off entirely.
    ssl: isLocal ? undefined : { rejectUnauthorized: false },
    connectionTimeoutMillis: 15_000,
  });

  try {
    await client.connect();

    // Refuse if the app's tables already exist — this must never be able to
    // run over a database that already holds loan files.
    const existing = await client.query<{ exists: boolean }>(
      `SELECT EXISTS (
         SELECT 1 FROM information_schema.tables
         WHERE table_schema = 'public' AND table_name = 'Loan'
       ) AS exists`,
    );

    if (existing.rows[0]?.exists) {
      return { ok: false, error: "The tables already exist — nothing to install." };
    }

    await client.query(SCHEMA_SQL);
  } catch (error) {
    console.error("installSchema failed", error);
    const detail =
      error instanceof Error ? error.message.split("\n")[0] : "Unknown error";
    return { ok: false, error: `Could not create the tables: ${detail}` };
  } finally {
    await client.end().catch(() => {});
  }

  return { ok: true, message: "Tables created." };
}
