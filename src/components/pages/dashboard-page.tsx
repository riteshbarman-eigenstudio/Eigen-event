import { Plus } from "@untitledui/icons";
import { PageHeader } from "@/components/layout/page-header";
import { EventJourney } from "@/components/sections/dashboard/event-journey";
import type { EventWithTickets } from "@/lib/events/types";
import { Button } from "@/vendor/untitledui/base/button";

export function DashboardPage({ events, canEdit }: { events: EventWithTickets[]; canEdit: boolean }) {
  return (
    <>
      <PageHeader
        title="Dashboard"
        description="Follow each event from first draft to wrap-up. Finished steps light up in colour."
        actions={
          canEdit ? (
            <Button href="/events/new" iconLeading={Plus}>
              Create event
            </Button>
          ) : undefined
        }
      />
      <EventJourney events={events} canEdit={canEdit} />
    </>
  );
}
