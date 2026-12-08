"use client";

import { useActionState, useState, useTransition } from "react";
import { FormMessage } from "@/components/sections/shared/form-message";
import { useAuth } from "@/context/auth-context";
import { useEvent } from "@/context/event-context";
import type { FormState } from "@/lib/auth/form-state";
import { can } from "@/lib/auth/permissions";
import { removeThumbnail, uploadThumbnail } from "@/lib/events/actions";
import { maxImageBytes } from "@/lib/events/image";
import { Card, CardBody, CardHeader } from "@/vendor/untitledui/application/card";
import { Button } from "@/vendor/untitledui/base/button";

export function ThumbnailCard() {
  const event = useEvent();
  const canEdit = can(useAuth().role, "events:edit");
  const [uploaded, upload, uploading] = useActionState(uploadThumbnail.bind(null, event.id), {});
  const [other, setOther] = useState<FormState>();
  const [removing, startTransition] = useTransition();

  return (
    <Card className="max-w-3xl">
      <CardHeader title="Event image" description="Shown on the event page and in link previews. PNG or JPEG, up to 2 MB." />
      <CardBody className="flex flex-col gap-4">
        {event.thumbnailUrl ? (
          // A plain img: the file comes from storage, whose address differs per deployment.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={event.thumbnailUrl} alt={`Image for ${event.name}`} className="aspect-video w-full max-w-md rounded-md border border-gray-200 object-cover" />
        ) : (
          <p className="text-sm text-gray-600">No image yet.</p>
        )}
        {canEdit && (
          <form action={upload} onSubmit={() => setOther(undefined)} className="flex flex-wrap items-center gap-3">
            <input
              type="file"
              name="image"
              accept="image/png,image/jpeg"
              aria-label="Choose an image"
              className="max-w-full text-sm text-gray-600 file:mr-3 file:cursor-pointer file:rounded-md file:border file:border-gray-300 file:bg-white file:px-3 file:py-1.5 file:text-sm file:font-semibold file:text-gray-700"
              onChange={(e) => {
                // Stop a large file here; the server would reject the whole request.
                const tooBig = (e.target.files?.[0]?.size ?? 0) > maxImageBytes;
                if (tooBig) e.target.value = "";
                setOther(tooBig ? { error: "Use an image of 2 MB or less." } : undefined);
              }}
            />
            <Button type="submit" size="sm" disabled={uploading || removing}>
              {uploading ? "Uploading..." : "Upload"}
            </Button>
            {event.thumbnailUrl && (
              <Button color="tertiary" size="sm" disabled={uploading || removing} onClick={() => startTransition(async () => setOther(await removeThumbnail(event.id)))}>
                Remove image
              </Button>
            )}
          </form>
        )}
        <FormMessage state={other ?? uploaded} />
      </CardBody>
    </Card>
  );
}
