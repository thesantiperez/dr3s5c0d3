import Link from "next/link";

import { db } from "@/lib/db";
import { fullName } from "@/lib/format";
import { EmptyState, PageHeader } from "@/components/ui";
import { LoanForm } from "@/components/loan-form";

export const dynamic = "force-dynamic";

export default async function NewLoanPage({
  searchParams,
}: {
  searchParams: Promise<{ clientId?: string }>;
}) {
  const { clientId } = await searchParams;

  const [clients, officers, partners] = await Promise.all([
    db.client.findMany({
      orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
      select: { id: true, firstName: true, lastName: true },
    }),
    db.user.findMany({
      where: { active: true },
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
    db.referralPartner.findMany({
      where: { active: true },
      orderBy: { name: "asc" },
      select: { id: true, name: true, company: true },
    }),
  ]);

  return (
    <>
      <PageHeader
        title="New loan"
        subtitle="Start a file and its closing checklist."
        actions={
          <Link href="/loans" className="btn-secondary">
            Back to loans
          </Link>
        }
      />

      {clients.length === 0 ? (
        <EmptyState
          title="Add a borrower first"
          description="A loan needs a borrower. Create the client record, then come back here."
          action={
            <Link href="/clients/new" className="btn-primary">
              New Client
            </Link>
          }
        />
      ) : (
        <LoanForm
          mode="create"
          loan={clientId ? { clientId } : undefined}
          clients={clients.map((client) => ({
            value: client.id,
            label: fullName(client),
          }))}
          officers={officers.map((officer) => ({
            value: officer.id,
            label: officer.name,
          }))}
          partners={partners.map((partner) => ({
            value: partner.id,
            label: partner.company ? `${partner.name} — ${partner.company}` : partner.name,
          }))}
        />
      )}
    </>
  );
}
