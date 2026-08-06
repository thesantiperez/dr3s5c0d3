import "dotenv/config";
import { createInterface } from "node:readline/promises";
import { stdin, stdout } from "node:process";
import { PrismaPg } from "@prisma/adapter-pg";

import { PrismaClient } from "../src/generated/prisma/client";
import { hashPassword, validatePasswordStrength } from "../src/lib/password";

/**
 * Creates (or updates) a login account.
 *
 *   npm run create-user
 *   npm run create-user -- --email you@example.com --name "Your Name" --password "…"
 *
 * Passing --password is handy for scripted setup but leaves the password in
 * your shell history; prefer the interactive prompt where you can.
 */

const connectionString =
  process.env.DATABASE_URL ||
  process.env.POSTGRES_PRISMA_URL ||
  process.env.POSTGRES_URL;
if (!connectionString) {
  console.error("DATABASE_URL is not set. Copy .env.example to .env first.");
  process.exit(1);
}

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });

function readFlag(name: string): string | undefined {
  const index = process.argv.indexOf(`--${name}`);
  return index !== -1 ? process.argv[index + 1] : undefined;
}

async function main() {
  const rl = createInterface({ input: stdin, output: stdout });

  try {
    const email = (readFlag("email") ?? (await rl.question("Email: "))).trim().toLowerCase();
    if (!email.includes("@")) throw new Error("That does not look like an email address.");

    const existing = await db.user.findUnique({
      where: { email },
      select: { id: true, name: true, passwordHash: true },
    });

    if (existing?.passwordHash) {
      const answer = (
        await rl.question(`${email} already has a password. Reset it? (y/N) `)
      ).trim().toLowerCase();
      if (answer !== "y" && answer !== "yes") {
        console.log("Nothing changed.");
        return;
      }
    }

    const name =
      readFlag("name") ??
      existing?.name ??
      (await rl.question("Full name: ")).trim();
    if (!name) throw new Error("A name is required.");

    const title = readFlag("title") ?? "Loan Officer";
    const role = readFlag("role") === "LOAN_OFFICER" ? "LOAN_OFFICER" : "ADMIN";

    let password = readFlag("password");
    if (!password) {
      password = await rl.question("Password (min 10 chars, letter + number): ");
      const again = await rl.question("Confirm password: ");
      if (password !== again) throw new Error("The passwords do not match.");
    }

    const strengthError = validatePasswordStrength(password);
    if (strengthError) throw new Error(strengthError);

    const passwordHash = await hashPassword(password);

    const user = await db.user.upsert({
      where: { email },
      create: { email, name, title, role, passwordHash, active: true },
      update: { name, passwordHash, active: true },
      select: { id: true, email: true, name: true, role: true },
    });

    console.log(
      `\n✓ ${existing ? "Updated" : "Created"} ${user.name} <${user.email}> (${user.role}).`,
    );
    console.log("  You can now sign in at /login.");
  } finally {
    rl.close();
  }
}

main()
  .catch((error) => {
    console.error(`\n✗ ${error instanceof Error ? error.message : String(error)}`);
    process.exit(1);
  })
  .finally(async () => {
    await db.$disconnect();
  });
