import Link from "next/link";

import { db } from "@/lib/db";
import { PARTNER_TYPE_LABELS } from "@/lib/constants";
import { formatCurrency, formatPhone, toNumber } from "@/lib/format";
import { Badge, Card, EmptyState, PageHeader } from "@/components/ui";
import { NewPartnerForm } from "@/components/partner-form";

export const dynamic = "force-dynamic";

export default async function PartnersPage() {
  const partners = await db.referralPartner.findMany({
    orderBy: [{ active: "desc" }, { name: "asc" }],
    include: {
      loans: { select: { id: true, status: true, loanAmount: true } },
      _count: { select: { clients: true } },
    },
  });

  const totalReferred = partners.reduce(
    (sum, partner) => sum + partner.loans.length,
    0,
  );

  return (
    <>
      <PageHeader
        title="Referral partners"
        subtitle={`${partners.length} ${partners.length === 1 ? "partner" : "partners"} · ${totalReferred} referred ${totalReferred === 1 ? "loan" : "loans"}`}
      />

      <div className="mb-4">
        <NewPartnerForm />
      </div>

      {partners.length === 0 ? (
        <EmptyState
          title="No referral partners yet"
          description="Track the realtors, CPAs, and past clients who send you business, and see which ones actually convert."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {partners.map((partner) => {
            const funded = partner.loans.filter((loan) => loan.status === "FUNDED");
            const fundedVolume = funded.reduce(
              (sum, loan) => sum + (toNumber(loan.loanAmount) ?? 0),
              0,
            );
            const active = partner.loans.filter(
              (loan) => loan.status === "ACTIVE" || loan.status === "ON_HOLD",
            ).length;

            return (
              <Link
                key={partner.id}
                href={`/partners/${partner.id}`}
                className={`card p-4 transition hover:shadow-md ${
                  partner.active ? "" : "opacity-60"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="truncate text-sm font-medium text-slate-900">
                      {partner.name}
                    </h3>
                    {partner.company ? (
                      <p className="truncate text-xs text-slate-500">{partner.company}</p>
                    ) : null}
                  </div>
                  <Badge tone={partner.active ? "blue" : "slate"}>
                    {PARTNER_TYPE_LABELS[partner.type]}
                  </Badge>
                </div>

                <dl className="mt-3 grid grid-cols-3 gap-2 border-t border-slate-100 pt-3">
                  <div>
                    <dt className="text-[10px] tracking-wide text-slate-500 uppercase">
                      Referred
                    </dt>
                    <dd className="text-sm font-semibold text-slate-900">
                      {partner.loans.length}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[10px] tracking-wide text-slate-500 uppercase">
                      Active
                    </dt>
                    <dd className="text-sm font-semibold text-blue-600">{active}</dd>
                  </div>
                  <div>
                    <dt className="text-[10px] tracking-wide text-slate-500 uppercase">
                      Funded
                    </dt>
                    <dd className="text-sm font-semibold text-emerald-600">
                      {formatCurrency(fundedVolume, { compact: true })}
                    </dd>
                  </div>
                </dl>

                {partner.email || partner.phone ? (
                  <p className="mt-2 truncate text-xs text-slate-400">
                    {partner.email ?? formatPhone(partner.phone)}
                  </p>
                ) : null}
              </Link>
            );
          })}
        </div>
      )}
    </>
  );
}
