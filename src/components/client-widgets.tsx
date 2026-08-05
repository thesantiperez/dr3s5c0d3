"use client";

import { deleteClient } from "@/lib/actions/clients";
import { ConfirmButton } from "@/components/form";

export function DeleteClientButton({
  clientId,
  name,
  loanCount,
}: {
  clientId: string;
  name: string;
  loanCount: number;
}) {
  const warning =
    loanCount > 0
      ? `Delete ${name}? This also deletes ${loanCount} loan file${
          loanCount === 1 ? "" : "s"
        } and everything on ${loanCount === 1 ? "it" : "them"}. This cannot be undone.`
      : `Delete ${name}? This cannot be undone.`;

  return (
    <ConfirmButton
      message={warning}
      onConfirm={async () => {
        await deleteClient(clientId);
      }}
    >
      Delete client
    </ConfirmButton>
  );
}
