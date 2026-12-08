import { describe, expect, it } from "vitest";
import { signInSchema } from "@/schemas/auth";
import { parseForm } from "./form-state";

function form(values: Record<string, string>) {
  const data = new FormData();
  Object.entries(values).forEach(([k, v]) => data.set(k, v));
  return data;
}

describe("parseForm", () => {
  it("returns the parsed data", () => {
    expect(parseForm(signInSchema, form({ email: "A@example.com", password: "x" })).data).toEqual({ email: "a@example.com", password: "x" });
  });

  it("reports one message per field and never echoes the password", () => {
    const result = parseForm(signInSchema, form({ email: "bad", password: "" }));
    expect(result.data).toBeUndefined();
    expect(Object.keys(result.state!.fieldErrors!)).toEqual(["email", "password"]);
    expect(result.state!.values).toEqual({ email: "bad" });
  });
});
