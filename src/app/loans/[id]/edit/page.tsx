import Link from "next/link";
import { notFound } from "next/navigation";

import { db } from "@/lib/db";
import { fullName } from "@/lib/format";
import { PageHeader } from "@/components/ui";
import { LoanForm } from "@/components/loan-form";
import { DeleteLoanButton } from "@/components/loan-detail-widgets";

export const dynamic = "force-dynamic";

export default async function EditLoanPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const [loan, clients, officers, partners] = await Promise.all([
    db.loan.findUnique({
      where: { id },
      include: { client: { select: { firstName: true, lastName: true } } },
    }),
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

  if (!loan) notFound();

  return (
    <>
      <PageHeader
        title={`Edit ${loan.loanNumber}`}
        subtitle={fullName(loan.client)}
        actions={
          <>
            <Link href={`/loans/${loan.id}`} className="btn-secondary">
              Back to loan
            </Link>
            <DeleteLoanButton loanId={loan.id} loanNumber={loan.loanNumber} />
          </>
        }
      />

      <LoanForm
        mode="edit"
        loan={loan}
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
    </>
  );
}
