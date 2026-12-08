import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ResetPasswordPage } from "@/components/pages/reset-password-page";
import { getViewer } from "@/lib/auth/session";

export const metadata: Metadata = { title: "New password", robots: { index: false } };

export default async function Page() {
  if (!(await getViewer())) redirect("/forgot-password");
  return <ResetPasswordPage />;
}
