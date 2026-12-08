"use client";

// Browser-side demo store (localStorage) for what is not in the database yet:
// registrations, imported attendees and sent emails. Events and tickets come from Supabase.
import { useMemo, useSyncExternalStore } from "react";
import type { Attendee, EmailCampaign, EventItem, Order, Registration, TicketType } from "@/types";

interface State {
  registrations: Registration[];
  emails: EmailCampaign[];
  imported: Record<string, Attendee[]>; // attendees imported from CSV per event id
}

const KEY = "eigen-event-demo-v1";
const EMPTY: State = { registrations: [], emails: [], imported: {} };

let state: State = EMPTY;
let loaded = false;
const listeners = new Set<() => void>();

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw) state = { ...EMPTY, ...(JSON.parse(raw) as State) };
  } catch {
    // ignore corrupt or blocked storage
  }
}

function commit(next: State) {
  state = next;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // storage may be blocked; state still lives in memory
  }
  listeners.forEach((l) => l());
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}
function getSnapshot() {
  load();
  return state;
}
function getServerSnapshot() {
  return EMPTY;
}

export function useStore() {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

// ---------- derived data ----------

export const snapshot = getSnapshot;

/** The event with the demo registration figures added. */
export function withStats<T extends EventItem>(base: T, s: State): T {
  const regs = s.registrations.filter((r) => r.eventId === base.id);
  const imported = s.imported?.[base.id]?.length ?? 0;
  if (regs.length === 0 && imported === 0) return base;
  return {
    ...base,
    registered: base.registered + imported + regs.reduce((n, r) => n + r.qty, 0),
    revenue: base.revenue + regs.reduce((n, r) => n + r.total, 0),
  };
}

export function withSold<T extends TicketType>(eventId: string, tickets: T[], s: State): T[] {
  const regs = s.registrations.filter((r) => r.eventId === eventId);
  return tickets.map((t) => {
    const extra = regs.reduce((n, r) => n + r.lines.filter((l) => l.ticketId === t.id).reduce((m, l) => m + l.qty, 0), 0);
    const sold = t.sold + extra;
    return { ...t, sold, status: sold >= t.total ? "sold-out" : t.status };
  });
}

export function useEventStats<T extends EventItem>(event: T): T {
  const s = useStore();
  return useMemo(() => withStats(event, s), [event, s]);
}

export function useSoldTickets<T extends TicketType>(eventId: string, tickets: T[]): T[] {
  const s = useStore();
  return useMemo(() => withSold(eventId, tickets, s), [eventId, tickets, s]);
}

function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

export function useEventOrders(event: EventItem): Order[] {
  const s = useStore();
  const mine: Order[] = s.registrations
    .filter((r) => r.eventId === event.id)
    .map((r) => ({
      id: r.id,
      buyer: r.buyer,
      email: r.email,
      items: r.lines.map((l) => `${l.qty} x ${l.name}`).join(", "),
      total: r.total,
      status: "paid" as const,
      date: fmtDate(r.createdAt),
    }))
    .reverse();
  return mine;
}

export function useEventAttendees(event: EventItem): Attendee[] {
  const s = useStore();
  const mine: Attendee[] = [];
  for (const r of s.registrations.filter((x) => x.eventId === event.id)) {
    let n = 0;
    for (const l of r.lines) {
      for (let i = 0; i < l.qty; i++) {
        n++;
        mine.push({
          id: `${r.id}-${n}`,
          name: n === 1 ? r.buyer : `${r.buyer} (guest ${n - 1})`,
          email: r.email,
          company: "-",
          ticket: l.name,
          status: "registered",
          source: "Event page",
        });
      }
    }
  }
  return [...mine.reverse(), ...(s.imported?.[event.id] ?? [])];
}

/** Registrations per week for the last 12 weeks (oldest first). */
export function useWeeklyRegistrations(event: EventItem): number[] {
  const s = useStore();
  const weeks = Array<number>(12).fill(0);
  const now = Date.now();
  for (const r of s.registrations.filter((x) => x.eventId === event.id)) {
    const ago = Math.floor((now - new Date(r.createdAt).getTime()) / (7 * 864e5));
    if (ago >= 0 && ago < 12) weeks[11 - ago] += r.qty;
  }
  return weeks;
}

// ---------- actions ----------

export function registerForEvent(eventId: string, buyer: string, email: string, lines: Registration["lines"]): Registration {
  load();
  const reg: Registration = {
    id: `R${Date.now().toString(36).toUpperCase()}${Math.random().toString(36).slice(2, 5).toUpperCase()}`,
    eventId,
    buyer: buyer.trim(),
    email: email.trim(),
    lines,
    qty: lines.reduce((n, l) => n + l.qty, 0),
    total: lines.reduce((n, l) => n + l.qty * l.price, 0),
    createdAt: new Date().toISOString(),
  };
  commit({ ...state, registrations: [...state.registrations, reg] });
  return reg;
}

export function importAttendees(eventId: string, rows: { name: string; email: string; company: string; ticket: string }[]) {
  load();
  const stamp = Date.now().toString(36);
  const added: Attendee[] = rows.map((r, i) => ({
    id: `imp-${stamp}-${i}`,
    name: r.name,
    email: r.email,
    company: r.company || "-",
    ticket: r.ticket || "General admission",
    status: "registered",
    source: "CSV import",
  }));
  commit({ ...state, imported: { ...(state.imported ?? {}), [eventId]: [...(state.imported?.[eventId] ?? []), ...added] } });
  return added.length;
}

export function useEventEmails(eventId: string): EmailCampaign[] {
  const s = useStore();
  return (s.emails ?? []).filter((e) => e.eventId === eventId).reverse();
}

/** Demo send: nothing leaves the browser; the email is saved to the event's sent list. */
export function sendEmail(eventId: string, subject: string, recipients: string[], html: string): EmailCampaign {
  load();
  const email: EmailCampaign = {
    id: `m${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`,
    eventId,
    subject: subject.trim(),
    recipients,
    html,
    sentAt: new Date().toISOString(),
  };
  commit({ ...state, emails: [...(state.emails ?? []), email] });
  return email;
}
