"use client";

import { useActionState } from "react";
import { FormMessage } from "@/components/sections/shared/form-message";
import { useAuth } from "@/context/auth-context";
import { can } from "@/lib/auth/permissions";
import { updateOrganization } from "@/lib/team/actions";
import { Button } from "@/vendor/untitledui/base/button";
import { Input } from "@/vendor/untitledui/base/input";
import { Select } from "@/vendor/untitledui/base/select";
import { Card, CardBody, CardHeader } from "@/vendor/untitledui/application/card";

export function OrgSettingsForm() {
  const { organizationDetails: org, role } = useAuth();
  const [state, action, pending] = useActionState(updateOrganization, {});
  const editable = can(role, "organization:edit");
  return (
    <form action={action} className="flex max-w-3xl flex-col gap-6">
      <Card>
        <CardHeader title="Organization" description={editable ? undefined : "Only an owner can change these."} />
        <CardBody>
          {/* Remounts after a save, so the fields show what was stored. */}
          <fieldset key={`${org.name}|${org.contactEmail}|${org.currency}`} disabled={!editable} className="flex flex-col gap-5">
            <Input name="name" label="Organization name" defaultValue={state.values?.name ?? org.name} error={state.fieldErrors?.name} required />
            <Input name="contactEmail" type="email" label="Contact email" defaultValue={state.values?.contactEmail ?? org.contactEmail} error={state.fieldErrors?.contactEmail} />
            <Select name="currency" label="Default currency" defaultValue={state.values?.currency ?? org.currency} options={[{ value: "INR", label: "Indian rupee (INR)" }, { value: "USD", label: "US dollar (USD)" }, { value: "EUR", label: "Euro (EUR)" }]} />
          </fieldset>
        </CardBody>
      </Card>
      <FormMessage state={state} />
      {editable && (
        <div className="flex justify-end">
          <Button type="submit" disabled={pending}>
            {pending ? "Saving..." : "Save changes"}
          </Button>
        </div>
      )}
    </form>
  );
}
