// Server only.
import { sendMail } from "@/lib/email/send";
import { ticketEmail } from "@/lib/email/ticket-email";
import { formatEventRange } from "@/lib/events/time";
import { siteUrl } from "@/lib/site";
import { createPublicClient } from "@/lib/supabase/public";
import { formatMoney } from "@/lib/utils/format";
import { getTicket } from "./service";

/** Emails the link to a booking's ticket page. False if it could not be sent. */
export async function emailTicket(to: string, token: string) {
  try {
    const ticket = await getTicket(createPublicClient(), token);
    if (!ticket) return false;
    const mail = ticketEmail({
      eventName: ticket.event.name,
      when: formatEventRange(ticket.event.startsAt, ticket.event.endsAt, ticket.event.timezone),
      where: ticket.event.venue || "Online",
      count: ticket.guests.length,
      due: ticket.payment === "due" ? formatMoney(ticket.total, ticket.currency) : null,
      ticketUrl: `${siteUrl}/t/${token}`,
    });
    return await sendMail({ to, ...mail });
  } catch {
    return false;
  }
}
