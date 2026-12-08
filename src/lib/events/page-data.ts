// What /e/[slug] shows. Server only.
import { cache } from "react";
import { getViewer } from "@/lib/auth/session";
import { createPublicClient } from "@/lib/supabase/public";
import { createClient } from "@/lib/supabase/server";
import { getEventBySlug, getPublicEvent } from "./service";

/** Use this for anything crawlers see. It never returns drafts or private events. */
export const loadPublicEvent = cache((slug: string) => getPublicEvent(createPublicClient(), slug));

/** The public event, or a members-only preview of a draft or private one. */
export const loadEventPage = cache(async (slug: string) => {
  const published = await loadPublicEvent(slug);
  if (published) return { ...published, preview: null };

  const viewer = await getViewer();
  if (!viewer?.membership) return null;
  // Row-level security limits this to the viewer's own organisation.
  const own = await getEventBySlug(await createClient(), slug);
  if (!own) return null;
  const preview = own.event.status === "draft" ? ("draft" as const) : ("private" as const);
  return { ...own, organizer: viewer.membership.organization.name, registrationOpen: false, preview };
});

export type EventPageData = NonNullable<Awaited<ReturnType<typeof loadEventPage>>>;
