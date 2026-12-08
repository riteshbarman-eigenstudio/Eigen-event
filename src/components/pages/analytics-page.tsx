import { PageHeader } from "@/components/layout/page-header";
import { AnalyticsKpis } from "@/components/sections/analytics/analytics-kpis";
import { RevenueChart } from "@/components/sections/analytics/revenue-chart";
import { SourceBreakdown } from "@/components/sections/analytics/source-breakdown";
import { trafficSources } from "@/lib/mock-data";

export function AnalyticsPage({ weekly }: { weekly: number[] }) {
  return (
    <>
      <PageHeader title="Analytics" description="Registrations, traffic and attendance. Traffic sources are sample data." />
      <AnalyticsKpis />
      <div className="grid gap-6 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <RevenueChart weekly={weekly} />
        </div>
        <SourceBreakdown sources={trafficSources} />
      </div>
    </>
  );
}