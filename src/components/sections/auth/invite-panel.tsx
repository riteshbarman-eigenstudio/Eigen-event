"use client";

import { useActionState } from "react";
import { FormMessage } from "@/components/sections/shared/form-message";
import { acceptInvitation, signOut } from "@/lib/auth/actions";
import { Button } from "@/vendor/untitledui/base/button";

/** Accepting is a button press, never a page load, so link previews cannot use up the invite. */
export function InvitePanel({ token, signedInAs }: { token: string; signedInAs?: string }) {
  const [state, action, pending] = useActionState(acceptInvitation, {});
  const next = encodeURIComponent(`/invite/${token}`);

  if (!signedInAs) {
    return (
      <div className="flex flex-col gap-3">
        <Button href={`/signup?next=${next}`} size="lg">
          Create an account
        </Button>
        <Button href={`/login?next=${next}`} size="lg" color="secondary">
          I already have an account
        </Button>
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-4">
      <p className="text-center text-sm text-gray-600">Signed in as {signedInAs}</p>
      <form action={action} className="flex flex-col gap-4">
        <input type="hidden" name="token" value={token} />
        <FormMessage state={state} />
        <Button type="submit" size="lg" disabled={pending}>
          {pending ? "Joining..." : "Accept invitation"}
        </Button>
      </form>
      <div className="flex justify-center gap-2">
        <Button href="/dashboard" color="tertiary" size="sm">
          Go to dashboard
        </Button>
        <form action={signOut}>
          <Button type="submit" color="tertiary" size="sm">
            Sign out
          </Button>
        </form>
      </div>
    </div>
  );
}
