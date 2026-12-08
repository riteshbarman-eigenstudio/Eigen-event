"use client";

import { useActionState } from "react";
import { FormMessage } from "@/components/sections/shared/form-message";
import { roleLabels, type Role } from "@/lib/auth/permissions";
import { revokeInvitation } from "@/lib/team/actions";
import { formatDate } from "@/lib/utils/format";
import { Button } from "@/vendor/untitledui/base/button";
import { Card, CardHeader } from "@/vendor/untitledui/application/card";
import { Table, TableCell, TableHead, TableRow } from "@/vendor/untitledui/application/table";

export interface PendingInvite {
  id: string;
  email: string;
  role: Role;
  expiresAt: string;
}

function InviteRow({ invite }: { invite: PendingInvite }) {
  const [state, action, pending] = useActionState(revokeInvitation, {});
  return (
    <TableRow>
      <TableCell className="font-medium text-gray-900">{invite.email}</TableCell>
      <TableCell>{roleLabels[invite.role]}</TableCell>
      <TableCell>{formatDate(invite.expiresAt)}</TableCell>
      <TableCell>
        <form action={action} className="flex flex-col items-end gap-2">
          <input type="hidden" name="id" value={invite.id} />
          <Button type="submit" color="tertiary" size="sm" disabled={pending} aria-label={`Cancel invite for ${invite.email}`}>
            Cancel invite
          </Button>
          <FormMessage state={state} />
        </form>
      </TableCell>
    </TableRow>
  );
}

export function PendingInvites({ invites }: { invites: PendingInvite[] }) {
  if (invites.length === 0) return null;
  return (
    <Card>
      <CardHeader title="Pending invites" />
      <Table>
        <TableHead columns={["Email", "Role", "Expires", ""]} />
        <tbody>
          {invites.map((i) => (
            <InviteRow key={i.id} invite={i} />
          ))}
        </tbody>
      </Table>
    </Card>
  );
}
