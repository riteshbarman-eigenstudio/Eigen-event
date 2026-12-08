import { describe, expect, it } from "vitest";
import { bookingSchema } from "./registration";

const a = "7f9c24e5-1c2b-4a52-9a57-0f6a2b0c1d11";
const b = "2b1d6c70-8e0e-4f6a-9d3b-6f2f5a9f0e22";
const form = (extra: Record<string, string> = { [`qty_${a}`]: "2" }) => ({ name: " Asha Rao ", email: " Asha@Example.com ", ...extra });
const errorsOf = (input: Record<string, string>) => bookingSchema.safeParse(input).error?.issues.map((i) => i.path[0]);

describe("bookingSchema", () => {
  it("cleans the buyer and lists the chosen tickets", () => {
    expect(bookingSchema.parse(form({ [`qty_${a}`]: "2", [`qty_${b}`]: "0", other: "x" }))).toEqual({
      name: "Asha Rao",
      email: "asha@example.com",
      items: [{ ticket_type_id: a, quantity: 2 }],
    });
  });

  it("needs a name, a real email and at least one ticket", () => {
    expect(errorsOf({ name: " ", email: "nope", [`qty_${a}`]: "1" })).toEqual(["name", "email"]);
    expect(errorsOf(form({ [`qty_${a}`]: "" }))).toEqual(["tickets"]);
  });

  it.each([["11"], ["-1"], ["1.5"], ["abc"]])("refuses a quantity of %s", (qty) => {
    expect(errorsOf(form({ [`qty_${a}`]: qty }))).toEqual(["tickets"]);
  });

  it("allows at most 10 tickets in all, and only real ticket ids", () => {
    expect(errorsOf(form({ [`qty_${a}`]: "6", [`qty_${b}`]: "5" }))).toEqual(["tickets"]);
    expect(errorsOf(form({ qty_nonsense: "1" }))).toEqual(["tickets"]);
  });
});
