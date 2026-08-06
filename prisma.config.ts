import "dotenv/config";
import { defineConfig } from "prisma/config";

/**
 * Prisma 7 keeps connection URLs out of schema.prisma. This is what the CLI
 * (migrate / db push / studio) connects with; the running app connects through
 * the driver adapter in src/lib/db.ts instead.
 *
 * Accepts the variable names Vercel's Supabase integration injects as well as
 * DATABASE_URL, so the CLI works against a marketplace-provisioned database
 * without anything being renamed by hand. Migrations prefer a direct
 * connection because pooled ones in transaction mode cannot run DDL.
 */
const migrationUrl =
  process.env.DIRECT_URL ||
  process.env.POSTGRES_URL_NON_POOLING ||
  process.env.DATABASE_URL ||
  process.env.POSTGRES_PRISMA_URL ||
  process.env.POSTGRES_URL;

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  /**
   * Only set when a URL is actually available.
   *
   * `prisma generate` — which runs during every build — needs the schema, not
   * a database. Throwing or passing an empty datasource here breaks the build
   * on hosts where the database is attached *after* the first deploy, which is
   * exactly how Vercel + Supabase works. Commands that genuinely need a
   * connection (migrate, db push, studio) still fail with their own clear
   * message when it is missing.
   */
  ...(migrationUrl ? { datasource: { url: migrationUrl } } : {}),
});
