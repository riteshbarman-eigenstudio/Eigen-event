import { describe, expect, it } from "vitest";
import { formatEventDate, isTimeZone, utcToZoned, zonedToUtc } from "./time";

describe("zonedToUtc", () => {
  it.each([
    ["2027-03-14", "09:00", "Asia/Kolkata", "2027-03-14T03:30:00.000Z"],
    ["2027-03-13", "09:00", "America/New_York", "2027-03-13T14:00:00.000Z"], // before daylight saving
    ["2027-03-14", "09:00", "America/New_York", "2027-03-14T13:00:00.000Z"], // after it starts
    ["2027-07-01", "00:30", "Europe/London", "2027-06-30T23:30:00.000Z"],
    ["2027-01-01", "00:00", "UTC", "2027-01-01T00:00:00.000Z"],
  ])("%s %s in %s", (date, time, zone, utc) => {
    expect(zonedToUtc(date, time, zone)).toBe(utc);
  });

  it("round-trips through utcToZoned", () => {
    for (const zone of ["Asia/Kolkata", "America/New_York", "Pacific/Auckland"]) {
      expect(utcToZoned(zonedToUtc("2027-11-07", "18:45", zone), zone)).toEqual({ date: "2027-11-07", time: "18:45" });
    }
  });
});

describe("isTimeZone", () => {
  it("accepts real zones only", () => {
    expect(isTimeZone("Asia/Kolkata")).toBe(true);
    expect(isTimeZone("UTC")).toBe(true);
    expect(isTimeZone("Mars/Olympus")).toBe(false);
    expect(isTimeZone("")).toBe(false);
  });
});

describe("formatEventDate", () => {
  it("shows the day in the event's zone, not the server's", () => {
    expect(formatEventDate("2027-03-14T20:00:00Z", "Asia/Kolkata")).toBe("15 Mar 2027");
    expect(formatEventDate("2027-03-14T20:00:00Z", "America/New_York")).toBe("14 Mar 2027");
  });
});
