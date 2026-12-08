"use client";

import { Plus } from "@untitledui/icons";
import { useState } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { TicketForm } from "@/components/sections/tickets/ticket-form";
import { TicketTypeList } from "@/components/sections/tickets/ticket-type-list";
import { useAuth } from "@/context/auth-context";
import { useTickets } from "@/context/event-context";
import { can } from "@/lib/auth/permissions";
import { Button } from "@/vendor/untitledui/base/button";

export function TicketsPage() {
  const tickets = useTickets();
  const { role } = useAuth();
  const canEdit = can(role, "events:edit");
  const [adding, setAdding] = useState(false);

  return (
    <>
      <PageHeader
        title="Tickets"
        description="Ticket types and pricing."
        actions={
          canEdit ? (
            <Button iconLeading={Plus} onClick={() => setAdding((o) => !o)}>
              Add ticket type
            </Button>
          ) : undefined
        }
      />
      {adding && <TicketForm onDone={() => setAdding(false)} />}
      <TicketTypeList tickets={tickets} canEdit={canEdit} canDelete={can(role, "events:delete")} />
    </>
  );
}
