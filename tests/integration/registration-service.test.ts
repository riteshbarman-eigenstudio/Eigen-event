import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { newInviteToken } from "@/lib/auth/invite-token";
import * as events from "@/lib/events/service";
import * as service from "@/lib/registrations/service";
import { createEventSchema } from "@/schemas/event";
import { addMember, admin, anonymous, cleanUp, newOrg, type TestUser } from "./helpers";

let org: string;
let owner: TestUser;
let door: TestUser;
let volunteer: TestUser;

beforeAll(async () => {
  const a = await newOrg("Booking Org");
  org = a.id;
  owner = a.owner;
  door = await addMember(org, "door_staff");
  volunteer = await addMember(org, "volunteer");
});

afterAll(cleanUp);

const db = (user: TestUser) => user.db as unknown as service.Db;
const server = () => admin as unknown as service.Db;
const visitor = () => anonymous() as unknown as service.Db;

async function makeEvent(overrides: Record<string, string> = {}) {
  const input = createEventSchema.parse({
    name: "Booking Summit", format: "in-person", venue: "Pune", date: "2027-03-14", time: "09:00", endDate: "2027-03-14", endTime: "17:00",
    timezone: "Asia/Kolkata", capacity: "100", visibility: "public", slug: `booking-${randomUUID()}`, ticketName: "General", price: "499", quantity: "50", publish: "true", ...overrides,
  });
  const result = await events.createEvent(db(owner), org, input);
  if (!result.ok) throw new Error(result.error);
  const found = await events.getEvent(db(owner), result.data);
  return { id: result.data, slug: input.slug, ticket: found!.tickets[0].id };
}

async function book(event: { slug: string; ticket: string }, quantity = 1) {
  const link = newInviteToken();
  const result = await service.register(server(), event.slug, { name: "Asha Rao", email: `${randomUUID()}@guest.example`, items: [{ ticket_type_id: event.ticket, quantity }] }, { tokenHash: link.hash, clientHash: randomUUID() });
  return { result, token: link.token };
}

describe("booking", () => {
  it("returns the booking and opens its ticket", async () => {
    const event = await makeEvent();
    const { result, token } = await book(event, 2);
    expect(result).toMatchObject({ ok: true, data: { total: 998, currency: "INR", payment: "due" } });
    expect(await service.getTicket(visitor(), token)).toMatchObject({
      buyerName: "Asha Rao",
      status: "confirmed",
      payment: "due",
      total: 998,
      event: { slug: event.slug, venue: "Pune", organizer: "Booking Org", timezone: "Asia/Kolkata" },
      guests: [{ name: "Asha Rao", ticket: "General" }, { name: "Asha Rao (guest 1)" }],
    });
    expect(await service.getTicket(visitor(), "wrong")).toBeNull();
  });

  it("names why a booking was refused", async () => {
    const event = await makeEvent({ quantity: "1" });
    await book(event);
    expect((await book(event)).result).toEqual({ ok: false, error: "sold_out" });
    expect((await book({ ...event, slug: "nothing-here" })).result).toEqual({ ok: false, error: "closed" });
  });
});

describe("event figures", () => {
  it("counts bookings, money and arrivals on the event", async () => {
    const event = await makeEvent();
    await book(event, 3);
    const found = await events.getEvent(db(owner), event.id);
    expect(found!.event).toMatchObject({ registered: 3, checkedIn: 0, revenue: 0, due: 1497 });
    expect(found!.tickets[0]).toMatchObject({ sold: 3, total: 50, status: "on-sale" });
    expect((await events.listEvents(db(owner))).find((e) => e.event.id === event.id)!.event.registered).toBe(3);
  });

  it("shows places left to the public", async () => {
    const event = await makeEvent({ quantity: "2" });
    await book(event, 2);
    const found = await events.getPublicEvent(visitor(), event.slug);
    expect(found).toMatchObject({ registrationOpen: true, tickets: [{ left: 0, status: "sold-out" }] });
  });

  it("shows a past event as ended", async () => {
    const event = await makeEvent({ date: "2020-01-01", endDate: "2020-01-01" });
    expect((await events.getEvent(db(owner), event.id))!.event.status).toBe("ended");
  });

  it("explains why a booked ticket cannot be shrunk or removed", async () => {
    const event = await makeEvent();
    await events.addTicket(db(owner), event.id, "INR", { ticketName: "Spare", price: 0, quantity: 5 });
    await book(event, 3);
    expect(await events.updateTicket(db(owner), event.ticket, { ticketName: "General", price: 499, quantity: 2 })).toEqual({ ok: false, error: "below_booked" });
    expect(await events.deleteTicket(db(owner), event.ticket)).toEqual({ ok: false, error: "ticket_in_use" });
  });
});

