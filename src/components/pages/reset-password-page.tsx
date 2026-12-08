import { AuthLayout } from "@/components/layout/auth-layout";
import { ResetPasswordForm } from "@/components/sections/auth/reset-password-form";

export function ResetPasswordPage() {
  return (
    <AuthLayout title="Choose a new password" description="You will use it the next time you sign in.">
      <ResetPasswordForm />
    </AuthLayout>
  );
}
