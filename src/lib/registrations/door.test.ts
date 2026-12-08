import { describe, expect, it } from "vitest";
import { describeScan, isRepeat } from "./door";

const zone = "Asia/Kolkata";

describe("describeScan", () => {
  it("welcomes a guest who is let in", () => {
    expect(describeScan({ result: "ok", name: "Asha", ticket: "General", due: 0 }, zone)).toEqual({ tone: "success", title: "Welcome, Asha", detail: "General" });
  });

  it("reminds staff of money still owed by someone let in anyway", () => {
    expect(describeScan({ result: "ok", name: "Asha", ticket: "General", due: 998, currency: "INR" }, zone)).toMatchObject({ tone: "warning", detail: "General · ₹998 still to pay" });
  });

  it("says when a used ticket was first used, in the event's time zone", () => {
    expect(describeScan({ result: "already", name: "Asha", checkedInAt: "2027-03-14T03:45:00Z" }, zone)).toEqual({ tone: "error", title: "Already checked in", detail: "Asha came in at 09:15" });
  });

  it("asks for payment before letting an unpaid ticket in", () => {
    expect(describeScan({ result: "payment_due", name: "Asha", due: 998, currency: "INR" }, zone)).toMatchObject({ tone: "warning", title: "₹998 to pay" });
  });

  it("turns away cancelled and unknown codes", () => {
    expect(describeScan({ result: "cancelled", name: "Asha" }, zone).tone).toBe("error");
    expect(describeScan({ result: "unknown" }, zone)).toMatchObject({ tone: "error", title: "Not a ticket for this event" });
  });
});

describe("isRepeat", () => {
  it("ignores the same code while it stays in front of the camera", () => {
    expect(isRepeat("a", { code: "a", at: 1000 }, 3000)).toBe(true);
    expect(isRepeat("b", { code: "a", at: 1000 }, 3000)).toBe(false);
    expect(isRepeat("a", { code: "a", at: 1000 }, 7000)).toBe(false);
    expect(isRepeat("a", null, 0)).toBe(false);
  });
});
