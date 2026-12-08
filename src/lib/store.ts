"use client";

// Browser-side demo store (localStorage) for what has no backend yet: the Messaging screen's
// sent emails. Nothing is really sent. Everything else comes from Supabase.
import { useMemo, useSyncExternalStore } from "react";
import type { EmailCampaign } from "@/types";

interface State {
  emails: EmailCampaign[];
}

const KEY = "eigen-event-demo-v1";
const EMPTY: State = { emails: [] };

let state: State = EMPTY;
let loaded = false;
const listeners = new Set<() => void>();

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const raw = window.localStorage.getItem(KEY);
    // Older saves also held demo registrations; only the emails are kept.
    if (raw) state = { emails: (JSON.parse(raw) as State).emails ?? [] };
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

export function useEventEmails(eventId: string): EmailCampaign[] {
  const s = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  return useMemo(() => s.emails.filter((e) => e.eventId === eventId).reverse(), [s, eventId]);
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
  commit({ emails: [...state.emails, email] });
  return email;
}
