import { Calendar, MarkerPin01 } from "@untitledui/icons";
import { categories, formats } from "@/lib/events/options";
import { formatEventRange } from "@/lib/events/time";
import type { StoredEvent } from "@/lib/events/types";
import { Badge } from "@/vendor/untitledui/base/badge";
import { Button } from "@/vendor/untitledui/base/button";

export function EventHero({ event, organizer }: { event: StoredEvent; organizer: string }) {
  const category = categories[event.category as keyof typeof categories];
  return (
    <section id="overview" className="border-b border-gray-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-col items-start gap-6 px-4 py-12 md:px-8 md:py-16">
        {event.thumbnailUrl && (
          // eslint-disable-next-line @next/next/no-img-element -- served by Supabase storage
          <img src={event.thumbnailUrl} alt="" className="max-h-96 w-full rounded-lg border border-gray-200 object-cover" />
        )}
        <div className="flex flex-wrap gap-2">
          <Badge>{formats[event.format]}</Badge>
          {category && <Badge>{category}</Badge>}
        </div>
        <h1 className="max-w-3xl text-h1 font-semibold tracking-tight break-words text-gray-900 md:text-display">{event.name}</h1>
        {event.tagline && <p className="max-w-2xl text-h3 text-gray-600">{event.tagline}</p>}
        <p className="text-sm text-gray-500">Organised by {organizer}</p>
        <div className="flex flex-col gap-2 text-md text-gray-600">
          <span className="flex items-center gap-2">
            <Calendar className="size-5 shrink-0 text-gray-400" />
            {formatEventRange(event.startsAt, event.endsAt, event.timezone)}
          </span>
          <span className="flex items-center gap-2">
            <MarkerPin01 className="size-5 shrink-0 text-gray-400" />
            {event.city || "Online"}
          </span>
        </div>
        <Button href="#tickets" size="lg">
          See tickets
        </Button>
      </div>
    </section>
  );
}
