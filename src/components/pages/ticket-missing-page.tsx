import { Footer } from "@/components/layout/footer";
import { PublicHeader } from "@/components/layout/public-header";

export function TicketMissingPage() {
  return (
    <>
      <PublicHeader cta={false} />
      <main className="mx-auto flex w-full max-w-3xl flex-col gap-3 px-4 py-16">
        <h1 className="text-h2 font-semibold text-gray-900">Ticket not found</h1>
        <p className="text-md text-gray-600">Check that you opened the whole link from your email.</p>
      </main>
      <Footer />
    </>
  );
}
