import { PublicHeader } from "@/components/layout/public-header";
import { Button } from "@/vendor/untitledui/base/button";

export function EventNotFoundPage() {
  return (
    <>
      <PublicHeader cta={false} />
      <main className="mx-auto flex max-w-xl flex-col items-start gap-4 px-4 py-24">
        <h1 className="text-h1 font-semibold text-gray-900">Event not found</h1>
        <p className="text-md text-gray-600">The address may be wrong, or the organiser has not published this event.</p>
        <Button href="/">Go home</Button>
      </main>
    </>
  );
}
