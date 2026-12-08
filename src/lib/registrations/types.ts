export type Payment = "free" | "due" | "paid";

/** One ticket holder, as staff see them. Amounts are in whole currency units. */
export interface Guest {
  id: string;
  orderId: string;
  name: string;
  email: string;
  company: string;
  ticket: string;
  source: "page" | "import";
  payment: Payment;
  /** Owed for the whole booking this guest belongs to. */
  due: number;
  currency: string;
  checkedInAt: string | null;
  createdAt: string;
}

export interface OrderSummary {
  id: string;
  reference: string;
  buyer: string;
  email: string;
  items: string;
  count: number;
  total: number;
  currency: string;
  payment: Payment;
  status: "confirmed" | "cancelled";
  source: "page" | "import";
  createdAt: string;
}

/** What the holder of a secret link sees. */
export interface GuestTicket {
  buyerName: string;
  status: "confirmed" | "cancelled";
  payment: Payment;
  total: number;
  currency: string;
  event: { name: string; slug: string; startsAt: string; endsAt: string; timezone: string; venue: string; organizer: string };
  guests: { name: string; ticket: string; code: string }[];
}

export interface CheckInResult {
  result: "ok" | "already" | "payment_due" | "cancelled" | "unknown";
  guest?: string;
  name?: string;
  ticket?: string;
  orderId?: string;
  due?: number;
  currency?: string;
  checkedInAt?: string | null;
}
