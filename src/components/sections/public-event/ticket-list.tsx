import type { StoredTicket } from "@/lib/events/types";
import { formatMoney } from "@/lib/utils/format";
import { Card } from "@/vendor/untitledui/application/card";

/** Tickets and prices only. Registration arrives in Phase 3. */
export function TicketList({ tickets, ended }: { tickets: StoredTicket[]; ended: boolean }) {
  return (
    <section id="tickets" className="mx-auto w-full max-w-6xl px-4 py-16 md:px-8">
      <h2 className="text-h2 font-semibold text-gray-900">Tickets</h2>
      <p className="mt-2 w-fit rounded-md bg-warning-50 px-3 py-2 text-sm font-medium text-warning-700">
        {ended ? "This event has ended." : "Registration opening soon."}
      </p>
      {tickets.length === 0 && <p className="mt-6 text-md text-gray-600">No tickets are listed yet.</p>}
      <ul className="mt-6 flex max-w-3xl flex-col gap-4">
        {tickets.map((t) => (
          <li key={t.id}>
            <Card className="flex flex-wrap items-center justify-between gap-4 p-6">
              <h3 className="text-md font-semibold text-gray-900">{t.name}</h3>
              <p className="text-md font-semibold text-gray-900">{t.kind === "free" ? "Free" : formatMoney(t.price, t.currency)}</p>
            </Card>
          </li>
        ))}
      </ul>
    </section>
  );
}
