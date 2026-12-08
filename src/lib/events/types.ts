import type { EventItem, TicketType } from "@/types";

/** An event stored in the database. */
export interface StoredEvent extends EventItem {
  endsAt: string; // ISO
  timezone: string;
  visibility: "public" | "unlisted" | "private";
  description: string;
  category: string;
  language: string;
  tags: string[];
  thumbnailUrl: string | null;
}

export interface StoredTicket extends TicketType {
  currency: string;
}

export interface EventWithTickets {
  event: StoredEvent;
  tickets: StoredTicket[];
}
