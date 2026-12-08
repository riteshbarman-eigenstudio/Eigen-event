import { describe, expect, it } from "vitest";
import { safeRedirect } from "./redirect";

describe("safeRedirect", () => {
  it("keeps paths inside the app", () => {
    expect(safeRedirect("/team")).toBe("/team");
    expect(safeRedirect("/events/abc?tab=tickets#top")).toBe("/events/abc?tab=tickets#top");
  });

  it.each([
    "https://evil.example",
    "//evil.example",
    "/\\evil.example",
    "/\t/evil.example",
    "/\n/evil.example",
    "javascript:alert(1)",
    "team",
    "",
  ])("refuses %j", (value) => {
    expect(safeRedirect(value)).toBe("/dashboard");
  });

  it("refuses values that are not text", () => {
    expect(safeRedirect(null)).toBe("/dashboard");
    expect(safeRedirect(["/team"])).toBe("/dashboard");
  });
});
