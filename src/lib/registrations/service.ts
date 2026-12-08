// Booking, guest list and door. As in lib/events/service.ts, each function takes the database
// client of whoever is asking; the database functions check what that caller may do.
import type { Db } from "@/lib/events/service";
import { allRows } from "@/lib/utils/all-rows";
import type { Booking } from "@/schemas/registration";
import type { GuestRow } from "./import";
import type { CheckInResult, Guest, GuestTicket, OrderSummary, Payment } from "./types";

export type { Db };
export type BookingError = "closed" | "sold_out" | "email_limit" | "too_many" | "invalid" | "failed";
type DoorError = "not_allowed" | "sold_out" | "invalid" | "failed";

const bookingErrors: BookingError[] = ["closed", "sold_out", "email_limit", "too_many", "invalid"];
const money = (minor: number) => minor / 100;

function doorError(error: { code?: string; message: string }): DoorError {
  if (error.code === "42501") return "not_allowed";
  if (error.message === "sold_out" || error.message === "invalid") return error.message;
  // A check constraint: a name or company that does not fit.
  return error.code === "23514" ? "invalid" : "failed";
}

type Outcome<T, E> = { ok: true; data: T } | { ok: false; error: E };

/** `db` must be the server's own client: the database refuses anyone else. */
export async function register(
  db: Db,
  slug: string,
  booking: Booking,
  keys: { tokenHash: string; clientHash: string },
): Promise<Outcome<{ total: number; currency: string; payment: Payment }, BookingError>> {
  const { data, error } = await db.rpc("register_for_event", {
    event_slug: slug,
    buyer_name: booking.name,
    buyer_email: booking.email,
    items: booking.items,
    token_hash: keys.tokenHash,
    client_hash: keys.clientHash,
  });
  if (error) return { ok: false, error: bookingErrors.find((code) => code === error.message) ?? "failed" };
  const row = data as unknown as { total_minor: number; currency: string; payment: Payment };
  return { ok: true, data: { total: money(row.total_minor), currency: row.currency, payment: row.payment } };
}

export async function getTicket(db: Db, token: string): Promise<GuestTicket | null> {
  const { data, error } = await db.rpc("get_ticket", { token });
  if (error) throw new Error(error.message);
  if (!data) return null;
  const row = data as unknown as {
    buyer_name: string;
    status: GuestTicket["status"];
    payment: Payment;
    total_minor: number;
    currency: string;
    event: { name: string; slug: string; starts_at: string; ends_at: string; timezone: string; venue: string; organizer: string };
    guests: GuestTicket["guests"];
  };
  const { starts_at, ends_at, ...event } = row.event;
  return {
    buyerName: row.buyer_name,
    status: row.status,
    payment: row.payment,
    total: money(row.total_minor),
    currency: row.currency,
    event: { ...event, startsAt: new Date(starts_at).toISOString(), endsAt: new Date(ends_at).toISOString() },
    guests: row.guests,
  };
}

export async function listGuests(db: Db, eventId: string): Promise<Guest[]> {
  const data = await allRows((from, to) => db.rpc("event_guests", { target_event: eventId }).range(from, to));
  return data.map((g) => ({
    id: g.attendee_id,
    orderId: g.order_id,
    name: g.name,
    email: g.email,
    company: g.company,
    ticket: g.ticket,
    source: g.source as Guest["source"],
    payment: g.payment,
    due: money(g.due_minor),
    currency: g.currency,
    checkedInAt: g.checked_in_at,
    createdAt: g.created_at,
  }));
}

/** Empty for roles that may not see money: row-level security returns no rows. */
export async function listOrders(db: Db, eventId: string): Promise<OrderSummary[]> {
  const data = await allRows((from, to) =>
    db
      .from("orders")
      .select("id, buyer_name, buyer_email, total_minor, currency, payment, status, source, created_at, attendees(position, ticket_types(name))")
      .eq("event_id", eventId)
      .order("created_at", { ascending: false })
      .order("id")
      .range(from, to),
  );
  return data.map((order) => {
    const perTicket = new Map<string, number>();
    for (const a of [...order.attendees].sort((x, y) => x.position - y.position)) {
      const name = a.ticket_types?.name ?? "Ticket";
      perTicket.set(name, (perTicket.get(name) ?? 0) + 1);
    }
    return {
      id: order.id,
      reference: order.id.slice(0, 8).toUpperCase(),
      buyer: order.buyer_name,
      email: order.buyer_email,
      items: [...perTicket].map(([name, n]) => `${n} x ${name}`).join(", "),
      count: order.attendees.length,
      total: money(order.total_minor),
      currency: order.currency,
      payment: order.payment,
      status: order.status,
      source: order.source as OrderSummary["source"],
      createdAt: order.created_at,
    };
  });
}

export async function checkIn(db: Db, eventId: string, who: { code?: string; guest?: string; allowUnpaid?: boolean }): Promise<Outcome<CheckInResult, DoorError>> {
  const { data, error } = await db.rpc("check_in", { target_event: eventId, ticket_code: who.code, guest: who.guest, allow_unpaid: who.allowUnpaid ?? false });
  if (error) return { ok: false, error: doorError(error) };
  const row = data as unknown as { result: CheckInResult["result"]; guest?: string; name?: string; ticket?: string; order_id?: string; due_minor?: number; currency?: string; checked_in_at?: string | null };
  return {
    ok: true,
    data: { result: row.result, guest: row.guest, name: row.name, ticket: row.ticket, orderId: row.order_id, due: money(row.due_minor ?? 0), currency: row.currency, checkedInAt: row.checked_in_at },
  };
}

export async function setPaid(db: Db, orderId: string, paid: boolean): Promise<Outcome<null, DoorError>> {
  const { error } = await db.rpc("set_paid", { target_order: orderId, paid });
  return error ? { ok: false, error: doorError(error) } : { ok: true, data: null };
}

export async function cancelOrder(db: Db, orderId: string): Promise<Outcome<null, DoorError>> {
  const { error } = await db.rpc("cancel_order", { target_order: orderId });
  return error ? { ok: false, error: doorError(error) } : { ok: true, data: null };
}

export async function importGuests(db: Db, eventId: string, rows: GuestRow[]): Promise<Outcome<number, DoorError>> {
  const { data, error } = await db.rpc("import_attendees", { target_event: eventId, rows });
  return error ? { ok: false, error: doorError(error) } : { ok: true, data };
}
