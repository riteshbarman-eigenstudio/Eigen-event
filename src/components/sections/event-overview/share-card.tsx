"use client";

import { useState, useTransition } from "react";
import { FormMessage } from "@/components/sections/shared/form-message";
import { ShareButtons } from "@/components/sections/shared/share-buttons";
import { useAuth } from "@/context/auth-context";
import { useEvent } from "@/context/event-context";
import type { FormState } from "@/lib/auth/form-state";
import { can } from "@/lib/auth/permissions";
import { setPublished } from "@/lib/events/actions";
import { siteUrl } from "@/lib/site";
import { Card, CardBody, CardHeader } from "@/vendor/untitledui/application/card";
import { Button } from "@/vendor/untitledui/base/button";

/** Public link, publish control and share buttons. */
export function ShareCard() {
  const event = useEvent();
  const canEdit = can(useAuth().role, "events:edit");
  const [state, setState] = useState<FormState>({});
  const [pending, startTransition] = useTransition();
  const path = `/e/${event.slug}`;
  const url = `${siteUrl}${path}`;
  const draft = event.status === "draft";
  const isPrivate = event.visibility === "private";

  const publish = (published: boolean) => startTransition(async () => setState(await setPublished(event.id, published)));

  const description = draft
    ? "Only your organization can see it. Publish it to share the page."
    : isPrivate
      ? "Private: only signed-in members of your organization can open the page."
      : event.visibility === "unlisted"
        ? "Unlisted: anyone with the link can open it. Search engines are asked not to list it."
        : "Anyone can open the page. Share the link.";

  return (
    <Card>
      <CardHeader title={draft ? "Your event is a draft" : "Your event is published"} description={description} />
      <CardBody className="flex flex-col gap-4">
        <p className="rounded-md bg-gray-50 px-3 py-2 text-sm break-all text-gray-700">{url}</p>
        {!draft && !isPrivate && <ShareButtons url={url} title={event.name} />}
        <div className="flex flex-wrap gap-3">
          {draft && canEdit && (
            <Button onClick={() => publish(true)} disabled={pending}>
              Publish event
            </Button>
          )}
          <Button href={path} color={draft ? "secondary" : "primary"}>
            {draft ? "Preview page" : "Open public page"}
          </Button>
          {!draft && canEdit && (
            <Button color="secondary" onClick={() => publish(false)} disabled={pending}>
              Unpublish
            </Button>
          )}
        </div>
        <FormMessage state={state} />
      </CardBody>
    </Card>
  );
}
