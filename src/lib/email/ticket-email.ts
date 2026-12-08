import { renderEmailHtml } from "@/lib/email-template";

interface TicketMail {
  eventName: string;
  when: string;
  where: string;
  count: number;
  /** Formatted amount owed, or null when nothing is. */
  due: string | null;
  ticketUrl: string;
}

/**
 * Deliberately leaves out what the guest typed: anyone can enter anyone's address,
 * so the mail must not carry a stranger's words.
 */
export function ticketEmail({ eventName, when, where, count, due, ticketUrl }: TicketMail) {
  const noun = count === 1 ? "ticket" : "tickets";
  const lines = [
    `Your booking is confirmed: ${count} ${noun}.`,
    due ? `Pay ${due} at the venue.` : null,
    "Show the QR code on your ticket page at the door. Keep this link private: anyone who has it can use your ticket.",
  ].filter(Boolean) as string[];
  return {
    subject: `Your ${noun} for ${eventName}`,
    html: renderEmailHtml({ eventName, eventDate: when, eventCity: where, heading: "You are booked", message: lines.join("\n\n"), ctaLabel: `View your ${noun}`, ctaUrl: ticketUrl }),
    text: [eventName, `${when} · ${where}`, "", ...lines, "", ticketUrl].join("\n"),
  };
}
