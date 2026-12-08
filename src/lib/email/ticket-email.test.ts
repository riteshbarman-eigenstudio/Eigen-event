import { describe, expect, it } from "vitest";
import { ticketEmail } from "./ticket-email";

const base = {
  eventName: "Demo <Summit>",
  when: "Sun, 14 Mar 2027, 09:00 to 17:00 IST",
  where: "Pune",
  count: 2,
  due: "₹998",
  ticketUrl: "https://example.com/t/abc",
};

describe("ticketEmail", () => {
  it("links to the ticket and states what is owed", () => {
    const mail = ticketEmail(base);
    expect(mail.subject).toBe("Your tickets for Demo <Summit>");
    expect(mail.html).toContain('href="https://example.com/t/abc"');
    expect(mail.html).toContain("₹998");
    expect(mail.html).toContain("Demo &lt;Summit&gt;");
    expect(mail.text).toContain("https://example.com/t/abc");
    expect(mail.text).toContain("Pay ₹998 at the venue");
  });

  it("says nothing about money for a free booking", () => {
    const mail = ticketEmail({ ...base, count: 1, due: null });
    expect(mail.subject).toBe("Your ticket for Demo <Summit>");
    expect(mail.text).not.toContain("venue.");
  });
});
