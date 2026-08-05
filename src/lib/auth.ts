import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";

import {
  SESSION_COOKIE,
  type SessionPayload,
  verifySessionToken,
} from "@/lib/session";

/**
 * Server-side session helpers. Deduped per request with React `cache` so a page
 * can call getCurrentUser() in several places without extra work.
 */

export const getCurrentUser = cache(async (): Promise<SessionPayload | null> => {
  const store = await cookies();
  return verifySessionToken(store.get(SESSION_COOKIE)?.value);
});

/** Use in any page or action that must not run for a signed-out visitor. */
export async function requireUser(): Promise<SessionPayload> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}
