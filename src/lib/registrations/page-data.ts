// Server only: what the organiser screens under an event load.
import { requireMembership } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { listGuests, listOrders } from "./service";
import { weeklyCounts } from "./stats";

/** The guest list of one event, for any member of its organisation. */
export async function loadGuests(params: Promise<{ eventId: string }>) {
  const { eventId } = await params;
  await requireMembership();
  const db = await createClient();
  // The layout shows "not found" for other organisations' events; do not ask the database first.
  const { data } = await db.from("events").select("id").eq("id", eventId).maybeSingle();
  return data ? listGuests(db, eventId) : [];
}

/** Bookings per week for the charts. */
export async function loadWeekly(params: Promise<{ eventId: string }>) {
  return weeklyCounts((await loadGuests(params)).map((g) => g.createdAt));
}

/** Registrations with their money. Empty for roles that may not see them. */
export async function loadOrders(params: Promise<{ eventId: string }>) {
  const { eventId } = await params;
  await requireMembership();
  const db = await createClient();
  const { data } = await db.from("events").select("id").eq("id", eventId).maybeSingle();
  return data ? listOrders(db, eventId) : [];
}
