import type { Metadata } from "next";
import { LoginPage } from "@/components/pages/login-page";
import { safeRedirect } from "@/lib/auth/redirect";

export const metadata: Metadata = { title: "Sign in" };

export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const { next, error } = await searchParams;
  const notice = error === "link" ? "That link has expired or was already used. Sign in, or request a new one." : undefined;
  return <LoginPage next={safeRedirect(next, "")} notice={notice} />;
}
