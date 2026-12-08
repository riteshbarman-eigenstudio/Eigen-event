"use client";

import { useActionState, useState } from "react";
import { FormMessage } from "@/components/sections/shared/form-message";
import { roleLabels, roles } from "@/lib/auth/permissions";
import { inviteMember } from "@/lib/team/actions";
import { Button } from "@/vendor/untitledui/base/button";
import { Input } from "@/vendor/untitledui/base/input";
import { Select } from "@/vendor/untitledui/base/select";
import { Card, CardBody, CardHeader } from "@/vendor/untitledui/application/card";

export function InviteForm() {
  const [state, action, pending] = useActionState(inviteMember, {});
  const [copied, setCopied] = useState("");

  async function copy(path: string) {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}${path}`);
      setCopied(path);
    } catch {
      // clipboard may be blocked; the link is still shown
    }
  }

  return (
    <Card>
      <CardHeader title="Invite a member" description="Creates a link you send yourself. No email is sent." />
      <CardBody className="flex flex-col gap-4">
        <form action={action} className="grid items-start gap-4 sm:grid-cols-[minmax(0,1fr)_12rem_auto]">
          <Input name="email" type="email" label="Email" placeholder="teammate@company.com" defaultValue={state.values?.email} error={state.fieldErrors?.email} required />
          <Select name="role" label="Role" defaultValue={state.values?.role ?? "volunteer"} options={roles.map((r) => ({ value: r, label: roleLabels[r] }))} />
          <Button type="submit" className="sm:mt-6.5" disabled={pending}>
            {pending ? "Creating..." : "Create invite link"}
          </Button>
        </form>
        <FormMessage state={state} />
        {state.link && (
          <div className="flex flex-wrap items-center gap-3">
            <code data-testid="invite-link" className="min-w-0 flex-1 rounded-md bg-gray-50 px-3 py-2 text-sm break-all text-gray-700">
              {state.link}
            </code>
            <Button color="secondary" size="sm" onClick={() => copy(state.link!)}>
              {copied === state.link ? "Copied" : "Copy full link"}
            </Button>
          </div>
        )}
      </CardBody>
    </Card>
  );
}
