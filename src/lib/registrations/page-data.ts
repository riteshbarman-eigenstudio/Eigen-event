// Server only: what the organiser screens under an event load.
import { requireMembership } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { listGuests } from "./service";

/** The guest list of one event, for any member of its organisation. */
export async function loadGuests(params: Promise<{ eventId: string }>) {
  const { eventId } = await params;
  await requireMembership();
  const db = await createClient();
  // The layout shows "not found" for other organisations' events; do not ask the database first.
  const { data } = await db.from("events").select("id").eq("id", eventId).maybeSingle();
  return data ? listGuests(db, eventId) : [];
}
