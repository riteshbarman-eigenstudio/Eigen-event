import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { roles, type Role } from "@/lib/auth/permissions";
import { addMember, admin, anonymous, cleanUp, eventRow, newOrg, newToken, type TestUser } from "./helpers";

let orgA: string;
let ownerB: TestUser;
const team = {} as Record<Role, TestUser>;

beforeAll(async () => {
  const a = await newOrg("Org A");
  ownerB = (await newOrg("Org B")).owner;
  orgA = a.id;
  team.owner = a.owner;
  for (const role of roles.filter((r) => r !== "owner")) team[role] = await addMember(orgA, role);
});

afterAll(cleanUp);

interface Setup {
  capacity?: number;
  quantity?: number;
  price?: number;
  event?: Record<string, unknown>;
  publish?: boolean;
}

async function makeEvent({ capacity = 100, quantity = 50, price = 0, event = {}, publish = true }: Setup = {}) {
  const row = eventRow(orgA, { capacity, ...event });
  const created = await admin.from("events").insert(row).select("id, slug").single();
  if (created.error) throw created.error;
  const ticket = await admin.from("ticket_types").insert({ event_id: created.data.id, name: "General", price_minor: price, quantity }).select("id").single();
  if (ticket.error) throw ticket.error;
  if (publish) await admin.from("events").update({ status: "on-sale" }).eq("id", created.data.id);
  return { id: created.data.id as string, slug: created.data.slug as string, ticket: ticket.data.id as string };
}

type Made = Awaited<ReturnType<typeof makeEvent>>;

const email = () => `${randomUUID()}@guest.example`;

function book(event: Made, quantity = 1, overrides: Record<string, unknown> = {}) {
  return admin.rpc("register_for_event", {
    event_slug: event.slug,
    buyer_name: "Asha Rao",
    buyer_email: email(),
    items: [{ ticket_type_id: event.ticket, quantity }],
    token_hash: newToken().hash,
    client_hash: randomUUID(),
    ...overrides,
  });
}

async function booked(event: Made, quantity = 1, overrides: Record<string, unknown> = {}) {
  const { data, error } = await book(event, quantity, overrides);
  if (error) throw error;
  return data as { order_id: string; total_minor: number; payment: string };
}

const codesOf = async (orderId: string) => (await admin.from("attendees").select("code").eq("order_id", orderId)).data!.map((a) => a.code as string);

const scan = (who: TestUser, event: Made, code: string, allowUnpaid = false) =>
  who.db.rpc("check_in", { target_event: event.id, ticket_code: code, allow_unpaid: allowUnpaid });

