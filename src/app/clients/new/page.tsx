import Link from "next/link";

import { db } from "@/lib/db";
import { PageHeader } from "@/components/ui";
import { ClientForm } from "@/components/client-form";

export const dynamic = "force-dynamic";

export default async function NewClientPage() {
  const partners = await db.referralPartner.findMany({
    where: { active: true },
    orderBy: { name: "asc" },
    select: { id: true, name: true, company: true },
  });

  return (
    <>
      <PageHeader
        title="New client"
        subtitle="Add a borrower to the CRM."
        actions={
          <Link href="/clients" className="btn-secondary">
            Back to clients
          </Link>
        }
      />
      <ClientForm
        mode="create"
        partners={partners.map((partner) => ({
          value: partner.id,
          label: partner.company ? `${partner.name} — ${partner.company}` : partner.name,
        }))}
      />
    </>
  );
}
