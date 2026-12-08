import type { Metadata } from "next";
import { DashboardPage } from "@/components/pages/dashboard-page";
import { can } from "@/lib/auth/permissions";
import { requireMembership } from "@/lib/auth/session";
import { listEvents } from "@/lib/events/service";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Dashboard" };

export default async function Page() {
  const viewer = await requireMembership();
  const events = await listEvents(await createClient());
  return <DashboardPage events={events} canEdit={can(viewer.membership.role, "events:edit")} />;
}
