import { beforeEach, describe, expect, it, vi } from "vitest";

// The store keeps module-level state, so each test loads a fresh copy.
let store: typeof import("./store");
beforeEach(async () => {
  vi.resetModules();
  store = await import("./store");
});

describe("sendEmail", () => {
  it("keeps what was written, with the subject trimmed", () => {
    const email = store.sendEmail("e1", "  Hello  ", ["asha@example.com"], "<p>Hi</p>");
    expect(email).toMatchObject({ eventId: "e1", subject: "Hello", recipients: ["asha@example.com"], html: "<p>Hi</p>" });
    expect(email.sentAt).toBeTruthy();
    expect(store.sendEmail("e1", "Again", [], "").id).not.toBe(email.id);
  });
});
