import type { Metadata } from "next";

import { LoginForm } from "@/components/login-form";

export const metadata: Metadata = { title: "Sign in · Mortgage CRM" };
export const dynamic = "force-dynamic";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;

  return (
    <div className="flex min-h-[70vh] items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex flex-col items-center text-center">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600 text-lg font-bold text-white">
            M
          </span>
          <h1 className="mt-4 text-xl font-semibold tracking-tight text-slate-900">
            Sign in
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Mortgage CRM — pipeline, clients, and loan files.
          </p>
        </div>

        <div className="card p-6">
          <LoginForm redirectTo={next} />
        </div>

        <p className="mt-4 text-center text-xs text-slate-400">
          Accounts are created from the command line with{" "}
          <code className="rounded bg-slate-100 px-1 py-0.5">npm run create-user</code>.
        </p>
      </div>
    </div>
  );
}
