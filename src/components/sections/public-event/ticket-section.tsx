"use client";

import { startTransition, useActionState, useState } from "react";
import { FormMessage } from "@/components/sections/shared/form-message";
import type { StoredTicket } from "@/lib/events/types";
import { bookTickets } from "@/lib/registrations/actions";
import { formatMoney } from "@/lib/utils/format";
import { maxPerBooking } from "@/schemas/registration";
import { Card, CardBody } from "@/vendor/untitledui/application/card";
import { Button } from "@/vendor/untitledui/base/button";
import { Input } from "@/vendor/untitledui/base/input";
import { Select } from "@/vendor/untitledui/base/select";

interface Props {
  slug: string;
  tickets: StoredTicket[];
  organizer: string;
  /** Why booking is not possible, or null when it is. */
  closed: string | null;
}

/** Tickets, prices and the booking form. */
export function TicketSection({ slug, tickets, organizer, closed }: Props) {
  const [state, dispatch, pending] = useActionState(bookTickets.bind(null, slug), {});
  const available = tickets.filter((t) => t.left === undefined || t.left > 0);
  const [chosen, setChosen] = useState<Record<string, number>>(() => (tickets.length === 1 && available.length === 1 ? { [tickets[0].id]: 1 } : {}));
  const note = closed ?? (available.length === 0 ? "Fully booked." : null);
  const count = tickets.reduce((n, t) => n + (chosen[t.id] ?? 0), 0);
  const total = tickets.reduce((sum, t) => sum + (chosen[t.id] ?? 0) * t.price, 0);

  return (
    <section id="tickets" className="mx-auto w-full max-w-6xl px-4 py-16 md:px-8">
      <h2 className="text-h2 font-semibold text-gray-900">Tickets</h2>
      {note && <p className="mt-2 w-fit rounded-md bg-warning-50 px-3 py-2 text-sm font-medium text-warning-700">{note}</p>}
      <form
        noValidate
        action={dispatch}
        // Submitting by hand keeps what was typed when the server says no.
        onSubmit={(e) => {
          e.preventDefault();
          const data = new FormData(e.currentTarget);
          startTransition(() => dispatch(data));
        }}
        className="mt-6 flex max-w-3xl flex-col gap-6"
      >
        <ul className="flex flex-col gap-4">
          {tickets.map((t) => (
            <li key={t.id}>
              <Card className="flex flex-wrap items-center justify-between gap-4 p-6">
                <div>
                  <h3 className="text-md font-semibold text-gray-900">{t.name}</h3>
                  <p className="text-sm text-gray-600">
                    {t.kind === "free" ? "Free" : `${formatMoney(t.price, t.currency)}, pay at the venue`}
                    {!closed && t.left !== undefined && t.left > 0 && t.left <= 10 ? ` · ${t.left} left` : ""}
                  </p>
                </div>
                {!closed &&
                  (t.left === 0 ? (
                    <span className="text-sm font-semibold text-gray-500">Full</span>
                  ) : (
                    <Select
                      name={`qty_${t.id}`}
                      aria-label={`Number of ${t.name} tickets`}
                      className="w-24"
                      value={String(chosen[t.id] ?? 0)}
                      onChange={(e) => setChosen({ ...chosen, [t.id]: Number(e.target.value) })}
                      options={Array.from({ length: Math.min(maxPerBooking, t.left ?? maxPerBooking) + 1 }, (_, n) => ({ value: String(n), label: String(n) }))}
                    />
                  ))}
              </Card>
            </li>
          ))}
        </ul>
        {tickets.length === 0 && <p className="text-md text-gray-600">No tickets are listed yet.</p>}
        {!note && tickets.length > 0 && (
          <Card>
            <CardBody className="flex flex-col gap-5">
              {state.fieldErrors?.tickets && (
                <p role="alert" className="text-sm font-medium text-error-600">
                  {state.fieldErrors.tickets}
                </p>
              )}
              <div className="grid gap-5 sm:grid-cols-2">
                <Input name="name" label="Your name" autoComplete="name" defaultValue={state.values?.name} error={state.fieldErrors?.name} required />
                <Input name="email" type="email" label="Email" autoComplete="email" hint="Your ticket is sent here." defaultValue={state.values?.email} error={state.fieldErrors?.email} required />
              </div>
              <p className="text-md font-semibold text-gray-900" aria-live="polite">
                {count} {count === 1 ? "ticket" : "tickets"}
                {count > 0 && (total > 0 ? ` · ${formatMoney(total, tickets[0].currency)} to pay at the venue` : " · Free")}
              </p>
              <FormMessage state={state} />
              <p className="text-sm text-gray-500">Your name and email are shared with {organizer}, who runs this event.</p>
              <Button type="submit" size="lg" disabled={pending} className="self-start">
                {pending ? "Booking..." : "Book tickets"}
              </Button>
            </CardBody>
          </Card>
        )}
      </form>
    </section>
  );
}
