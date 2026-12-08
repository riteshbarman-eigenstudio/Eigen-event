"use client";

// The seven stages of an event, with completion derived from the demo store.
import { useEventEmails, useEventTickets } from "@/lib/store";
import { formatNumber } from "@/lib/utils/format";
import type { EventItem } from "@/types";

export type StepId = "create" | "tickets" | "publish" | "registrations" | "announce" | "check-in" | "wrap-up";

export interface JourneyStep {
  id: StepId;
  title: string;
  short: string;
  description: string;
  /** Live figure for this stage, e.g. "2 ticket types". */
  detail: string;
  done: boolean;
  action: string;
  href: string;
  color: string;
}

/** One accent per stage, shared by the 3D scene and the step trail. */
export const stepColors: Record<StepId, string> = {
  create: "#e4574c",
  tickets: "#f0a53a",
  publish: "#8b6fd6",
  registrations: "#3f9be0",
  announce: "#1fa89a",
  "check-in": "#4cae5c",
  "wrap-up": "#e8bb2e",
};

function plural(n: number, word: string) {
  return `${formatNumber(n)} ${word}${n === 1 ? "" : "s"}`;
}

export function useJourneySteps(event: EventItem | undefined): JourneyStep[] {
  const tickets = useEventTickets(event);
  const emails = useEventEmails(event?.id ?? "");
  const base = event ? `/events/${event.id}` : "";
  const published = !!event && event.status !== "draft";

  const steps: Omit<JourneyStep, "color">[] = [
    {
      id: "create",
      title: "Create the event",
      short: "Create",
      description: "Name it, pick a date and a format. Everything else builds on this.",
      detail: event ? event.name : "No event yet",
      done: !!event,
      action: event ? "Edit details" : "Create event",
      href: event ? `${base}/settings` : "/events/new",
    },
    {
      id: "tickets",
      title: "Add ticket types",
      short: "Tickets",
      description: "Set up free, paid or VIP tickets with a price and a quantity.",
      detail: plural(tickets.length, "ticket type"),
      done: tickets.length > 0,
      action: "Manage tickets",
      href: `${base}/tickets`,
    },
    {
      id: "publish",
      title: "Publish the event page",
      short: "Publish",
      description: "Take the event out of draft so guests can open the page and register.",
      detail: published ? "Page is live" : "Still a draft",
      done: published,
      action: published ? "View overview" : "Publish from overview",
      href: base,
    },
    {
      id: "registrations",
      title: "Get registrations",
      short: "Registrations",
      description: "Share the event page and watch guests sign up.",
      detail: plural(event?.registered ?? 0, "registration"),
      done: (event?.registered ?? 0) > 0,
      action: "View registrations",
      href: `${base}/orders`,
    },
    {
      id: "announce",
      title: "Send an announcement",
      short: "Announce",
      description: "Email your guests the agenda, the venue and anything that changed.",
      detail: plural(emails.length, "email") + " sent",
      done: emails.length > 0,
      action: "Open messaging",
      href: `${base}/messaging`,
    },
    {
      id: "check-in",
      title: "Check guests in",
      short: "Check-in",
      description: "Scan tickets at the door on the day of the event.",
      detail: plural(event?.checkedIn ?? 0, "guest") + " checked in",
      done: (event?.checkedIn ?? 0) > 0,
      action: "Open check-in",
      href: `${base}/check-in`,
    },
    {
      id: "wrap-up",
      title: "Wrap up",
      short: "Wrap up",
      description: "Close the event and review sales, attendance and traffic.",
      detail: event?.status === "ended" ? "Event ended" : "Not ended yet",
      done: event?.status === "ended",
      action: "See analytics",
      href: `${base}/analytics`,
    },
  ];

  return steps.map((s) => ({ ...s, color: stepColors[s.id] }));
}
