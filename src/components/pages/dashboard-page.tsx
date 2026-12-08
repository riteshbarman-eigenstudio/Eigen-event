import { Plus } from "@untitledui/icons";
import { PageHeader } from "@/components/layout/page-header";
import { EventJourney } from "@/components/sections/dashboard/event-journey";
import { Button } from "@/vendor/untitledui/base/button";

export function DashboardPage() {
  return (
    <>
      <PageHeader
        title="Dashboard"
        description="Follow each event from first draft to wrap-up. Finished steps light up in colour."
        actions={
          <Button href="/events/new" iconLeading={Plus}>
            Create event
          </Button>
        }
      />
      <EventJourney />
    </>
  );
}
