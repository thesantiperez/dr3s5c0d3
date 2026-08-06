/**
 * Resolves the database connection string.
 *
 * Deploying through Vercel's Supabase integration creates the database and
 * injects its own variable names rather than DATABASE_URL, so those are
 * accepted as fallbacks. That means a marketplace deploy needs no connection
 * string pasted by hand at all.
 *
 * Order of preference:
 *   DATABASE_URL           set by hand — always wins
 *   POSTGRES_PRISMA_URL    Vercel/Supabase, pooled and Prisma-flavoured
 *   POSTGRES_URL           Vercel/Supabase, pooled
 */
export function resolveDatabaseUrl(): string | null {
  const url =
    process.env.DATABASE_URL ||
    process.env.POSTGRES_PRISMA_URL ||
    process.env.POSTGRES_URL ||
    null;

  return url && url.trim() !== "" ? url.trim() : null;
}

/**
 * Connection used for schema changes. Pooled connections in transaction mode
 * cannot run DDL, so prefer a direct one when the platform offers it.
 */
export function resolveDirectDatabaseUrl(): string | null {
  const url =
    process.env.DIRECT_URL ||
    process.env.POSTGRES_URL_NON_POOLING ||
    resolveDatabaseUrl();

  return url && url.trim() !== "" ? url.trim() : null;
}

export const MISSING_DATABASE_URL_MESSAGE =
  "No database connection string found. Set DATABASE_URL, or connect a Supabase " +
  "database through the Vercel marketplace and redeploy.";
