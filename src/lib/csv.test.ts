import { describe, expect, it } from "vitest";
import { parseCsv, toCsv } from "./csv";

describe("toCsv", () => {
  it("quotes cells that hold commas, quotes or new lines", () => {
    expect(toCsv(["a", "b", "c"], [["x,y", 'say "hi"', "line1\nline2"]])).toBe('a,b,c\r\n"x,y","say ""hi""","line1\nline2"');
  });
});

describe("toCsv safety", () => {
  it("neutralises text a spreadsheet would run as a formula", () => {
    for (const text of ["=1+1", "+44 20", "-2", "@SUM(A1)", "\t=1", "\r=1"]) {
      expect(parseCsv(toCsv(["a"], [[text]]))[1][0]).toBe(`'${text}`);
    }
  });

  it("leaves numbers and ordinary text alone", () => {
    expect(toCsv(["a", "b"], [[-5, "Asha = Rao"]])).toBe("a,b\r\n-5,Asha = Rao");
  });
});

describe("parseCsv", () => {
  it("reads back what toCsv writes", () => {
    const rows = [["Rao, Asha", 'The "Lab"', "two\nlines"]];
    expect(parseCsv(toCsv(["a", "b", "c"], rows))).toEqual([["a", "b", "c"], ...rows]);
  });

  it("ignores a byte-order mark and blank lines", () => {
    expect(parseCsv("﻿name,email\n\nAsha,asha@example.com\r\n,\n")).toEqual([
      ["name", "email"],
      ["Asha", "asha@example.com"],
    ]);
  });

  it("returns no rows for empty input", () => {
    expect(parseCsv("")).toEqual([]);
  });

});
