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
  /** Money booked but not yet collected. `revenue` is what has been collected. */
  due: number;
}

export interface StoredTicket extends TicketType {
  currency: string;
  /** Places left, on the public page only. */
  left?: number;
}

export interface EventWithTickets {
  event: StoredEvent;
  tickets: StoredTicket[];
}
