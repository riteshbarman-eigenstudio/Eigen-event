import type { NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/proxy";

export function proxy(request: NextRequest) {
  return updateSession(request);
}

// Only pages that use the session. Marketing and public event pages work without Supabase.
export const config = {
  matcher: [
    "/dashboard/:path*",
    "/events/:path*",
    "/contacts/:path*",
    "/integrations/:path*",
    "/settings/:path*",
    "/team/:path*",
    "/tutorial/:path*",
    "/onboarding",
    "/reset-password",
    "/invite/:path*",
    "/login",
    "/signup",
  ],
};
