import { PageHeader } from "@/components/layout/page-header";
import { AttendeeTable } from "@/components/sections/attendees/attendee-table";
import type { Guest } from "@/lib/registrations/types";

export function AttendeesPage({ guests }: { guests: Guest[] }) {
  return (
    <>
      <PageHeader title="Attendees" description="Everyone with a ticket for this event." />
      <AttendeeTable guests={guests} />
    </>
  );
}
