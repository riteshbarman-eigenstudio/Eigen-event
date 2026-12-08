import { Footer } from "@/components/layout/footer";
import { PublicHeader } from "@/components/layout/public-header";
import { EventAbout } from "@/components/sections/public-event/event-about";
import { EventHero } from "@/components/sections/public-event/event-hero";
import { TicketSection } from "@/components/sections/public-event/ticket-section";
import { ShareButtons } from "@/components/sections/shared/share-buttons";
import type { EventPageData } from "@/lib/events/page-data";
import { siteUrl } from "@/lib/site";

const previewNotes = {
  draft: "Preview: this event is a draft. Only your organization can see this page.",
  private: "Preview: this event is private. Only your organization can see this page.",
};

const previewBooking = {
  draft: "Booking is off while this is a draft.",
  private: "Private events do not take bookings.",
};

export function PublicEventPage({ data }: { data: EventPageData }) {
  const { event, tickets, organizer, preview, registrationOpen } = data;
  const closed = preview ? previewBooking[preview] : registrationOpen ? null : "This event has ended.";
  return (
    <>
      <PublicHeader />
      <main>
        {preview && <div className="border-b border-gray-200 bg-warning-50 px-4 py-3 text-center text-sm text-warning-700">{previewNotes[preview]}</div>}
        <EventHero event={event} organizer={organizer} />
        <EventAbout event={event} />
        <TicketSection slug={event.slug} tickets={tickets} organizer={organizer} closed={closed} />
        {!preview && (
          <section className="mx-auto flex w-full max-w-6xl flex-col gap-3 px-4 pb-16 md:px-8">
            <h2 className="text-md font-semibold text-gray-900">Share this event</h2>
            <ShareButtons url={`${siteUrl}/e/${event.slug}`} title={event.name} />
          </section>
        )}
      </main>
      <Footer />
    </>
  );
}
