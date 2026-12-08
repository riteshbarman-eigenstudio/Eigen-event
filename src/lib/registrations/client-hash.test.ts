import { describe, expect, it } from "vitest";
import { clientHash } from "./client-hash";

describe("clientHash", () => {
  it("is stable for one address and does not contain it", () => {
    const hash = clientHash("203.0.113.7, 10.0.0.1", "secret");
    expect(hash).toBe(clientHash("203.0.113.7", "secret"));
    expect(hash).toMatch(/^[0-9a-f]{64}$/);
  });

  it("differs by address and by secret", () => {
    expect(clientHash("203.0.113.7", "secret")).not.toBe(clientHash("203.0.113.8", "secret"));
    expect(clientHash("203.0.113.7", "secret")).not.toBe(clientHash("203.0.113.7", "other"));
  });

  it("puts callers without an address together", () => {
    expect(clientHash(null, "secret")).toBe(clientHash("", "secret"));
  });
});
