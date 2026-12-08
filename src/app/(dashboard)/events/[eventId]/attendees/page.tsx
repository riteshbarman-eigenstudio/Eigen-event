import { AttendeesPage } from "@/components/pages/attendees-page";
import { loadGuests } from "@/lib/registrations/page-data";

export default async function Page({ params }: { params: Promise<{ eventId: string }> }) {
  return <AttendeesPage guests={await loadGuests(params)} />;
}
