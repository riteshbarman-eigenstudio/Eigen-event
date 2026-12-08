import { AuthLayout } from "@/components/layout/auth-layout";
import { InvitePanel } from "@/components/sections/auth/invite-panel";

export function InvitePage({ token, signedInAs }: { token: string; signedInAs?: string }) {
  return (
    <AuthLayout title="You are invited" description="Join your team on Eigen Event.">
      <InvitePanel token={token} signedInAs={signedInAs} />
    </AuthLayout>
  );
}
