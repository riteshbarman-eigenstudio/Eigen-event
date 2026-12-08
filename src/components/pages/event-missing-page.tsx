import { Button } from "@/vendor/untitledui/base/button";

export function EventMissingPage() {
  return (
    <div className="flex flex-col items-start gap-3">
      <h2 className="text-h2 font-semibold text-gray-900">Event not found</h2>
      <p className="text-md text-gray-600">It does not exist, or it belongs to another organization.</p>
      <Button href="/events">Back to events</Button>
    </div>
  );
}
