import "dotenv/config";
import { defineConfig } from "prisma/config";

/**
 * Prisma 7 keeps connection URLs out of schema.prisma. This config is what the
 * CLI (migrate / db push / studio) connects with; the running app connects
 * through the driver adapter in src/lib/db.ts instead.
 *
 * On Supabase the app should use the pooled connection (DATABASE_URL) while
 * migrations need a direct one, since PgBouncer in transaction mode cannot run
 * DDL — hence DIRECT_URL takes precedence here when it is set.
 */
const migrationUrl = process.env.DIRECT_URL || process.env.DATABASE_URL;

if (!migrationUrl) {
  throw new Error(
    "DATABASE_URL is not set. Copy .env.example to .env and fill in your Postgres connection string.",
  );
}

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    url: migrationUrl,
  },
});
