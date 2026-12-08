import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { EventCreatePage } from "@/components/pages/event-create-page";
import { can } from "@/lib/auth/permissions";
import { requireMembership } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Create event" };

export default async function Page() {
  const viewer = await requireMembership();
  if (!can(viewer.membership.role, "events:edit")) redirect("/events");
  return <EventCreatePage />;
}
