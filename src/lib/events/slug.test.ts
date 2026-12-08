import { describe, expect, it } from "vitest";
import { slugify } from "./slug";

describe("slugify", () => {
  it.each([
    ["Demo Summit!", "demo-summit"],
    ["  --Hello,   World--  ", "hello-world"],
    ["Café Münch 2027", "cafe-munch-2027"],
    ["!!!", ""],
  ])("%j -> %j", (input, slug) => expect(slugify(input)).toBe(slug));

  it("stays within 80 characters without a trailing dash", () => {
    const slug = slugify(`${"a".repeat(79)} b`);
    expect(slug).toBe("a".repeat(79));
  });
});