describe("the guest list and the door", () => {
  it("lists guests and bookings", async () => {
    const event = await makeEvent();
    await book(event, 2);
    expect(await service.listGuests(db(volunteer), event.id)).toMatchObject([
      { name: "Asha Rao", ticket: "General", payment: "due", due: 998, checkedInAt: null, source: "page" },
      { name: "Asha Rao (guest 1)" },
    ]);
    expect(await service.listOrders(db(owner), event.id)).toMatchObject([{ buyer: "Asha Rao", items: "2 x General", count: 2, total: 998, payment: "due", status: "confirmed" }]);
    expect(await service.listOrders(db(volunteer), event.id)).toEqual([]);
  });

  it("checks in, takes payment and cancels", async () => {
    const event = await makeEvent();
    await book(event, 1);
    const [guest] = await service.listGuests(db(door), event.id);
    expect(await service.checkIn(db(door), event.id, { guest: guest.id })).toMatchObject({ ok: true, data: { result: "payment_due", due: 499 } });
    expect(await service.setPaid(db(door), guest.orderId, true)).toEqual({ ok: true, data: null });
    expect(await service.checkIn(db(door), event.id, { guest: guest.id })).toMatchObject({ ok: true, data: { result: "ok", name: "Asha Rao" } });
    expect((await events.getEvent(db(owner), event.id))!.event).toMatchObject({ checkedIn: 1, revenue: 499, due: 0 });
    expect(await service.cancelOrder(db(door), guest.orderId)).toEqual({ ok: false, error: "not_allowed" });
    expect(await service.cancelOrder(db(owner), guest.orderId)).toEqual({ ok: true, data: null });
    expect(await service.listGuests(db(door), event.id)).toEqual([]);
  });

  it("lets only one of two scanners admit a ticket", async () => {
    const event = await makeEvent({ price: "0" });
    await book(event);
    const [guest] = await service.listGuests(db(door), event.id);
    const results = await Promise.all([service.checkIn(db(door), event.id, { guest: guest.id }), service.checkIn(db(owner), event.id, { guest: guest.id })]);
    expect(results.map((r) => r.ok && r.data.result).sort()).toEqual(["already", "ok"]);
  });

  it("imports a list and reports when it does not fit", async () => {
    const event = await makeEvent({ quantity: "1" });
    const row = { name: "Ravi", email: "ravi@example.com", company: "", ticket_type_id: event.ticket };
    expect(await service.importGuests(db(owner), event.id, [row, row])).toEqual({ ok: false, error: "sold_out" });
    expect(await service.importGuests(db(owner), event.id, [row])).toEqual({ ok: true, data: 1 });
    expect(await service.importGuests(db(volunteer), event.id, [row])).toEqual({ ok: false, error: "not_allowed" });
  });
});

describe("large events", () => {
  it("lists every guest and booking beyond the database's page size", async () => {
    const event = await makeEvent({ capacity: "2000", quantity: "2000" });
    for (let batch = 0; batch < 3; batch++) {
      const rows = Array.from({ length: 400 }, (_, i) => ({ name: `Guest ${batch}-${i}`, email: `g${batch}-${i}@example.com`, company: "", ticket_type_id: event.ticket }));
      expect(await service.importGuests(db(owner), event.id, rows)).toEqual({ ok: true, data: 400 });
    }
    const guests = await service.listGuests(db(owner), event.id);
    expect(new Set(guests.map((g) => g.id)).size).toBe(1200);
    expect(await service.listOrders(db(owner), event.id)).toHaveLength(1200);
  }, 60_000);
});
