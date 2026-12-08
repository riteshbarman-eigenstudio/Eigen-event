// Event reads and writes. Each function takes the database client of whoever is asking,
// so row-level security applies. Callers validate input first (src/schemas/event.ts).
import type { SupabaseClient } from "@supabase/supabase-js";
import type { EventDetails, NewEvent, TicketInput } from "@/schemas/event";
import type { Database } from "@/types/database";
import { detectImage, maxImageBytes } from "./image";
import type { EventWithTickets, StoredEvent, StoredTicket } from "./types";

export type Db = SupabaseClient<Database>;
export type EventError = "slug_taken" | "not_allowed" | "needs_ticket" | "below_booked" | "ticket_in_use" | "bad_image" | "too_large" | "failed";
export type Result<T = null> = { ok: true; data: T } | { ok: false; error: EventError };

type EventRow = Database["public"]["Tables"]["events"]["Row"];
type TicketRow = Database["public"]["Tables"]["ticket_types"]["Row"];

const done: Result = { ok: true, data: null };
const failure = (error: EventError) => ({ ok: false as const, error });

function errorOf(error: { code?: string; message: string }): EventError {
  if (error.code === "23505") return "slug_taken";
  if (error.code === "42501") return "not_allowed";
  if (error.message.includes("needs_ticket")) return "needs_ticket";
  if (error.message.includes("below_booked")) return "below_booked";
  // A foreign key: bookings still point at the ticket type.
  if (error.code === "23503") return "ticket_in_use";
  return "failed";
}

/** Row-level security silently skips rows you may not change, so "nothing changed" means refused. */
function changed({ data, error }: { data: unknown[] | null; error: { code?: string; message: string } | null }): Result {
  if (error) return failure(errorOf(error));
  return data?.length ? done : failure("not_allowed");
}

const imageUrl = (db: Db, path: string | null) => (path ? db.storage.from("event-images").getPublicUrl(path).data.publicUrl : null);

// The database writes "+00:00"; the app uses "Z".
const iso = (value: string) => new Date(value).toISOString();

type EventFields = Omit<EventRow, "organization_id" | "created_at" | "updated_at" | "capacity">;

interface Stats {
  registered: number;
  checked_in: number;
  collected_minor: number | null;
  due_minor: number | null;
  tickets: Record<string, number>;
}

/** A published event whose end time has passed counts as ended; no job needs to change it. */
function statusOf(row: Pick<EventRow, "status" | "ends_at">): StoredEvent["status"] {
  return row.status !== "draft" && new Date(row.ends_at) <= new Date() ? "ended" : row.status;
}

function toEvent(db: Db, row: EventFields, capacity: number, stats?: Stats): StoredEvent {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    tagline: row.summary,
    description: row.description,
    category: row.category ?? "",
    language: row.language,
    tags: row.tags,
    thumbnailUrl: imageUrl(db, row.thumbnail_path),
    format: row.format,
    city: row.venue,
    startsAt: iso(row.starts_at),
    endsAt: iso(row.ends_at),
    timezone: row.timezone,
    status: statusOf(row),
    visibility: row.visibility,
    capacity,
    registered: stats?.registered ?? 0,
    checkedIn: stats?.checked_in ?? 0,
    // Null for roles that may not see money.
    revenue: (stats?.collected_minor ?? 0) / 100,
    due: (stats?.due_minor ?? 0) / 100,
  };
}

type TicketFields = Pick<TicketRow, "id" | "name" | "price_minor" | "currency"> & { quantity?: number; left?: number };

function toTicket(row: TicketFields, sold = 0): StoredTicket {
  const total = row.quantity ?? row.left ?? 0;
  const full = row.left !== undefined ? row.left <= 0 : row.quantity !== undefined && sold >= row.quantity;
  return {
    id: row.id,
    name: row.name,
    kind: row.price_minor > 0 ? "paid" : "free",
    price: row.price_minor / 100,
    currency: row.currency,
    total,
    sold,
    status: full ? "sold-out" : "on-sale",
    waitlist: 0,
    left: row.left,
  };
}

const withTickets = (db: Db, row: EventRow & { ticket_types: TicketRow[] }, stats?: Stats): EventWithTickets => ({
  event: toEvent(db, row, row.capacity, stats),
  tickets: [...row.ticket_types].sort((a, b) => a.created_at.localeCompare(b.created_at)).map((t) => toTicket(t, stats?.tickets[t.id])),
});

/** Booking counts for every event of the caller's organisation, by event id. */
async function eventStats(db: Db) {
  const { data, error } = await db.rpc("event_stats");
  if (error) throw new Error(error.message);
  return new Map(data.map((s) => [s.event_id, s as unknown as Stats]));
}

/** Events of the caller's organisation, soonest first. */
export async function listEvents(db: Db): Promise<EventWithTickets[]> {
  const [{ data, error }, stats] = await Promise.all([db.from("events").select("*, ticket_types(*)").order("starts_at"), eventStats(db)]);
  if (error) throw new Error(error.message);
  return data.map((row) => withTickets(db, row, stats.get(row.id)));
}

