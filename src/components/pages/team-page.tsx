import { PageHeader } from "@/components/layout/page-header";
import { InviteForm } from "@/components/sections/team/invite-form";
import { PendingInvites, type PendingInvite } from "@/components/sections/team/pending-invites";
import { TeamTable, type Member } from "@/components/sections/team/team-table";

export function TeamPage({ members, invites, currentUserId, canManage }: { members: Member[]; invites: PendingInvite[]; currentUserId: string; canManage: boolean }) {
  return (
    <>
      <PageHeader title="Team" description="Who can do what in your organization." />
      {canManage && <InviteForm />}
      <TeamTable members={members} currentUserId={currentUserId} canManage={canManage} />
      {canManage && <PendingInvites invites={invites} />}
    </>
  );
}
