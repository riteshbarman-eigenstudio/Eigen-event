import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { OnboardingPage } from "@/components/pages/onboarding-page";
import { getViewer } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Your organization", robots: { index: false } };

export default async function Page() {
  const viewer = await getViewer();
  if (!viewer) redirect("/login");
  if (viewer.membership) redirect("/dashboard");
  return <OnboardingPage />;
}
