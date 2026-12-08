import type { ReactNode } from "react";
import { AuthProvider } from "@/context/auth-context";
import type { Role } from "@/lib/auth/permissions";
import type { Organization } from "@/lib/auth/session";
import { AppHeader } from "./app-header";
import { Sidebar } from "./sidebar";

/** Organizer console frame: sidebar + header + scrolling content. */
export function DashboardShell({
  viewer,
  children,
}: {
  viewer: { id: string; name: string; email: string; membership: { role: Role; organization: Organization } };
  children: ReactNode;
}) {
  return (
    <AuthProvider viewer={viewer}>
      <div className="flex min-h-screen">
        <Sidebar />
        <div className="flex min-w-0 flex-1 flex-col">
          <AppHeader />
          <main className="flex flex-1 flex-col gap-8 p-4 md:p-8">{children}</main>
        </div>
      </div>
    </AuthProvider>
  );
}
