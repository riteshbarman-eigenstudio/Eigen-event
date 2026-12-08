import { AuthLayout } from "@/components/layout/auth-layout";
import { LoginForm } from "@/components/sections/auth/login-form";

export function LoginPage({ next, notice }: { next: string; notice?: string }) {
  return (
    <AuthLayout title="Welcome back" description="Sign in to manage your events.">
      <LoginForm next={next} notice={notice} />
    </AuthLayout>
  );
}
