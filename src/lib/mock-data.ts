// Sample data for screens that have no backend yet.
import type {
  Campaign,
  Integration,
  PromoCode,
  TicketType,
  TrafficSource,
} from "@/types";

export const tickets: TicketType[] = [
  { id: "t1", name: "General admission", kind: "paid", price: 49, sold: 412, total: 500, status: "on-sale", waitlist: 0 },
  { id: "t2", name: "Workshop pass", kind: "paid", price: 129, sold: 96, total: 150, status: "on-sale", waitlist: 0 },
  { id: "t3", name: "VIP, all access", kind: "vip", price: 399, sold: 60, total: 60, status: "sold-out", waitlist: 38 },
  { id: "t4", name: "Community (free)", kind: "free", price: 0, sold: 716, total: 800, status: "on-sale", waitlist: 0 },
];

export const promoCodes: PromoCode[] = [
  { code: "EARLYBIRD", discount: "20% off", used: 212, limit: 300, active: true },
  { code: "SPEAKER100", discount: "100% off", used: 24, limit: 30, active: true },
  { code: "PARTNER15", discount: "₹15 off", used: 41, limit: 100, active: false },
];

export const campaigns: Campaign[] = [
  { id: "c1", name: "Early-bird announcement", channel: "Email", audience: "All contacts", status: "sent", openRate: 48, date: "12 Nov 2026" },
  { id: "c2", name: "Agenda is live", channel: "Email", audience: "Registered", status: "sent", openRate: 61, date: "18 Nov 2026" },
  { id: "c3", name: "One week to go", channel: "Email", audience: "Registered", status: "scheduled", date: "7 Mar 2027" },
  { id: "c4", name: "Doors open reminder", channel: "SMS", audience: "Registered", status: "draft", date: "14 Mar 2027" },
];

export const integrations: Integration[] = [
  { id: "i1", name: "Stripe", description: "Accept cards and wallets.", connected: true },
  { id: "i2", name: "Razorpay", description: "Accept UPI and local cards.", connected: false },
  { id: "i3", name: "Zoom", description: "Stream sessions to online guests.", connected: false },
  { id: "i4", name: "Google Calendar", description: "Add sessions to attendee calendars.", connected: true },
  { id: "i5", name: "Mailchimp", description: "Sync contacts and campaigns.", connected: false },
  { id: "i6", name: "Zapier", description: "Send events to 5,000+ apps.", connected: false },
];

export const salesByWeek = [12, 18, 15, 26, 34, 29, 41, 46, 55, 52, 68, 78];

export const trafficSources: TrafficSource[] = [
  { name: "Email", share: 38 },
  { name: "LinkedIn", share: 27 },
  { name: "Referral", share: 21 },
  { name: "Direct", share: 14 },
];
