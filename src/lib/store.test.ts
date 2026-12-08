import { beforeEach, describe, expect, it, vi } from "vitest";
import type { EventItem, TicketType } from "@/types";

const event = { id: "e1", registered: 0, revenue: 0 } as EventItem;
const ticket = { id: "a", name: "General", sold: 0, total: 3, status: "on-sale" } as TicketType;
const lines = [{ ticketId: "a", name: "General", qty: 2, price: 100 }];

// The store keeps module-level state, so each test loads a fresh copy.
let store: typeof import("./store");
beforeEach(async () => {
  vi.resetModules();
  store = await import("./store");
});

describe("registerForEvent", () => {
  it("adds up quantity and total, and trims the buyer", () => {
    const reg = store.registerForEvent("e1", "  Asha Rao ", " asha@example.com ", [...lines, { ticketId: "b", name: "VIP", qty: 1, price: 500 }]);
    expect(reg).toMatchObject({ buyer: "Asha Rao", email: "asha@example.com", qty: 3, total: 700 });
  });

  it.todo("rejects more tickets than are left");
  it.todo("rejects a registration for a draft or ended event");
});

describe("demo figures", () => {
  it("adds registrations and imports to an event", () => {
    store.registerForEvent("e1", "Asha", "asha@example.com", lines);
    store.importAttendees("e1", [{ name: "Ravi", email: "ravi@example.com", company: "", ticket: "" }]);
    store.registerForEvent("other", "Lin", "lin@example.com", lines);
    expect(store.withStats(event, store.snapshot())).toMatchObject({ registered: 3, revenue: 200 });
  });

  it("counts sold tickets and marks a full type", () => {
    store.registerForEvent("e1", "Asha", "asha@example.com", lines);
    expect(store.withSold("e1", [ticket], store.snapshot())[0]).toMatchObject({ sold: 2, status: "on-sale" });
    store.registerForEvent("e1", "Ravi", "ravi@example.com", lines);
    expect(store.withSold("e1", [ticket], store.snapshot())[0]).toMatchObject({ sold: 4, status: "sold-out" });
  });
});
