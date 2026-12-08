"use client";

import { createContext, startTransition, useContext, useMemo, type ReactNode } from "react";
import { signOut as signOutAction } from "@/lib/auth/actions";
import { roleLabels, type Role } from "@/lib/auth/permissions";
import type { Organization } from "@/lib/auth/session";
import type { TeamMember } from "@/types";

interface AuthValue {
  user: TeamMember;
  organization: string;
  organizationDetails: Organization;
  role: Role;
  signOut: () => void;
}

const AuthContext = createContext<AuthValue | null>(null);

interface ProviderProps {
  /** Loaded on the server by the dashboard layout. */
  viewer: { id: string; name: string; email: string; membership: { role: Role; organization: Organization } };
  children: ReactNode;
}

export function AuthProvider({ viewer, children }: ProviderProps) {
  const value = useMemo<AuthValue>(() => {
    const { role, organization } = viewer.membership;
    return {
      user: { id: viewer.id, name: viewer.name, email: viewer.email, role: roleLabels[role] },
      organization: organization.name,
      organizationDetails: organization,
      role,
      signOut: () => startTransition(() => signOutAction()),
    };
  }, [viewer]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
