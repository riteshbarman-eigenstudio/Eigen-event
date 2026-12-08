import type { Metadata } from "next";
import { SignupPage } from "@/components/pages/signup-page";
import { safeRedirect } from "@/lib/auth/redirect";

export const metadata: Metadata = { title: "Create account" };

export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  return <SignupPage next={safeRedirect(next, "")} />;
}