describe("register_for_event", () => {
  it("books places at the database's price", async () => {
    const event = await makeEvent({ price: 49900 });
    const order = await booked(event, 3, { buyer_email: "  Mixed@Case.Example " });
    expect(order).toMatchObject({ total_minor: 149700, payment: "due" });
    const { data } = await admin.from("attendees").select("name, email, price_minor").eq("order_id", order.order_id).order("name");
    expect(data!.map((a) => a.name)).toEqual(["Asha Rao", "Asha Rao (guest 1)", "Asha Rao (guest 2)"]);
    expect(data![0]).toMatchObject({ email: "mixed@case.example", price_minor: 49900 });
  });

  it("marks a free booking as free", async () => {
    expect((await booked(await makeEvent())).payment).toBe("free");
  });

  it("is callable only by the server", async () => {
    const event = await makeEvent();
    const args = { event_slug: event.slug, buyer_name: "A", buyer_email: email(), items: [{ ticket_type_id: event.ticket, quantity: 1 }], token_hash: newToken().hash, client_hash: "x" };
    expect((await anonymous().rpc("register_for_event", args)).error?.code).toBe("42501");
    expect((await team.owner.db.rpc("register_for_event", args)).error?.code).toBe("42501");
  });

  it("never sells more than the ticket quantity", async () => {
    const event = await makeEvent({ quantity: 2 });
    await booked(event, 2);
    expect((await book(event)).error?.message).toBe("sold_out");
  });

  it("never sells more than the event capacity", async () => {
    const event = await makeEvent({ capacity: 2, quantity: 50 });
    expect((await book(event, 3)).error?.message).toBe("sold_out");
  });

  it("gives the last place to only one of two guests booking at once", async () => {
    const event = await makeEvent({ quantity: 1 });
    const results = await Promise.all([book(event), book(event), book(event), book(event)]);
    expect(results.filter((r) => !r.error)).toHaveLength(1);
    expect(results.filter((r) => r.error?.message === "sold_out")).toHaveLength(3);
  });

  it.each([
    ["a draft", { publish: false }],
    ["a private event", { event: { visibility: "private" } }],
    ["a finished event", { event: { starts_at: "2020-01-01T09:00:00Z", ends_at: "2020-01-01T17:00:00Z" } }],
  ])("refuses %s", async (_, setup) => {
    expect((await book(await makeEvent(setup))).error?.message).toBe("closed");
  });

  it("refuses an unknown event", async () => {
    const event = await makeEvent();
    expect((await book({ ...event, slug: "no-such-event" })).error?.message).toBe("closed");
  });

  it("limits tickets per booking and per email address", async () => {
    const event = await makeEvent();
    expect((await book(event, 11)).error?.message).toBe("invalid");
    const buyer = email();
    await booked(event, 8, { buyer_email: buyer });
    expect((await book(event, 3, { buyer_email: buyer.toUpperCase() })).error?.message).toBe("email_limit");
  });

  it("limits bookings from one network address", async () => {
    const event = await makeEvent();
    const client = randomUUID();
    for (let i = 0; i < 5; i++) await booked(event, 1, { client_hash: client });
    expect((await book(event, 1, { client_hash: client })).error?.message).toBe("too_many");
  });

  it("refuses malformed requests", async () => {
    const event = await makeEvent();
    const other = await makeEvent();
    for (const items of [[], {}, [{ ticket_type_id: event.ticket, quantity: 0 }], [{ ticket_type_id: other.ticket, quantity: 1 }], [{ ticket_type_id: event.ticket, quantity: 1 }, { ticket_type_id: event.ticket, quantity: 1 }]]) {
      expect((await book(event, 1, { items })).error?.message).toBe("invalid");
    }
    expect((await book(event, 1, { buyer_name: "   " })).error).not.toBeNull();
    expect((await book(event, 1, { buyer_name: "x".repeat(121) })).error).not.toBeNull();
  });
});

describe("booking data", () => {
  it("is hidden from signed-out visitors and other organisations", async () => {
    const event = await makeEvent();
    await booked(event);
    for (const table of ["orders", "attendees", "check_ins"]) {
      expect((await anonymous().from(table).select("*")).error?.code).toBe("42501");
    }
    expect((await ownerB.db.from("orders").select("*").eq("event_id", event.id)).data).toEqual([]);
    expect((await ownerB.db.from("attendees").select("*").eq("event_id", event.id)).data).toEqual([]);
    expect((await ownerB.db.rpc("event_guests", { target_event: event.id })).error?.code).toBe("42501");
  });

  it.each(roles)("shows %s the right things", async (role) => {
    const event = await makeEvent({ price: 100 });
    await booked(event);
    const money = ["owner", "manager", "finance"].includes(role);
    expect((await team[role].db.from("orders").select("id").eq("event_id", event.id)).data).toHaveLength(money ? 1 : 0);
    expect((await team[role].db.from("attendees").select("code").eq("event_id", event.id)).data).toHaveLength(money ? 1 : 0);
    const guests = await team[role].db.rpc("event_guests", { target_event: event.id });
    expect(guests.data).toHaveLength(1);
    expect(guests.data![0]).toMatchObject({ ticket: "General", payment: "due", due_minor: 100, checked_in_at: null });
    expect(guests.data![0]).not.toHaveProperty("code");
    const stats = (await team[role].db.rpc("event_stats")).data!.find((s: { event_id: string }) => s.event_id === event.id);
    expect(stats).toMatchObject({ registered: 1, checked_in: 0, due_minor: money ? 100 : null, tickets: { [event.ticket]: 1 } });
  });

  it("cannot be written to directly", async () => {
    const event = await makeEvent();
    const order = await booked(event);
    expect((await team.owner.db.from("orders").update({ payment: "paid" }).eq("id", order.order_id)).error?.code).toBe("42501");
    expect((await team.owner.db.from("attendees").delete().eq("order_id", order.order_id)).error?.code).toBe("42501");
  });

  it("opens a ticket only with its secret link", async () => {
    const event = await makeEvent();
    const link = newToken();
    await booked(event, 2, { token_hash: link.hash });
    const { data } = await anonymous().rpc("get_ticket", { token: link.token });
    expect(data).toMatchObject({ buyer_name: "Asha Rao", status: "confirmed", event: { slug: event.slug, organizer: "Org A" } });
    expect((data as { guests: unknown[] }).guests).toHaveLength(2);
    expect((await anonymous().rpc("get_ticket", { token: newToken().token })).data).toBeNull();
  });
});

