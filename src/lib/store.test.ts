import { beforeEach, describe, expect, it, vi } from "vitest";
import type { NewEventInput } from "./store";

const input: NewEventInput = {
  name: "Demo Summit",
  tagline: "",
  date: "2027-03-14",
  time: "09:00",
  timezone: "Asia/Kolkata",
  format: "in-person",
  city: "Pune",
  capacity: 100,
  ticketName: "",
  price: 0,
  quantity: 50,
  slug: "Demo Summit!",
  visibility: "public",
  publish: false,
};

// The store keeps module-level state, so each test loads a fresh copy.
let store: typeof import("./store");
beforeEach(async () => {
  vi.resetModules();
  store = await import("./store");
});

describe("createEvent", () => {
  it("builds a clean slug and starts as a draft", () => {
    const event = store.createEvent(input);
    expect(event.slug).toBe("demo-summit");
    expect(event.status).toBe("draft");
    expect(event.registered).toBe(0);
    expect(store.slugTaken("demo-summit")).toBe(true);
  });

  it("goes on sale when published", () => {
    expect(store.createEvent({ ...input, publish: true }).status).toBe("on-sale");
  });

  it("never reuses a slug", () => {
    const first = store.createEvent(input);
    const second = store.createEvent(input);
    expect(second.slug).not.toBe(first.slug);
  });
});

describe("registerForEvent", () => {
  it("adds up quantity and total, and trims the buyer", () => {
    const event = store.createEvent(input);
    const reg = store.registerForEvent(event.id, "  Asha Rao ", " asha@example.com ", [
      { ticketId: "a", name: "General", qty: 2, price: 100 },
      { ticketId: "b", name: "VIP", qty: 1, price: 500 },
    ]);
    expect(reg).toMatchObject({ buyer: "Asha Rao", email: "asha@example.com", qty: 3, total: 700 });
  });

  it.todo("rejects more tickets than are left");
  it.todo("rejects a registration for a draft or ended event");
});
