import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { EventFrame } from "@/components/layout/event-frame";
import { EventProvider } from "@/context/event-context";
import { requireMembership } from "@/lib/auth/session";
import { getEvent } from "@/lib/events/service";
import { createClient } from "@/lib/supabase/server";

export default async function EventLayout({ children, params }: { children: ReactNode; params: Promise<{ eventId: string }> }) {
  const { eventId } = await params;
  await requireMembership();
  // Row-level security only returns events of the signed-in organisation.
  const found = await getEvent(await createClient(), eventId);
  if (!found) notFound();
  return (
    <EventProvider event={found.event} tickets={found.tickets}>
      <EventFrame>{children}</EventFrame>
    </EventProvider>
  );
}
