import { SignJWT, jwtVerify } from "jose";

/**
 * Session handling. The session is a signed JWT in an httpOnly cookie, so
 * middleware can check it on the edge without a database round trip.
 *
 * This module is deliberately free of Node-only and Prisma imports so that
 * middleware can import it.
 */

export const SESSION_COOKIE = "mortgage_crm_session";
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 12; // 12 hours

export type SessionPayload = {
  userId: string;
  email: string;
  name: string;
  role: "ADMIN" | "LOAN_OFFICER";
};

function getSecret(): Uint8Array {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error(
      "AUTH_SECRET is missing or too short. Generate one with `openssl rand -base64 32` and set it in .env.",
    );
  }
  return new TextEncoder().encode(secret);
}

export async function createSessionToken(payload: SessionPayload): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE_SECONDS}s`)
    .sign(getSecret());
}

export async function verifySessionToken(
  token: string | undefined,
): Promise<SessionPayload | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, getSecret());
    if (
      typeof payload.userId !== "string" ||
      typeof payload.email !== "string" ||
      typeof payload.name !== "string"
    ) {
      return null;
    }
    return {
      userId: payload.userId,
      email: payload.email,
      name: payload.name,
      role: payload.role === "ADMIN" ? "ADMIN" : "LOAN_OFFICER",
    };
  } catch {
    // Expired, tampered with, or signed by a different secret.
    return null;
  }
}
