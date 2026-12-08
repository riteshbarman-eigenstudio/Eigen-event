import { describe, expect, it } from "vitest";
import { renderEmailHtml, type EmailContent } from "./email-template";

const content: EmailContent = {
  eventName: "Demo Summit",
  eventDate: "14 March 2027",
  eventCity: "Pune",
  heading: "Registration is open",
  message: "First paragraph.\n\nSecond paragraph.",
  ctaLabel: "Register now",
  ctaUrl: "https://example.com/e/demo",
};

describe("renderEmailHtml", () => {
  it("escapes user text", () => {
    const html = renderEmailHtml({ ...content, heading: "<script>alert(1)</script>" });
    expect(html).not.toContain("<script>");
    expect(html).toContain("&lt;script&gt;");
  });

  it("refuses non-web links", () => {
    const html = renderEmailHtml({ ...content, ctaUrl: "javascript:alert(1)" });
    expect(html).not.toContain("javascript:");
    expect(html).toContain('href="#"');
  });

  it("splits paragraphs and drops the button when it has no label", () => {
    const html = renderEmailHtml({ ...content, ctaLabel: " " });
    expect(html).toContain(">First paragraph.</p>");
    expect(html).toContain(">Second paragraph.</p>");
    expect(html).not.toContain("<a href");
  });
});
