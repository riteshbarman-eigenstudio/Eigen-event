import { Footer } from "@/components/layout/footer";
import { PublicHeader } from "@/components/layout/public-header";
import { formatEventRange } from "@/lib/events/time";
import type { GuestTicket } from "@/lib/registrations/types";
import { formatMoney } from "@/lib/utils/format";
import { Card } from "@/vendor/untitledui/application/card";
import { Button } from "@/vendor/untitledui/base/button";

type Ticket = Omit<GuestTicket, "guests"> & { guests: (GuestTicket["guests"][number] & { qr: string })[] };

const freshNotes: Record<string, string> = {
  sent: "You are booked. We have emailed you a link to this page.",
  unsent: "You are booked, but the email could not be sent. Save this page's address now.",
};

export function TicketPage({ ticket, fresh }: { ticket: Ticket; fresh?: string }) {
  const { event } = ticket;
  const cancelled = ticket.status === "cancelled";
  return (
    <>
      <PublicHeader cta={false} />
      <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-10">
        {!cancelled && fresh && freshNotes[fresh] && (
          <p role="status" className={fresh === "sent" ? "rounded-md bg-success-50 px-4 py-3 text-sm text-success-700" : "rounded-md bg-warning-50 px-4 py-3 text-sm text-warning-700"}>
            {freshNotes[fresh]}
          </p>
        )}
        <div className="flex flex-col gap-2">
          <h1 className="text-h2 font-semibold break-words text-gray-900">{event.name}</h1>
          <p className="text-md text-gray-600">{formatEventRange(event.startsAt, event.endsAt, event.timezone)}</p>
          <p className="text-md text-gray-600">{event.venue || "Online"}</p>
          <p className="text-sm text-gray-500">
            Booked by {ticket.buyerName} · Organised by {event.organizer}
          </p>
        </div>
        {cancelled ? (
          <p className="rounded-md bg-error-50 px-4 py-3 text-md font-medium text-error-700">This booking was cancelled. These tickets can no longer be used.</p>
        ) : (
          <>
            {ticket.payment !== "free" && (
              <p className="rounded-md bg-gray-100 px-4 py-3 text-md font-semibold text-gray-900">
                {ticket.payment === "due" ? `Pay ${formatMoney(ticket.total, ticket.currency)} at the venue.` : `Paid: ${formatMoney(ticket.total, ticket.currency)}.`}
              </p>
            )}
            <ul className="grid gap-4 sm:grid-cols-2">
              {ticket.guests.map((guest) => (
                <li key={guest.code}>
                  <Card className="flex h-full flex-col items-center gap-3 p-6 text-center">
                    {/* eslint-disable-next-line @next/next/no-img-element -- a data URL made on the server */}
                    <img src={guest.qr} alt={`Entry code for ${guest.name}`} width={240} height={240} />
                    <p className="text-md font-semibold break-words text-gray-900">{guest.name}</p>
                    <p className="text-sm text-gray-600">{guest.ticket}</p>
                    <p className="text-xs break-all text-gray-500">{guest.code}</p>
                  </Card>
                </li>
              ))}
            </ul>
            <p className="text-sm text-gray-500">Show the code at the door. Keep this page&apos;s address private.</p>
          </>
        )}
        <Button href={`/e/${event.slug}`} color="secondary" className="self-start">
          Event page
        </Button>
      </main>
      <Footer />
    </>
  );
}
