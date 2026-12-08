import { languages } from "@/lib/events/options";
import type { StoredEvent } from "@/lib/events/types";
import { Badge } from "@/vendor/untitledui/base/badge";

export function EventAbout({ event }: { event: StoredEvent }) {
  const language = languages[event.language as keyof typeof languages];
  if (!event.description && !event.tags.length && !language) return null;
  return (
    <section className="mx-auto w-full max-w-6xl px-4 pt-16 md:px-8">
      <h2 className="text-h2 font-semibold text-gray-900">About this event</h2>
      {event.description && <p className="mt-4 max-w-3xl text-md break-words whitespace-pre-line text-gray-600">{event.description}</p>}
      {language && <p className="mt-4 text-sm text-gray-500">Language: {language}</p>}
      {event.tags.length > 0 && (
        <ul className="mt-4 flex flex-wrap gap-2" aria-label="Tags">
          {event.tags.map((tag) => (
            <li key={tag}>
              <Badge>{tag}</Badge>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
