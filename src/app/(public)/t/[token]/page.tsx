import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { TicketPage } from "@/components/pages/ticket-page";
import { qrDataUrl } from "@/lib/registrations/qr";
import { getTicket } from "@/lib/registrations/service";
import { createPublicClient } from "@/lib/supabase/public";

// The address is a secret: keep it out of search engines and out of other sites' logs.
export const metadata: Metadata = { title: "Your ticket", robots: { index: false, follow: false }, referrer: "no-referrer" };

interface Props {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ new?: string }>;
}

export default async function Page({ params, searchParams }: Props) {
  const { token } = await params;
  const ticket = await getTicket(createPublicClient(), token);
  if (!ticket) notFound();
  const guests = await Promise.all(ticket.guests.map(async (g) => ({ ...g, qr: await qrDataUrl(g.code) })));
  return <TicketPage ticket={{ ...ticket, guests }} fresh={(await searchParams).new} />;
}
