import Link from "next/link";
import { notFound } from "next/navigation";

import { db } from "@/lib/db";
import {
  LOAN_STAGE_META,
  LOAN_STATUS_META,
  LOAN_TYPE_META,
  PARTNER_TYPE_LABELS,
} from "@/lib/constants";
import { formatCurrency, formatDate, formatPhone, fullName, toNumber } from "@/lib/format";
import { Badge, Card, EmptyState, PageHeader, StatCard } from "@/components/ui";
import { EditPartnerForm } from "@/components/partner-form";

export const dynamic = "force-dynamic";

export default async function PartnerDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const partner = await db.referralPartner.findUnique({
    where: { id },
    include: {
      loans: {
        orderBy: { createdAt: "desc" },
        include: { client: { select: { id: true, firstName: true, lastName: true } } },
      },
      clients: {
        orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
        select: { id: true, firstName: true, lastName: true, status: true },
      },
    },
  });

  if (!partner) notFound();

  const funded = partner.loans.filter((loan) => loan.status === "FUNDED");
  const fundedVolume = funded.reduce(
    (sum, loan) => sum + (toNumber(loan.loanAmount) ?? 0),
    0,
  );
  const conversion =
    partner.loans.length > 0
      ? Math.round((funded.length / partner.loans.length) * 100)
      : null;

  return (
    <>
      <PageHeader
        title={partner.name}
        subtitle={
          <span className="flex flex-wrap items-center gap-2">
            <Badge tone={partner.active ? "blue" : "slate"}>
              {PARTNER_TYPE_LABELS[partner.type]}
            </Badge>
            {partner.company ? <span>{partner.company}</span> : null}
            {!partner.active ? <Badge tone="slate">Inactive</Badge> : null}
          </span>
        }
        actions={
          <Link href="/partners" className="btn-secondary">
            All partners
          </Link>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Referred loans" value={partner.loans.length} tone="blue" />
        <StatCard label="Funded" value={funded.length} tone="emerald" />
        <StatCard
          label="Funded volume"
          value={formatCurrency(fundedVolume, { compact: true })}
          tone="emerald"
        />
        <StatCard
          label="Conversion"
          value={conversion !== null ? `${conversion}%` : "—"}
          hint="Funded / referred"
          tone="indigo"
        />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card title={`Referred loans (${partner.loans.length})`} bodyClassName="p-0">
            {partner.loans.length === 0 ? (
              <div className="p-5">
                <EmptyState
                  title="No referred loans yet"
                  description="Loans that name this partner as the referral source will show up here."
                />
              </div>
            ) : (
              <ul className="divide-y divide-base-800">
                {partner.loans.map((loan) => (
                  <li key={loan.id}>
                    <Link
                      href={`/loans/${loan.id}`}
                      className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 transition hover:bg-base-800/60"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-medium text-base-50">
                            {fullName(loan.client)}
                          </span>
                          <Badge tone={LOAN_STAGE_META[loan.stage].tone}>
                            {LOAN_STAGE_META[loan.stage].label}
                          </Badge>
                          {loan.status !== "ACTIVE" ? (
                            <Badge tone={LOAN_STATUS_META[loan.status].tone}>
                              {LOAN_STATUS_META[loan.status].label}
                            </Badge>
                          ) : null}
                        </div>
                        <p className="mt-0.5 text-xs text-base-400">
                          {loan.loanNumber} · {LOAN_TYPE_META[loan.loanType].short}
                          {loan.fundedDate ? ` · funded ${formatDate(loan.fundedDate)}` : ""}
                        </p>
                      </div>
                      <span className="text-sm font-semibold text-base-50">
                        {formatCurrency(loan.loanAmount)}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card title="Details">
            <EditPartnerForm partner={partner} />
          </Card>
        </div>

        <div className="space-y-6">
          <Card title="Contact">
            <dl className="space-y-2.5">
              <div>
                <dt className="text-xs font-medium text-base-400">Email</dt>
                <dd className="mt-0.5 text-sm text-base-50">
                  {partner.email ? (
                    <a href={`mailto:${partner.email}`} className="text-accent-400 hover:underline">
                      {partner.email}
                    </a>
                  ) : (
                    "—"
                  )}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-base-400">Phone</dt>
                <dd className="mt-0.5 text-sm text-base-50">
                  {formatPhone(partner.phone)}
                </dd>
              </div>
              {partner.notes ? (
                <div>
                  <dt className="text-xs font-medium text-base-400">Notes</dt>
                  <dd className="mt-0.5 text-sm whitespace-pre-wrap text-base-50">
                    {partner.notes}
                  </dd>
                </div>
              ) : null}
            </dl>
          </Card>

          <Card title={`Referred clients (${partner.clients.length})`}>
            {partner.clients.length === 0 ? (
              <p className="text-sm text-base-400">No clients attributed yet.</p>
            ) : (
              <ul className="space-y-2">
                {partner.clients.map((client) => (
                  <li key={client.id}>
                    <Link
                      href={`/clients/${client.id}`}
                      className="text-sm text-accent-400 hover:underline"
                    >
                      {fullName(client)}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </>
  );
}
