import Link from "next/link";

import { db } from "@/lib/db";
import { CLIENT_STATUS_META, CLOSED_LOAN_STATUSES } from "@/lib/constants";
import { formatCurrency, formatPhone, fullName, initials } from "@/lib/format";
import { Badge, Card, EmptyState, PageHeader } from "@/components/ui";
import { SearchInput } from "@/components/form";
import type { ClientStatus, Prisma } from "@/generated/prisma/client";

export const dynamic = "force-dynamic";

export default async function ClientsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string }>;
}) {
  const { q, status } = await searchParams;
  const query = q?.trim();

  const statusFilter = (Object.keys(CLIENT_STATUS_META) as ClientStatus[]).includes(
    status as ClientStatus,
  )
    ? (status as ClientStatus)
    : undefined;

  const where: Prisma.ClientWhereInput = {
    ...(statusFilter ? { status: statusFilter } : {}),
    ...(query
      ? {
          OR: [
            { firstName: { contains: query, mode: "insensitive" } },
            { lastName: { contains: query, mode: "insensitive" } },
            { email: { contains: query, mode: "insensitive" } },
            { phone: { contains: query } },
            { employer: { contains: query, mode: "insensitive" } },
          ],
        }
      : {}),
  };

  const clients = await db.client.findMany({
    where,
    orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
    include: {
      referralPartner: { select: { id: true, name: true } },
      loans: {
        select: { id: true, status: true, loanAmount: true },
      },
    },
  });

  return (
    <>
      <PageHeader
        title="Clients"
        subtitle={`${clients.length} ${clients.length === 1 ? "client" : "clients"}`}
        actions={
          <Link href="/clients/new" className="btn-primary">
            New Client
          </Link>
        }
      />

      <Card className="mb-4" bodyClassName="p-4">
        <div className="flex flex-wrap items-center gap-2">
          <SearchInput defaultValue={query} placeholder="Search name, email, employer…" />
          <div className="flex flex-wrap gap-1.5">
            <Link
              href={query ? `/clients?q=${encodeURIComponent(query)}` : "/clients"}
              className={`rounded-full px-3 py-1 text-xs font-medium ring-1 ring-inset transition ${
                statusFilter
                  ? "bg-base-850 text-base-300 ring-base-600 hover:bg-base-800/60"
                  : "bg-accent-500 text-white ring-accent-500"
              }`}
            >
              All
            </Link>
            {(Object.keys(CLIENT_STATUS_META) as ClientStatus[]).map((option) => {
              const params = new URLSearchParams();
              if (query) params.set("q", query);
              if (statusFilter !== option) params.set("status", option);
              return (
                <Link
                  key={option}
                  href={`/clients?${params.toString()}`}
                  className={`rounded-full px-3 py-1 text-xs font-medium ring-1 ring-inset transition ${
                    statusFilter === option
                      ? "bg-accent-500 text-white ring-accent-500"
                      : "bg-base-850 text-base-300 ring-base-600 hover:bg-base-800/60"
                  }`}
                >
                  {CLIENT_STATUS_META[option].label}
                </Link>
              );
            })}
          </div>
        </div>
      </Card>

      {clients.length === 0 ? (
        <EmptyState
          title="No clients found"
          description="Add your first borrower to get started."
          action={
            <Link href="/clients/new" className="btn-primary">
              New Client
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {clients.map((client) => {
            const activeLoans = client.loans.filter(
              (loan) => !CLOSED_LOAN_STATUSES.includes(loan.status),
            );
            const fundedLoans = client.loans.filter((loan) => loan.status === "FUNDED");

            return (
              <Link
                key={client.id}
                href={`/clients/${client.id}`}
                className="card p-4 transition hover:shadow-md"
              >
                <div className="flex items-start gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent-500/15 text-sm font-semibold text-accent-300">
                    {initials(client)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="truncate text-sm font-medium text-base-50">
                        {fullName(client)}
                      </h3>
                      <Badge tone={CLIENT_STATUS_META[client.status].tone}>
                        {CLIENT_STATUS_META[client.status].label}
                      </Badge>
                    </div>
                    <p className="mt-0.5 truncate text-xs text-base-400">
                      {client.email ?? formatPhone(client.phone)}
                    </p>
                    <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-base-400">
                      {activeLoans.length > 0 ? (
                        <span className="font-medium text-accent-400">
                          {activeLoans.length} active
                        </span>
                      ) : null}
                      {fundedLoans.length > 0 ? (
                        <span className="text-go-400">
                          {fundedLoans.length} funded
                        </span>
                      ) : null}
                      {client.creditScore ? <span>FICO {client.creditScore}</span> : null}
                      {client.annualIncome ? (
                        <span>{formatCurrency(client.annualIncome, { compact: true })}/yr</span>
                      ) : null}
                    </div>
                    {client.referralPartner ? (
                      <p className="mt-1.5 truncate text-xs text-base-500">
                        via {client.referralPartner.name}
                      </p>
                    ) : null}
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </>
  );
}
