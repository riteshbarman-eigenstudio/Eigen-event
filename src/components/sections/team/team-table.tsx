"use client";

import { useActionState } from "react";
import { FormMessage } from "@/components/sections/shared/form-message";
import { roleLabels, roles, type Role } from "@/lib/auth/permissions";
import { changeRole, removeMember } from "@/lib/team/actions";
import { Avatar } from "@/vendor/untitledui/base/avatar";
import { Badge } from "@/vendor/untitledui/base/badge";
import { Button } from "@/vendor/untitledui/base/button";
import { Select } from "@/vendor/untitledui/base/select";
import { Card } from "@/vendor/untitledui/application/card";
import { Table, TableCell, TableHead, TableRow } from "@/vendor/untitledui/application/table";

export interface Member {
  id: string;
  name: string;
  email: string;
  role: Role;
}

const roleOptions = roles.map((role) => ({ value: role, label: roleLabels[role] }));

function MemberRow({ member, canManage, isSelf }: { member: Member; canManage: boolean; isSelf: boolean }) {
  const [roleState, roleAction, saving] = useActionState(changeRole, {});
  const [removeState, removeAction, removing] = useActionState(removeMember, {});
  return (
    <TableRow>
      <TableCell>
        <div className="flex items-center gap-3">
          <Avatar name={member.name} size="sm" />
          <div>
            <p className="font-medium text-gray-900">
              {member.name}
              {isSelf && <span className="font-normal text-gray-500"> (you)</span>}
            </p>
            <p>{member.email}</p>
          </div>
        </div>
      </TableCell>
      <TableCell>
        {canManage ? (
          <div className="flex flex-col gap-2">
            <form action={roleAction} className="flex items-center gap-2">
              <input type="hidden" name="userId" value={member.id} />
              <Select key={member.role} name="role" aria-label={`Role for ${member.name}`} defaultValue={member.role} options={roleOptions} className="min-w-36" />
              <Button type="submit" color="secondary" size="sm" disabled={saving}>
                Save
              </Button>
            </form>
            <FormMessage state={roleState} />
          </div>
        ) : (
          <Badge color={member.role === "owner" ? "brand" : "gray"}>{roleLabels[member.role]}</Badge>
        )}
      </TableCell>
      {canManage && (
        <TableCell>
          {!isSelf && (
            <form action={removeAction} className="flex flex-col items-end gap-2">
              <input type="hidden" name="userId" value={member.id} />
              <Button type="submit" color="tertiary" size="sm" disabled={removing} aria-label={`Remove ${member.name}`}>
                Remove
              </Button>
              <FormMessage state={removeState} />
            </form>
          )}
        </TableCell>
      )}
    </TableRow>
  );
}

export function TeamTable({ members, currentUserId, canManage }: { members: Member[]; currentUserId: string; canManage: boolean }) {
  return (
    <Card>
      <Table>
        <TableHead columns={canManage ? ["Member", "Role", ""] : ["Member", "Role"]} />
        <tbody>
          {members.map((m) => (
            <MemberRow key={m.id} member={m} canManage={canManage} isSelf={m.id === currentUserId} />
          ))}
        </tbody>
      </Table>
    </Card>
  );
}
