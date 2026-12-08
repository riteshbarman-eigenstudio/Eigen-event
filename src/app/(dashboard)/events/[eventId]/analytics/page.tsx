import { AnalyticsPage } from "@/components/pages/analytics-page";
import { loadWeekly } from "@/lib/registrations/page-data";

export default async function Page({ params }: { params: Promise<{ eventId: string }> }) {
  return <AnalyticsPage weekly={await loadWeekly(params)} />;
}
