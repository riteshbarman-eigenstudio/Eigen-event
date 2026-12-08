import { describe, expect, it } from "vitest";
import { isProtectedPath } from "./routes";

describe("isProtectedPath", () => {
  it.each(["/dashboard", "/events", "/events/abc/tickets", "/team", "/settings", "/contacts", "/integrations", "/tutorial", "/onboarding"])(
    "protects %s",
    (path) => expect(isProtectedPath(path)).toBe(true),
  );

  it.each(["/", "/login", "/signup", "/e/demo-summit", "/tickets/R1", "/invite/abc", "/eventsarchive", "/demo.html"])("leaves %s open", (path) =>
    expect(isProtectedPath(path)).toBe(false),
  );
});
