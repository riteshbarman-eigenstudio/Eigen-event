"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { StoredEvent, StoredTicket } from "@/lib/events/types";
import { useEventStats, useSoldTickets } from "@/lib/store";

const EventContext = createContext<{ event: StoredEvent; tickets: StoredTicket[] } | null>(null);

/** Loaded on the server by the event layout; demo registration figures are added here. */
export function EventProvider({ event, tickets, children }: { event: StoredEvent; tickets: StoredTicket[]; children: ReactNode }) {
  const withStats = useEventStats(event);
  const withSold = useSoldTickets(event.id, tickets);
  return <EventContext.Provider value={{ event: withStats, tickets: withSold }}>{children}</EventContext.Provider>;
}

function useEventContext() {
  const ctx = useContext(EventContext);
  if (!ctx) throw new Error("useEvent must be used inside EventProvider");
  return ctx;
}

/** The event currently open under /events/[eventId]. */
export const useEvent = () => useEventContext().event;
export const useTickets = () => useEventContext().tickets;
