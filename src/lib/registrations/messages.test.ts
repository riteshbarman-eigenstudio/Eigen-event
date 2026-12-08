import { describe, expect, it } from "vitest";
import { bookingMessage, doorMessage } from "./messages";

describe("messages", () => {
  it("has words for every refusal", () => {
    for (const code of ["closed", "sold_out", "email_limit", "too_many", "invalid", "failed"] as const) expect(bookingMessage(code)).toBeTruthy();
    for (const code of ["not_allowed", "sold_out", "invalid", "failed"] as const) expect(doorMessage(code)).toBeTruthy();
  });
});
