"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { StoredEvent, StoredTicket } from "@/lib/events/types";

const EventContext = createContext<{ event: StoredEvent; tickets: StoredTicket[] } | null>(null);

/** Loaded on the server by the event layout. */
export function EventProvider({ event, tickets, children }: { event: StoredEvent; tickets: StoredTicket[]; children: ReactNode }) {
  return <EventContext.Provider value={{ event, tickets }}>{children}</EventContext.Provider>;
}

function useEventContext() {
  const ctx = useContext(EventContext);
  if (!ctx) throw new Error("useEvent must be used inside EventProvider");
  return ctx;
}

/** The event currently open under /events/[eventId]. */
export const useEvent = () => useEventContext().event;
export const useTickets = () => useEventContext().tickets;
