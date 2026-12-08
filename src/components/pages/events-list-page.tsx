import { Plus } from "@untitledui/icons";
import { PageHeader } from "@/components/layout/page-header";
import { EventsBrowser } from "@/components/sections/events-list/events-browser";
import type { EventWithTickets } from "@/lib/events/types";
import { Button } from "@/vendor/untitledui/base/button";

export function EventsListPage({ events, canEdit }: { events: EventWithTickets[]; canEdit: boolean }) {
  return (
    <>
      <PageHeader
        title="Events"
        description="Everything you are planning, taking registrations for and running."
        actions={
          canEdit ? (
            <Button href="/events/new" iconLeading={Plus}>
              Create event
            </Button>
          ) : undefined
        }
      />
      <EventsBrowser events={events.map((e) => e.event)} canEdit={canEdit} />
    </>
  );
}