describe("event limits after bookings", () => {
  it("cannot shrink a ticket or the capacity below what is booked", async () => {
    const event = await makeEvent();
    await booked(event, 3);
    expect((await team.owner.db.from("ticket_types").update({ quantity: 2 }).eq("id", event.ticket)).error?.message).toBe("below_booked");
    expect((await team.owner.db.from("events").update({ capacity: 2 }).eq("id", event.id)).error?.message).toBe("below_booked");
    expect((await team.owner.db.from("events").update({ capacity: 3 }).eq("id", event.id)).error).toBeNull();
  });

  it("cannot remove a ticket type that has bookings", async () => {
    const event = await makeEvent();
    await team.owner.db.from("ticket_types").insert({ event_id: event.id, name: "Spare", price_minor: 0, quantity: 5 });
    await booked(event);
    expect((await team.owner.db.from("ticket_types").delete().eq("id", event.ticket)).error?.code).toBe("23503");
  });

  it("tells the public page how many places are left", async () => {
    const event = await makeEvent({ capacity: 5, quantity: 4 });
    await booked(event, 3);
    const { data } = await anonymous().rpc("get_public_event", { event_slug: event.slug });
    expect(data).toMatchObject({ registration_open: true, tickets: [{ left: 1 }] });
  });
});

describe("check_in", () => {
  it.each(roles)("follows the role rules for %s", async (role) => {
    const event = await makeEvent();
    const [code] = await codesOf((await booked(event)).order_id);
    const { data, error } = await scan(team[role], event, code);
    if (["owner", "manager", "door_staff"].includes(role)) expect(data).toMatchObject({ result: "ok", name: "Asha Rao" });
    else expect(error?.code).toBe("42501");
  });

  it("accepts a ticket once and says when it was first used", async () => {
    const event = await makeEvent();
    const [code] = await codesOf((await booked(event)).order_id);
    await scan(team.door_staff, event, code);
    const again = await scan(team.door_staff, event, code);
    expect(again.data).toMatchObject({ result: "already" });
    expect((again.data as { checked_in_at: string }).checked_in_at).toBeTruthy();
  });

  it("does not accept a code from another event, or from outside the organisation", async () => {
    const event = await makeEvent();
    const other = await makeEvent();
    const [code] = await codesOf((await booked(other)).order_id);
    expect((await scan(team.owner, event, code)).data).toMatchObject({ result: "unknown" });
    expect((await scan(ownerB, other, code)).error?.code).toBe("42501");
  });

  it("holds an unpaid ticket until paid or let through", async () => {
    const event = await makeEvent({ price: 49900 });
    const order = await booked(event, 2);
    const [first, second] = await codesOf(order.order_id);
    expect((await scan(team.door_staff, event, first)).data).toMatchObject({ result: "payment_due", due_minor: 99800 });
    expect((await scan(team.door_staff, event, first, true)).data).toMatchObject({ result: "ok" });
    expect((await team.door_staff.db.rpc("set_paid", { target_order: order.order_id, paid: true })).error).toBeNull();
    expect((await scan(team.door_staff, event, second)).data).toMatchObject({ result: "ok", due_minor: 0 });
  });

  it("works by guest, for people without their ticket", async () => {
    const event = await makeEvent();
    const order = await booked(event);
    const { data: guest } = await admin.from("attendees").select("id").eq("order_id", order.order_id).single();
    const { data } = await team.door_staff.db.rpc("check_in", { target_event: event.id, guest: guest!.id });
    expect(data).toMatchObject({ result: "ok" });
  });
});

