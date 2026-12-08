import { PageHeader } from "@/components/layout/page-header";
import { DoorConsole } from "@/components/sections/check-in/door-console";
import type { Guest } from "@/lib/registrations/types";

export function CheckInPage({ guests }: { guests: Guest[] }) {
  return (
    <>
      <PageHeader title="Check-in" description="Scan tickets and welcome guests at the door." />
      <DoorConsole guests={guests} />
    </>
  );
}
