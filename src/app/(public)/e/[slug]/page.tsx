import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PublicEventPage } from "@/components/pages/public-event-page";
import { loadEventPage, loadPublicEvent } from "@/lib/events/page-data";
import { formatEventDate } from "@/lib/events/time";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const found = await loadPublicEvent(slug);
  // Drafts and private events give nothing away.
  if (!found) return { title: "Event", robots: { index: false, follow: false } };

  const { event } = found;
  const title = event.name;
  const description = event.tagline || `${formatEventDate(event.startsAt, event.timezone)}, ${event.city || "Online"}`;
  return {
    title,
    description,
    alternates: { canonical: `/e/${slug}` },
    openGraph: { title, description, type: "website", url: `/e/${slug}` },
    twitter: { card: "summary_large_image", title, description },
    robots: event.visibility === "unlisted" ? { index: false, follow: false } : undefined,
  };
}

export default async function Page({ params }: Props) {
  const { slug } = await params;
  const data = await loadEventPage(slug);
  if (!data) notFound();
  return <PublicEventPage data={data} />;
}
