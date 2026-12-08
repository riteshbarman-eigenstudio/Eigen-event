"use client";

import { useActionState } from "react";
import { FormMessage } from "@/components/sections/shared/form-message";
import { createOrganization, signOut } from "@/lib/auth/actions";
import { Button } from "@/vendor/untitledui/base/button";
import { Input } from "@/vendor/untitledui/base/input";

export function OnboardingForm() {
  const [state, action, pending] = useActionState(createOrganization, {});
  return (
    <div className="flex flex-col gap-4">
      <form action={action} className="flex flex-col gap-5">
        <FormMessage state={state} />
        <Input name="organization" label="Organization" placeholder="Company or community" defaultValue={state.values?.organization} error={state.fieldErrors?.organization} required />
        <Button type="submit" size="lg" disabled={pending}>
          {pending ? "Creating..." : "Create organization"}
        </Button>
      </form>
      <form action={signOut} className="flex justify-center">
        <Button type="submit" color="tertiary" size="sm">
          Sign out
        </Button>
      </form>
    </div>
  );
}
