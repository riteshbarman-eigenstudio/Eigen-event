import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { safeRedirect } from "@/lib/auth/redirect";
import { createClient } from "@/lib/supabase/server";

/** Where the links in confirmation and password-reset emails land. */
export async function GET(request: NextRequest) {
  const tokenHash = request.nextUrl.searchParams.get("token_hash");
  const type = request.nextUrl.searchParams.get("type");
  if (!tokenHash || (type !== "email" && type !== "recovery")) redirect("/login?error=link");

  const supabase = await createClient();
  const { data, error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
  if (error || !data.user) redirect("/login?error=link");
  if (type === "recovery") redirect("/reset-password");

  const { next, organization_name: organization } = data.user.user_metadata;
  const invite = safeRedirect(next, "");
  if (invite.startsWith("/invite/")) redirect(invite);
  // If this fails, the dashboard sends them to onboarding to try again.
  if (typeof organization === "string" && organization) await supabase.rpc("create_organization", { org_name: organization });
  redirect("/dashboard");
}
