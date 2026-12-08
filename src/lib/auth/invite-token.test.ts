import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { newInviteToken } from "./invite-token";

describe("newInviteToken", () => {
  it("returns a URL-safe token and the hash the database compares", () => {
    const { token, hash } = newInviteToken();
    expect(token).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(hash).toBe(createHash("sha256").update(token).digest("hex"));
  });

  it("never repeats", () => {
    expect(newInviteToken().token).not.toBe(newInviteToken().token);
  });
});
