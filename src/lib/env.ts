/**
 * Resolves the database connection string.
 *
 * Hosting platforms inject Postgres credentials under names of their own
 * choosing — Vercel's Supabase integration uses POSTGRES_PRISMA_URL and
 * friends, and the exact set has changed over time. Rather than chase a list
 * of names, this falls back to recognising a connection string by its *shape*,
 * so a database attached through any integration is found.
 */

/** Names we prefer, most specific first. */
const RUNTIME_NAMES = [
  "DATABASE_URL",
  "POSTGRES_PRISMA_URL",
  "POSTGRES_URL",
  "DATABASE_POSTGRES_URL",
  "SUPABASE_DB_URL",
] as const;

/** Names suitable for schema changes — a pooled connection cannot run DDL. */
const DIRECT_NAMES = [
  "DIRECT_URL",
  "POSTGRES_URL_NON_POOLING",
  "DATABASE_URL_UNPOOLED",
  "POSTGRES_URL_NON_POOLED",
] as const;

const POSTGRES_URL_PATTERN = /^postgres(ql)?:\/\/\S+$/i;

function clean(value: string | undefined): string | null {
  const trimmed = value?.trim();
  return trimmed && POSTGRES_URL_PATTERN.test(trimmed) ? trimmed : null;
}

function firstNamed(names: readonly string[]): string | null {
  for (const name of names) {
    const value = clean(process.env[name]);
    if (value) return value;
  }
  return null;
}

/**
 * Last resort: any environment variable whose *value* is a Postgres URL.
 * Catches integrations that use a naming scheme we have not seen.
 */
function firstByShape(options: { pooled: boolean }): string | null {
  const matches: string[] = [];

  for (const [name, value] of Object.entries(process.env)) {
    const url = clean(value);
    if (!url) continue;
    // Shadow/base URLs are for tooling, not the app.
    if (/SHADOW|MIGRATE|TEMPLATE/i.test(name)) continue;
    matches.push(url);
  }

  if (matches.length === 0) return null;

  // Prefer a pooler for the app (port 6543 / "pooler" in the host) and a
  // non-pooled one for migrations.
  const looksPooled = (url: string) => /:6543|pgbouncer|pooler/i.test(url);
  const preferred = options.pooled
    ? matches.find(looksPooled)
    : matches.find((url) => !looksPooled(url));

  return preferred ?? matches[0];
}

export function resolveDatabaseUrl(): string | null {
  return firstNamed(RUNTIME_NAMES) ?? firstByShape({ pooled: true });
}

export function resolveDirectDatabaseUrl(): string | null {
  return (
    firstNamed(DIRECT_NAMES) ??
    firstByShape({ pooled: false }) ??
    resolveDatabaseUrl()
  );
}

/**
 * Names — never values — of environment variables that look database-related,
 * so the setup page can show what the platform actually provided when nothing
 * usable was found. Values are deliberately never returned; a connection
 * string contains the database password.
 */
export function describeDatabaseEnv(): { name: string; looksLikeUrl: boolean }[] {
  return Object.entries(process.env)
    .filter(
      ([name, value]) =>
        // By name for the obvious ones, and by value so a connection string
        // under an unexpected name still shows up in the diagnostic.
        /POSTGRES|DATABASE|SUPABASE|PG[_A-Z]/i.test(name) || Boolean(clean(value)),
    )
    .map(([name, value]) => ({ name, looksLikeUrl: Boolean(clean(value)) }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

export const MISSING_DATABASE_URL_MESSAGE =
  "No database connection string found. Connect a Supabase database from your " +
  "Vercel project's Storage tab, then redeploy.";
