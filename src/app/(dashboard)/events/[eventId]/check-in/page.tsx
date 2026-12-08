import { CheckInPage } from "@/components/pages/check-in-page";
import { loadGuests } from "@/lib/registrations/page-data";

export default async function Page({ params }: { params: Promise<{ eventId: string }> }) {
  return <CheckInPage guests={await loadGuests(params)} />;
}
