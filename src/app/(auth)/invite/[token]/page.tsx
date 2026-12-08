import type { Metadata } from "next";
import { InvitePage } from "@/components/pages/invite-page";
import { getViewer } from "@/lib/auth/session";

// The address holds a secret: do not index it or send it on as a referrer.
export const metadata: Metadata = { title: "Invitation", robots: { index: false, follow: false }, referrer: "no-referrer" };

export default async function Page({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const viewer = await getViewer();
  return <InvitePage token={token} signedInAs={viewer?.email} />;
}
