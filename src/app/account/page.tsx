import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { formatDateTime, formatPhone } from "@/lib/format";
import { Card, DetailRow, PageHeader } from "@/components/ui";
import { ChangePasswordForm, LogoutButton } from "@/components/account-widgets";

export const dynamic = "force-dynamic";

export default async function AccountPage() {
  const session = await requireUser();

  const user = await db.user.findUnique({
    where: { id: session.userId },
    select: {
      name: true,
      email: true,
      phone: true,
      title: true,
      nmlsId: true,
      role: true,
      lastLoginAt: true,
      _count: { select: { loans: true, tasks: true } },
    },
  });

  return (
    <>
      <PageHeader
        title="Account"
        subtitle={session.email}
        actions={<LogoutButton />}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card title="Profile">
          <dl className="space-y-2.5">
            <DetailRow label="Name" value={user?.name ?? session.name} />
            <DetailRow label="Email" value={user?.email ?? session.email} />
            <DetailRow label="Title" value={user?.title ?? "—"} />
            <DetailRow label="Phone" value={formatPhone(user?.phone)} />
            <DetailRow label="NMLS ID" value={user?.nmlsId ?? "—"} />
            <DetailRow
              label="Role"
              value={user?.role === "ADMIN" ? "Admin" : "Loan Officer"}
            />
            <DetailRow
              label="Last sign-in"
              value={formatDateTime(user?.lastLoginAt)}
            />
            <DetailRow
              label="Assigned"
              value={`${user?._count.loans ?? 0} loans · ${user?._count.tasks ?? 0} tasks`}
            />
          </dl>
        </Card>

        <Card title="Change password">
          <ChangePasswordForm />
        </Card>
      </div>
    </>
  );
}
