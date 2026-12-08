import type { Metadata } from "next";
import { TeamPage } from "@/components/pages/team-page";
import { can } from "@/lib/auth/permissions";
import { requireMembership } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Team" };

export default async function Page() {
  const viewer = await requireMembership();
  const { role, organization } = viewer.membership;
  const canManage = can(role, "members:manage");
  const supabase = await createClient();

  const [members, invites] = await Promise.all([
    supabase.from("memberships").select("user_id, role, profiles(full_name, email)").eq("organization_id", organization.id).order("created_at"),
    supabase.from("invitations").select("id, email, role, expires_at").is("accepted_at", null).gt("expires_at", new Date().toISOString()).order("created_at"),
  ]);
  if (members.error) throw new Error(members.error.message);
  if (invites.error) throw new Error(invites.error.message);

  return (
    <TeamPage
      currentUserId={viewer.id}
      canManage={canManage}
      members={members.data.map((m) => ({ id: m.user_id, role: m.role, name: m.profiles?.full_name || m.profiles?.email || "", email: m.profiles?.email ?? "" }))}
      // Row-level security returns nothing here to anyone but an owner.
      invites={invites.data.map((i) => ({ id: i.id, email: i.email, role: i.role, expiresAt: i.expires_at }))}
    />
  );
}
