import { EventOverviewPage } from "@/components/pages/event-overview-page";
import { loadWeekly } from "@/lib/registrations/page-data";

export default async function Page({ params }: { params: Promise<{ eventId: string }> }) {
  const { eventId } = await params;
  return <EventOverviewPage eventId={eventId} weekly={await loadWeekly(params)} />;
}
