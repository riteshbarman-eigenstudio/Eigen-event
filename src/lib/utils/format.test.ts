import { describe, expect, it } from "vitest";
import { formatMoney, formatNumber, percent } from "./format";

describe("format helpers", () => {
  it("formats rupees without decimals", () => {
    expect(formatMoney(499)).toBe("₹499");
    expect(formatMoney(125000)).toBe("₹1,25,000");
  });

  it("groups plain numbers", () => {
    expect(formatNumber(200000)).toBe("200,000");
  });

  it("rounds percentages and never divides by zero", () => {
    expect(percent(1, 3)).toBe(33);
    expect(percent(5, 0)).toBe(0);
  });
});