async function findEvent(db: Db, column: "id" | "slug", value: string) {
  const { data, error } = await db.from("events").select("*, ticket_types(*)").eq(column, value).maybeSingle();
  // 22P02: the value is not an id at all, such as an old demo link.
  if (error && error.code !== "22P02") throw new Error(error.message);
  return data ? withTickets(db, data, (await eventStats(db)).get(data.id)) : null;
}

export const getEvent = (db: Db, id: string) => findEvent(db, "id", id);
export const getEventBySlug = (db: Db, slug: string) => findEvent(db, "slug", slug);

function detailColumns(input: EventDetails | NewEvent) {
  return {
    slug: input.slug,
    name: input.name,
    summary: input.summary,
    description: input.description,
    category: input.category || null,
    language: input.language,
    tags: input.tags,
    format: input.format,
    venue: input.venue,
    starts_at: input.startsAt,
    ends_at: input.endsAt,
    timezone: input.timezone,
    capacity: input.capacity,
    visibility: input.visibility,
  };
}

export async function createEvent(db: Db, organizationId: string, input: NewEvent): Promise<Result<string>> {
  const { data, error } = await db.rpc("create_event", {
    org: organizationId,
    details: detailColumns(input),
    ticket: { name: input.ticketName, price_minor: input.price * 100, quantity: input.quantity },
    publish: input.publish,
  });
  return error ? failure(errorOf(error)) : { ok: true, data };
}

export async function updateEvent(db: Db, id: string, input: EventDetails): Promise<Result> {
  return changed(await db.from("events").update(detailColumns(input)).eq("id", id).select("id"));
}

export async function setPublished(db: Db, id: string, published: boolean): Promise<Result> {
  return changed(await db.from("events").update({ status: published ? "on-sale" : "draft" }).eq("id", id).select("id"));
}

const ticketColumns = (input: TicketInput) => ({ name: input.ticketName, price_minor: input.price * 100, quantity: input.quantity });

export async function addTicket(db: Db, eventId: string, currency: string, input: TicketInput): Promise<Result> {
  return changed(await db.from("ticket_types").insert({ event_id: eventId, currency, ...ticketColumns(input) }).select("id"));
}

export async function updateTicket(db: Db, ticketId: string, input: TicketInput): Promise<Result> {
  return changed(await db.from("ticket_types").update(ticketColumns(input)).eq("id", ticketId).select("id"));
}

export async function deleteTicket(db: Db, ticketId: string): Promise<Result> {
  return changed(await db.from("ticket_types").delete().eq("id", ticketId).select("id"));
}

const thumbnailRow = (db: Db, id: string) => db.from("events").select("organization_id, thumbnail_path").eq("id", id).maybeSingle();

export async function setThumbnail(db: Db, eventId: string, bytes: Uint8Array): Promise<Result> {
  if (bytes.byteLength > maxImageBytes) return failure("too_large");
  const image = detectImage(bytes);
  if (!image) return failure("bad_image");
  const { data: event } = await thumbnailRow(db, eventId);
  if (!event) return failure("not_allowed");

  // A new name each time, so no cache can keep showing the old picture.
  const path = `${event.organization_id}/${eventId}/${crypto.randomUUID()}.${image.extension}`;
  const bucket = db.storage.from("event-images");
  const upload = await bucket.upload(path, new Blob([bytes as BlobPart], { type: image.type }), { contentType: image.type });
  if (upload.error) return failure(/row-level security|unauthorized/i.test(upload.error.message) ? "not_allowed" : "failed");

  const saved = changed(await db.from("events").update({ thumbnail_path: path }).eq("id", eventId).select("id"));
  // Remove whichever image is now unused.
  const unused = saved.ok ? event.thumbnail_path : path;
  if (unused) await bucket.remove([unused]);
  return saved;
}

export async function removeThumbnail(db: Db, eventId: string): Promise<Result> {
  const { data: event } = await thumbnailRow(db, eventId);
  if (!event) return failure("not_allowed");
  const saved = changed(await db.from("events").update({ thumbnail_path: null }).eq("id", eventId).select("id"));
  if (saved.ok && event.thumbnail_path) await db.storage.from("event-images").remove([event.thumbnail_path]);
  return saved;
}

type PublicRow = EventFields & { organizer: string; registration_open: boolean; tickets: TicketFields[] };

/** A published public or unlisted event, as anyone may see it. */
export async function getPublicEvent(db: Db, slug: string) {
  const { data, error } = await db.rpc("get_public_event", { event_slug: slug });
  if (error) throw new Error(error.message);
  if (!data) return null;
  const row = data as unknown as PublicRow;
  return { organizer: row.organizer, registrationOpen: row.registration_open, event: toEvent(db, row, 0), tickets: row.tickets.map((t) => toTicket(t)) };
}

export async function listPublicEvents(db: Db) {
  const { data, error } = await db.rpc("list_public_events");
  if (error) throw new Error(error.message);
  return data;
}
