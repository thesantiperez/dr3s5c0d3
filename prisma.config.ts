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

if (!migrationUrl) {
  throw new Error(
    "No database connection string found. Set DATABASE_URL in .env (copy .env.example), " +
      "or connect a Supabase database through the Vercel marketplace.",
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
