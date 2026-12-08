import { describe, expect, it } from "vitest";
import { readGuestCsv } from "./import";

const tickets = [
  { id: "t1", name: "General" },
  { id: "t2", name: "VIP" },
];

describe("readGuestCsv", () => {
  it("matches ticket names whatever their case", () => {
    expect(readGuestCsv("Name,Email,Company,Ticket\nAsha, ASHA@example.com ,Nova,vip", tickets)).toEqual({
      ok: true,
      rows: [{ name: "Asha", email: "asha@example.com", company: "Nova", ticket_type_id: "t2" }],
    });
  });

  it("lets the ticket be left out when there is only one", () => {
    expect(readGuestCsv("name,email\nAsha,asha@example.com", [tickets[0]])).toMatchObject({ ok: true, rows: [{ ticket_type_id: "t1", company: "" }] });
  });

  it("imports nothing if any row is wrong, and says which", () => {
    const result = readGuestCsv("name,email,ticket\nAsha,asha@example.com,General\n,b@example.com,General\nC,not-an-email,General\nD,d@example.com,Gold\nE,e@example.com,", tickets);
    expect(result).toEqual({ ok: false, error: expect.stringContaining("rows 3, 4, 5, 6") });
  });

  it("says row, not rows, when only one is wrong", () => {
    expect(readGuestCsv("name,email\nAsha,nope", [tickets[0]])).toEqual({ ok: false, error: expect.stringContaining("Check row 2:") });
  });

  it("refuses a file without the needed columns, with no rows, or with too many", () => {
    expect(readGuestCsv("who,mail\nAsha,a@example.com", tickets).ok).toBe(false);
    expect(readGuestCsv("name,email\n", tickets).ok).toBe(false);
    expect(readGuestCsv(`name,email\n${"A,a@example.com\n".repeat(501)}`, [tickets[0]]).ok).toBe(false);
    expect(readGuestCsv(`name,email\n${"x".repeat(121)},a@example.com`, [tickets[0]]).ok).toBe(false);
  });
});
