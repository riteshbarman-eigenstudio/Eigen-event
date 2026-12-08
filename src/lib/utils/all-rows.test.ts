import { describe, expect, it } from "vitest";
import { allRows } from "./all-rows";

const table = (size: number, cap: number) => async (from: number) => ({ data: Array.from({ length: size }, (_, i) => i).slice(from, from + cap), error: null });

describe("allRows", () => {
  it("reads page after page, whatever the server's page size", async () => {
    expect(await allRows(table(2500, 1000))).toHaveLength(2500);
    expect(await allRows(table(7, 3))).toEqual([0, 1, 2, 3, 4, 5, 6]);
    expect(await allRows(table(0, 10))).toEqual([]);
  });

  it("passes on a database error", async () => {
    await expect(allRows(async () => ({ data: null, error: { message: "nope" } }))).rejects.toThrow("nope");
  });
});
