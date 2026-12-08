import { imageDataUrl } from "@/lib/events/image";
import { loadPublicEvent } from "@/lib/events/page-data";
import { formatEventDate } from "@/lib/events/time";
import { ogSize, renderOg } from "@/lib/og";

export const alt = "Event on Eigen Event";
export const size = ogSize;
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const found = await loadPublicEvent(slug);
  if (!found) return renderOg({ title: "Eigen Event", subtitle: "Plan, register, run and measure every event.", eyebrow: "Event" });
  const { event, organizer } = found;
  return renderOg({
    title: event.name,
    subtitle: `${formatEventDate(event.startsAt, event.timezone)} · ${event.city || "Online"}`,
    eyebrow: organizer,
    image: event.thumbnailUrl ? await imageDataUrl(event.thumbnailUrl) : undefined,
  });
}
