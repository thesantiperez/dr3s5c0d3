import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";
import { MISSING_DATABASE_URL_MESSAGE, resolveDatabaseUrl } from "@/lib/env";

type Client = PrismaClient;

function createPrismaClient(): Client {
  const connectionString = resolveDatabaseUrl();
  if (!connectionString) throw new Error(MISSING_DATABASE_URL_MESSAGE);

  return new PrismaClient({
    adapter: new PrismaPg({ connectionString }),
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });
}

// Next.js hot-reloads modules in dev, which would otherwise open a new pool on
// every edit until Postgres refuses connections.
const globalForPrisma = globalThis as unknown as { prisma?: Client };

let client: Client | undefined = globalForPrisma.prisma;

/**
 * Built on first use rather than at import time, so a missing or wrong
 * connection string surfaces as a handled error on the setup page instead of
 * crashing every route.
 */
function getClient(): Client {
  if (!client) {
    client = createPrismaClient();
    if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = client;
  }
  return client;
}

export const db = new Proxy({} as Client, {
  get(_target, prop, receiver) {
    return Reflect.get(getClient(), prop, receiver);
  },
});
