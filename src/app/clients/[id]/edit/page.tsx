import Link from "next/link";
import { notFound } from "next/navigation";

import { db } from "@/lib/db";
import { fullName } from "@/lib/format";
import { PageHeader } from "@/components/ui";
import { ClientForm } from "@/components/client-form";
import { DeleteClientButton } from "@/components/client-widgets";

export const dynamic = "force-dynamic";

export default async function EditClientPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const [client, partners] = await Promise.all([
    db.client.findUnique({
      where: { id },
      include: { _count: { select: { loans: true } } },
    }),
    db.referralPartner.findMany({
      where: { active: true },
      orderBy: { name: "asc" },
      select: { id: true, name: true, company: true },
    }),
  ]);

  if (!client) notFound();

  return (
    <>
      <PageHeader
        title={`Edit ${fullName(client)}`}
        actions={
          <>
            <Link href={`/clients/${client.id}`} className="btn-secondary">
              Back to client
            </Link>
            <DeleteClientButton
              clientId={client.id}
              name={fullName(client)}
              loanCount={client._count.loans}
            />
          </>
        }
      />
      <ClientForm
        mode="edit"
        client={client}
        partners={partners.map((partner) => ({
          value: partner.id,
          label: partner.company ? `${partner.name} — ${partner.company}` : partner.name,
        }))}
      />
    </>
  );
}
