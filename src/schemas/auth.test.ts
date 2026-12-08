import { describe, expect, it } from "vitest";
import { inviteSchema, organizationSchema, signInSchema, signUpSchema } from "./auth";

const signUp = { name: " Asha Rao ", organization: "Bright Labs", email: " Asha@Example.COM ", password: "long-enough" };

describe("signUpSchema", () => {
  it("trims names and lower-cases the email", () => {
    expect(signUpSchema.parse(signUp)).toEqual({ name: "Asha Rao", organization: "Bright Labs", email: "asha@example.com", password: "long-enough" });
  });

  it.each([
    ["name", "  "],
    ["email", "not-an-email"],
    ["password", "short"],
    ["password", "x".repeat(73)],
    ["name", "x".repeat(121)],
  ])("rejects a bad %s", (field, value) => {
    expect(signUpSchema.safeParse({ ...signUp, [field]: value }).success).toBe(false);
  });

  it("allows no organisation, for invited people", () => {
    expect(signUpSchema.safeParse({ ...signUp, organization: undefined }).success).toBe(true);
  });
});

describe("other schemas", () => {
  it("needs a password to sign in", () => {
    expect(signInSchema.safeParse({ email: "a@example.com", password: "" }).success).toBe(false);
  });

  it("accepts only known roles in an invite", () => {
    expect(inviteSchema.safeParse({ email: "a@example.com", role: "door_staff" }).success).toBe(true);
    expect(inviteSchema.safeParse({ email: "a@example.com", role: "admin" }).success).toBe(false);
  });

  it("limits organisation settings", () => {
    expect(organizationSchema.safeParse({ name: "Org", contactEmail: "", currency: "INR" }).success).toBe(true);
    expect(organizationSchema.safeParse({ name: "Org", contactEmail: "nope", currency: "INR" }).success).toBe(false);
    expect(organizationSchema.safeParse({ name: "Org", contactEmail: "", currency: "GBP" }).success).toBe(false);
  });
});
