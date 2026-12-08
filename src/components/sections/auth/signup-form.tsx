"use client";

import Link from "next/link";
import { useActionState } from "react";
import { FormMessage } from "@/components/sections/shared/form-message";
import { signUp } from "@/lib/auth/actions";
import { Button } from "@/vendor/untitledui/base/button";
import { Input } from "@/vendor/untitledui/base/input";

/** `next` is set when someone signs up from an invite; they join that organisation instead of making one. */
export function SignupForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState(signUp, {});
  const invited = next.startsWith("/invite/");
  if (state.message) return <FormMessage state={state} />;
  return (
    <form action={action} className="flex flex-col gap-5">
      <input type="hidden" name="next" value={next} />
      <FormMessage state={state} />
      <Input name="name" label="Name" placeholder="Your name" autoComplete="name" defaultValue={state.values?.name} error={state.fieldErrors?.name} required />
      {!invited && (
        <Input name="organization" label="Organization" placeholder="Company or community" autoComplete="organization" defaultValue={state.values?.organization} error={state.fieldErrors?.organization} required />
      )}
      <Input name="email" type="email" label="Email" placeholder="you@company.com" autoComplete="email" hint={invited ? "Use the address your invite was sent to." : undefined} defaultValue={state.values?.email} error={state.fieldErrors?.email} required />
      <Input name="password" type="password" label="Password" placeholder="Create a password" autoComplete="new-password" hint="Must be at least 8 characters." error={state.fieldErrors?.password} required />
      <Button type="submit" size="lg" disabled={pending}>
        {pending ? "Creating account..." : "Create account"}
      </Button>
      <p className="text-center text-sm text-gray-600">
        Already have an account?{" "}
        <Link href={next ? `/login?next=${encodeURIComponent(next)}` : "/login"} className="font-semibold text-gray-900">
          Sign in
        </Link>
      </p>
    </form>
  );
}
