import { describe, expect, it } from "vitest";
import { fieldsOfStep, stepWithError } from "./wizard";

describe("stepWithError", () => {
  it("opens the earliest step with an error", () => {
    expect(stepWithError({ slug: "taken", capacity: "too low" })).toBe(1);
    expect(stepWithError({ slug: "taken" })).toBe(3);
  });

  it("is -1 without errors", () => {
    expect(stepWithError()).toBe(-1);
    expect(stepWithError({ name: undefined })).toBe(-1);
  });

  it("knows the fields of a step", () => {
    expect(fieldsOfStep(2)).toContain("price");
    expect(fieldsOfStep(9)).toEqual([]);
  });
});
