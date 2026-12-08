import { AuthLayout } from "@/components/layout/auth-layout";
import { OnboardingForm } from "@/components/sections/auth/onboarding-form";

export function OnboardingPage() {
  return (
    <AuthLayout title="Name your organization" description="Your events and team live inside it. Expecting an invite? Open your invite link instead.">
      <OnboardingForm />
    </AuthLayout>
  );
}
