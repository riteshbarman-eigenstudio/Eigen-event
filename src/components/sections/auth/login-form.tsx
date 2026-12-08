"use client";

import Link from "next/link";
import { useActionState } from "react";
import { FormMessage } from "@/components/sections/shared/form-message";
import { signIn } from "@/lib/auth/actions";
import { Button } from "@/vendor/untitledui/base/button";
import { Input } from "@/vendor/untitledui/base/input";

export function LoginForm({ next, notice }: { next: string; notice?: string }) {
  const [state, action, pending] = useActionState(signIn, { error: notice });
  return (
    <form action={action} className="flex flex-col gap-5">
      <input type="hidden" name="next" value={next} />
      <FormMessage state={state} />
      <Input name="email" type="email" label="Email" placeholder="you@company.com" autoComplete="email" defaultValue={state.values?.email} error={state.fieldErrors?.email} required />
      <Input name="password" type="password" label="Password" placeholder="Enter your password" autoComplete="current-password" error={state.fieldErrors?.password} required />
      <Link href="/forgot-password" className="self-end text-sm font-semibold text-gray-700 hover:text-gray-900">
        Forgot password
      </Link>
      <Button type="submit" size="lg" disabled={pending}>
        {pending ? "Signing in..." : "Sign in"}
      </Button>
      <p className="text-center text-sm text-gray-600">
        New to Eigen Event?{" "}
        <Link href={next ? `/signup?next=${encodeURIComponent(next)}` : "/signup"} className="font-semibold text-gray-900">
          Create an account
        </Link>
      </p>
    </form>
  );
}
