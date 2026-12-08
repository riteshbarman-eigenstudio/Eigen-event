// Who is signed in, and what they belong to. Server only.
import { redirect } from "next/navigation";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import type { Role } from "./permissions";

export interface Organization {
  id: string;
  name: string;
  contactEmail: string;
  currency: string;
}

export interface Viewer {
  id: string;
  email: string;
  name: string;
  membership: { role: Role; organization: Organization } | null;
}

export const getViewer = cache(async (): Promise<Viewer | null> => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) return null;
  const id = data.claims.sub;

  const [profile, membership] = await Promise.all([
    supabase.from("profiles").select("full_name, email").eq("id", id).maybeSingle(),
    supabase.from("memberships").select("role, organizations(id, name, contact_email, currency)").eq("user_id", id).maybeSingle(),
  ]);
  // Failing loudly beats treating a database outage as "you have no organisation".
  if (profile.error) throw new Error(profile.error.message);
  if (membership.error) throw new Error(membership.error.message);
  // A valid token for an account that has since been deleted.
  if (!profile.data) return null;

  const org = membership.data?.organizations;
  return {
    id,
    email: profile.data.email,
    name: profile.data.full_name || profile.data.email,
    membership:
      membership.data && org
        ? { role: membership.data.role, organization: { id: org.id, name: org.name, contactEmail: org.contact_email ?? "", currency: org.currency } }
        : null,
  };
});

/** For pages inside the organiser console. */
export async function requireMembership() {
  const viewer = await getViewer();
  if (!viewer) redirect("/login");
  if (!viewer.membership) redirect("/onboarding");
  return { ...viewer, membership: viewer.membership };
}
