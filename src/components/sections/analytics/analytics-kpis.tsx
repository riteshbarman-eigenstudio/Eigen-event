"use client";

import { useAuth } from "@/context/auth-context";
import { useEvent } from "@/context/event-context";
import { can } from "@/lib/auth/permissions";
import { formatMoney, formatNumber } from "@/lib/utils/format";
import { StatCard, StatGrid } from "../shared/stat-card";

export function AnalyticsKpis() {
  const e = useEvent();
  const { role, organizationDetails } = useAuth();
  const money = can(role, "orders:view");
  const amount = (n: number) => formatMoney(n, organizationDetails.currency);
  return (
    <StatGrid>
      <StatCard label="Registrations" value={formatNumber(e.registered)} note={`${formatNumber(e.checkedIn)} checked in`} />
      {money && <StatCard label="Collected" value={amount(e.revenue)} note={`${amount(e.due)} still to collect`} />}
      <StatCard label="Conversion" value="-" note="Page visit to registration" />
      <StatCard label="NPS" value="-" note="Available after the event" />
    </StatGrid>
  );
}