describe("set_paid", () => {
  it.each(roles)("follows the role rules for %s", async (role) => {
    const event = await makeEvent({ price: 100 });
    const { order_id } = await booked(event);
    const pay = await team[role].db.rpc("set_paid", { target_order: order_id, paid: true });
    expect(pay.error === null).toBe(role !== "volunteer");
    await admin.from("orders").update({ payment: "paid" }).eq("id", order_id);
    const undo = await team[role].db.rpc("set_paid", { target_order: order_id, paid: false });
    expect(undo.error === null).toBe(role === "owner" || role === "finance");
  });

  it("records who took the money, and refuses outsiders and free bookings", async () => {
    const paidEvent = await makeEvent({ price: 100 });
    const { order_id } = await booked(paidEvent);
    expect((await ownerB.db.rpc("set_paid", { target_order: order_id, paid: true })).error?.code).toBe("42501");
    await team.door_staff.db.rpc("set_paid", { target_order: order_id, paid: true });
    const { data } = await admin.from("orders").select("payment, paid_by").eq("id", order_id).single();
    expect(data).toEqual({ payment: "paid", paid_by: team.door_staff.id });
    const free = await booked(await makeEvent());
    await team.owner.db.rpc("set_paid", { target_order: free.order_id, paid: true });
    expect((await admin.from("orders").select("payment").eq("id", free.order_id).single()).data!.payment).toBe("free");
  });
});

describe("cancel_order", () => {
  it.each(roles)("follows the role rules for %s", async (role) => {
    const { order_id } = await booked(await makeEvent());
    const { error } = await team[role].db.rpc("cancel_order", { target_order: order_id });
    expect(error === null).toBe(role === "owner" || role === "manager");
  });

  it("frees the places and stops the ticket working", async () => {
    const event = await makeEvent({ quantity: 1 });
    const { order_id } = await booked(event);
    const [code] = await codesOf(order_id);
    expect((await ownerB.db.rpc("cancel_order", { target_order: order_id })).error?.code).toBe("42501");
    await team.owner.db.rpc("cancel_order", { target_order: order_id });
    expect((await scan(team.owner, event, code)).data).toMatchObject({ result: "cancelled" });
    expect((await book(event)).error).toBeNull();
    expect((await team.owner.db.rpc("event_guests", { target_event: event.id })).data).toHaveLength(1);
  });
});

describe("import_attendees", () => {
  const rows = (ticket: string, n = 2) => Array.from({ length: n }, (_, i) => ({ name: `Guest ${i}`, email: email(), company: "Nova", ticket_type_id: ticket }));

  it.each(roles)("follows the role rules for %s", async (role) => {
    const event = await makeEvent();
    const { error } = await team[role].db.rpc("import_attendees", { target_event: event.id, rows: rows(event.ticket) });
    expect(error === null).toBe(role === "owner" || role === "manager");
  });

  it("adds guests who owe nothing, even to a draft", async () => {
    const event = await makeEvent({ price: 49900, publish: false });
    expect((await team.manager.db.rpc("import_attendees", { target_event: event.id, rows: rows(event.ticket) })).data).toBe(2);
    const { data } = await team.owner.db.rpc("event_guests", { target_event: event.id });
    expect(data!.every((g: { payment: string; due_minor: number; source: string }) => g.payment === "free" && g.due_minor === 0 && g.source === "import")).toBe(true);
  });

  it("adds nobody when the file does not fit or a row is bad", async () => {
    const event = await makeEvent({ quantity: 2 });
    const load = (list: unknown) => team.owner.db.rpc("import_attendees", { target_event: event.id, rows: list });
    expect((await load(rows(event.ticket, 3))).error?.message).toBe("sold_out");
    expect((await load([...rows(event.ticket, 1), { name: "", email: email(), ticket_type_id: event.ticket }])).error).not.toBeNull();
    expect((await load(rows((await makeEvent()).ticket, 1))).error?.message).toBe("invalid");
    expect((await load(rows(event.ticket, 501))).error?.message).toBe("invalid");
    expect((await team.owner.db.rpc("event_guests", { target_event: event.id })).data).toHaveLength(0);
  });

  it("cannot import into another organisation's event", async () => {
    const event = await makeEvent();
    expect((await ownerB.db.rpc("import_attendees", { target_event: event.id, rows: rows(event.ticket) })).error?.code).toBe("42501");
  });
});
