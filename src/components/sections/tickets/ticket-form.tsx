"use client";

import { useActionState, useEffect } from "react";
import { FormMessage } from "@/components/sections/shared/form-message";
import { useEvent } from "@/context/event-context";
import { saveTicket } from "@/lib/events/actions";
import type { StoredTicket } from "@/lib/events/types";
import { Card, CardBody, CardHeader } from "@/vendor/untitledui/application/card";
import { Button } from "@/vendor/untitledui/base/button";
import { Input } from "@/vendor/untitledui/base/input";

/** Adds a ticket type, or edits `ticket`. Calls `onDone` once saved. */
export function TicketForm({ ticket, onDone }: { ticket?: StoredTicket; onDone: () => void }) {
  const event = useEvent();
  const [state, action, pending] = useActionState(saveTicket.bind(null, event.id, ticket?.id ?? null), {});
  const field = (name: string, current?: string | number) => ({
    name,
    id: `${name}-${ticket?.id ?? "new"}`,
    defaultValue: state.values?.[name] ?? current,
    error: state.fieldErrors?.[name],
  });

  useEffect(() => {
    if (state.message) onDone();
  }, [state, onDone]);

  return (
    <Card>
      <CardHeader title={ticket ? `Edit ${ticket.name}` : "New ticket type"} />
      <CardBody>
        <form noValidate action={action} className="flex flex-col gap-5">
          <div className="grid gap-5 sm:grid-cols-3">
            <Input {...field("ticketName", ticket?.name)} label="Name" placeholder="Early bird" />
            <Input {...field("price", ticket?.price)} type="number" min={0} label="Price (₹)" placeholder="299" />
            <Input {...field("quantity", ticket?.total)} type="number" min={1} label="Quantity" placeholder="100" />
          </div>
          <FormMessage state={state} />
          <div className="flex gap-3">
            <Button type="submit" disabled={pending}>
              Save ticket type
            </Button>
            <Button color="secondary" onClick={onDone}>
              Cancel
            </Button>
          </div>
        </form>
      </CardBody>
    </Card>
  );
}
