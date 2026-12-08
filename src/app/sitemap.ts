import type { MetadataRoute } from "next";
import { listPublicEvents } from "@/lib/events/service";
import { siteUrl } from "@/lib/site";
import { createPublicClient } from "@/lib/supabase/public";

// Built on request, so it follows publishing and does not need the database at build time.
export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const home: MetadataRoute.Sitemap = [{ url: siteUrl, changeFrequency: "weekly", priority: 1 }];
  try {
    const events = await listPublicEvents(createPublicClient());
    return [...home, ...events.map((e) => ({ url: `${siteUrl}/e/${e.slug}`, lastModified: e.updated_at }))];
  } catch {
    return home;
  }
}
