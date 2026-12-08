// What the door shows after a scan. Plain functions, so they can be tested.
import { utcToZoned } from "@/lib/events/time";
import { formatMoney } from "@/lib/utils/format";
import type { CheckInResult } from "./types";

export function describeScan(scan: CheckInResult, zone: string): { tone: "success" | "warning" | "error"; title: string; detail: string } {
  const owed = scan.due ? formatMoney(scan.due, scan.currency) : null;
  const name = scan.name ?? "This guest";
  switch (scan.result) {
    case "ok":
      return { tone: owed ? "warning" : "success", title: `Welcome, ${name}`, detail: [scan.ticket, owed && `${owed} still to pay`].filter(Boolean).join(" · ") };
    case "already":
      return { tone: "error", title: "Already checked in", detail: scan.checkedInAt ? `${name} came in at ${utcToZoned(scan.checkedInAt, zone).time}` : name };
    case "payment_due":
      return { tone: "warning", title: `${owed} to pay`, detail: `${name} has not paid for this booking.` };
    case "cancelled":
      return { tone: "error", title: "Cancelled ticket", detail: `${name}'s booking was cancelled.` };
    default:
      return { tone: "error", title: "Not a ticket for this event", detail: "Check the code, or find the guest by name." };
  }
}

const repeatWindow = 5000;

/** A camera sees the same code many times a second. */
export const isRepeat = (code: string, last: { code: string; at: number } | null, now: number) =>
  last !== null && last.code === code && now - last.at < repeatWindow;
