import { describe, expect, it } from "vitest";
import { eventError } from "./messages";

describe("eventError", () => {
  it("points a taken address at its field and keeps what was typed", () => {
    const state = eventError("slug_taken", { slug: "demo" });
    expect(state.fieldErrors?.slug).toBe(state.error);
    expect(state.values).toEqual({ slug: "demo" });
  });

  it("has words for every failure", () => {
    for (const code of ["not_allowed", "needs_ticket", "below_booked", "ticket_in_use", "bad_image", "too_large", "failed"] as const) {
      expect(eventError(code).error).toBeTruthy();
    }
  });
});
