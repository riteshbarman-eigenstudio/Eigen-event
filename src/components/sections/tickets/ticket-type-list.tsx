"use client";

import { useCallback, useState, useTransition } from "react";
import { FormMessage } from "@/components/sections/shared/form-message";
import type { FormState } from "@/lib/auth/form-state";
import { deleteTicket } from "@/lib/events/actions";
import type { StoredTicket } from "@/lib/events/types";
import { formatMoney, percent } from "@/lib/utils/format";
import { Card } from "@/vendor/untitledui/application/card";
import { Badge, type BadgeColor } from "@/vendor/untitledui/base/badge";
import { Button } from "@/vendor/untitledui/base/button";
import { ProgressBar } from "@/vendor/untitledui/base/progress-bar";
import { TicketForm } from "./ticket-form";

const color: Record<StoredTicket["status"], BadgeColor> = { "on-sale": "success", "sold-out": "gray", scheduled: "warning" };
const label: Record<StoredTicket["status"], string> = { "on-sale": "Open", "sold-out": "Full", scheduled: "Scheduled" };

export function TicketTypeList({ tickets, canEdit, canDelete }: { tickets: StoredTicket[]; canEdit: boolean; canDelete: boolean }) {
  const [editing, setEditing] = useState<string>();
  const [state, setState] = useState<FormState>({});
  const [pending, startTransition] = useTransition();
  const close = useCallback(() => setEditing(undefined), []);

  function remove(ticket: StoredTicket) {
    if (!window.confirm(`Remove the "${ticket.name}" ticket type?`)) return;
    startTransition(async () => setState(await deleteTicket(ticket.id)));
  }

  return (
    <>
      <FormMessage state={state} />
      <div className="grid gap-4 lg:grid-cols-2">
        {tickets.map((t) =>
          editing === t.id ? (
            <TicketForm key={t.id} ticket={t} onDone={close} />
          ) : (
            <Card key={t.id} className="flex flex-col gap-4 p-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h3 className="text-md font-semibold text-gray-900">{t.name}</h3>
                  <p className="mt-1 text-sm text-gray-500">{t.kind === "free" ? "Free" : formatMoney(t.price, t.currency)} per ticket</p>
                </div>
                <Badge color={color[t.status]}>{label[t.status]}</Badge>
              </div>
              <ProgressBar value={percent(t.sold, t.total)} />
              <p className="text-sm text-gray-600">
                {t.sold} of {t.total} registered
              </p>
              {(canEdit || canDelete) && (
                <div className="flex gap-3">
                  {canEdit && (
                    <Button color="secondary" size="sm" onClick={() => setEditing(t.id)} aria-label={`Edit ${t.name}`}>
                      Edit
                    </Button>
                  )}
                  {canDelete && (
                    <Button color="tertiary" size="sm" disabled={pending} onClick={() => remove(t)} aria-label={`Remove ${t.name}`}>
                      Remove
                    </Button>
                  )}
                </div>
              )}
            </Card>
          ),
        )}
      </div>
    </>
  );
}
