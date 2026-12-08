"use client";

import { useAuth } from "@/context/auth-context";
import { useEvent } from "@/context/event-context";
import { can } from "@/lib/auth/permissions";
import { formatMoney, formatNumber, percent } from "@/lib/utils/format";
import { StatCard, StatGrid } from "../shared/stat-card";

export function KpiCards() {
  const e = useEvent();
  const { role, organizationDetails } = useAuth();
  const money = can(role, "orders:view");
  const amount = (n: number) => formatMoney(n, organizationDetails.currency);
  return (
    <StatGrid>
      <StatCard label="Registered" value={formatNumber(e.registered)} note={`${percent(e.registered, e.capacity)}% of ${formatNumber(e.capacity)} capacity`} />
      {money && <StatCard label="Collected" value={amount(e.revenue)} note={`${amount(e.due)} still to collect`} />}
      <StatCard label="Checked in" value={formatNumber(e.checkedIn)} note={`${percent(e.checkedIn, e.registered)}% of those registered`} />
      <StatCard label="Spots left" value={formatNumber(Math.max(0, e.capacity - e.registered))} note="Across all ticket types" />
    </StatGrid>
  );
}
