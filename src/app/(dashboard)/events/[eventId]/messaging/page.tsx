import { MessagingPage } from "@/components/pages/messaging-page";
import { loadGuests } from "@/lib/registrations/page-data";

export default async function Page({ params }: { params: Promise<{ eventId: string }> }) {
  const recipients = [...new Set((await loadGuests(params)).map((g) => g.email))];
  return <MessagingPage recipients={recipients} />;
}
