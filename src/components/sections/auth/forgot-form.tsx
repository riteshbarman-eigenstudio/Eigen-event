"use client";

import Link from "next/link";
import { useActionState } from "react";
import { FormMessage } from "@/components/sections/shared/form-message";
import { requestPasswordReset } from "@/lib/auth/actions";
import { Button } from "@/vendor/untitledui/base/button";
import { Input } from "@/vendor/untitledui/base/input";

export function ForgotForm() {
  const [state, action, pending] = useActionState(requestPasswordReset, {});
  return (
    <form action={action} className="flex flex-col gap-5">
      <FormMessage state={state} />
      <Input name="email" type="email" label="Email" placeholder="you@company.com" autoComplete="email" error={state.fieldErrors?.email} required />
      <Button type="submit" size="lg" disabled={pending}>
        {pending ? "Sending..." : "Send reset link"}
      </Button>
      <Link href="/login" className="text-center text-sm font-semibold text-gray-700 hover:text-gray-900">
        Back to sign in
      </Link>
    </form>
  );
}
