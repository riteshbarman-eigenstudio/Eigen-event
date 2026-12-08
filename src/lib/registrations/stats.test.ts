import { describe, expect, it } from "vitest";
import { weeklyCounts } from "./stats";

const now = new Date("2027-03-14T12:00:00Z");
const daysAgo = (n: number) => new Date(now.getTime() - n * 864e5).toISOString();

describe("weeklyCounts", () => {
  it("counts per week, oldest first, over twelve weeks", () => {
    const weeks = weeklyCounts([daysAgo(0), daysAgo(1), daysAgo(8), daysAgo(80), daysAgo(90)], now);
    expect(weeks).toHaveLength(12);
    expect(weeks[11]).toBe(2);
    expect(weeks[10]).toBe(1);
    expect(weeks[0]).toBe(1);
    expect(weeks.reduce((a, b) => a + b)).toBe(4);
  });

  it("counts a booking made a moment ahead of this clock in the current week", () => {
    expect(weeklyCounts([daysAgo(-0.001)], now)[11]).toBe(1);
  });
});
