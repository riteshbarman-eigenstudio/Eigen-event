"use client";

import { useEvent } from "@/context/event-context";
import { formatMoney, formatNumber } from "@/lib/utils/format";
import { StatCard, StatGrid } from "../shared/stat-card";

export function AnalyticsKpis() {
  const e = useEvent();
  return (
    <StatGrid>
      <StatCard label="Registrations" value={formatNumber(e.registered)} note="Saved in this browser only" />
      <StatCard label="Revenue" value={formatMoney(e.revenue)} note="Gross, before fees" />
      <StatCard label="Conversion" value="-" note="Page visit to registration" />
      <StatCard label="NPS" value="-" note="Available after the event" />
    </StatGrid>
  );
}
