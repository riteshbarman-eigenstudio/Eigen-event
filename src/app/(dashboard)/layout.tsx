import type { Metadata } from "next";
import type { ReactNode } from "react";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { requireMembership } from "@/lib/auth/session";

// The organizer console is private: keep it out of search results and link previews.
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function DashboardLayout({ children }: { children: ReactNode }) {
  const viewer = await requireMembership();
  return <DashboardShell viewer={viewer}>{children}</DashboardShell>;
}
