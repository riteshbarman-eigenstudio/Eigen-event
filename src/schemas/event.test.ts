import { describe, expect, it } from "vitest";
import { createEventSchema, eventDetailsSchema, ticketSchema } from "./event";

const details = {
  name: " Demo Summit ",
  summary: "Short",
  description: "",
  category: "conference",
  language: "en",
  tags: "tech, Design ,tech,,",
  format: "in-person",
  venue: "Pune",
  date: "2027-03-14",
  time: "09:00",
  endDate: "2027-03-14",
  endTime: "17:00",
  timezone: "Asia/Kolkata",
  capacity: "100",
  visibility: "public",
  slug: "Demo Summit",
};

const errorsFor = (value: Record<string, unknown>) => {
  const result = eventDetailsSchema.safeParse(value);
  return result.success ? [] : result.error.issues.map((i) => String(i.path[0]));
};

describe("eventDetailsSchema", () => {
  it("cleans the input and converts the times to UTC", () => {
    expect(eventDetailsSchema.parse(details)).toMatchObject({
      name: "Demo Summit",
      slug: "demo-summit",
      tags: ["tech", "Design"],
      capacity: 100,
      startsAt: "2027-03-14T03:30:00.000Z",
      endsAt: "2027-03-14T11:30:00.000Z",
    });
  });

  it("makes the address from the name when left empty", () => {
    expect(eventDetailsSchema.parse({ ...details, slug: "" }).slug).toBe("demo-summit");
  });

  it.each([
    ["endTime", { endTime: "08:00" }],
    ["venue", { venue: "" }],
    ["capacity", { capacity: "0" }],
    ["capacity", { capacity: "2.5" }],
    ["tags", { tags: "a,b,c,d,e,f,g,h,i,j,k" }],
    ["category", { category: "nonsense" }],
    ["timezone", { timezone: "Mars/Olympus" }],
    ["date", { date: "2027-02-30" }],
    ["slug", { slug: "", name: "!!!" }],
    ["name", { name: "  " }],
  ])("reports %s", (field, change) => {
    expect(errorsFor({ ...details, ...change })).toContain(field);
  });

  it("needs no venue for a virtual event", () => {
    expect(errorsFor({ ...details, format: "virtual", venue: "" })).toEqual([]);
  });
});

describe("tickets", () => {
  it("accepts a free ticket", () => {
    expect(ticketSchema.parse({ ticketName: "General", price: "0", quantity: "10" })).toEqual({ ticketName: "General", price: 0, quantity: 10 });
  });

  it.each([{ price: "" }, { price: "-1" }, { price: "9.5" }, { quantity: "0" }, { ticketName: "" }])("rejects %j", (change) => {
    expect(ticketSchema.safeParse({ ticketName: "General", price: "10", quantity: "10", ...change }).success).toBe(false);
  });

  it("does not allow more first tickets than the capacity", () => {
    const result = createEventSchema.safeParse({ ...details, ticketName: "General", price: "0", quantity: "101", publish: "true" });
    expect(result.success).toBe(false);
  });
});
