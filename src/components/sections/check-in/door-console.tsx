"use client";

import { SearchLg } from "@untitledui/icons";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { useAuth } from "@/context/auth-context";
import { useEvent } from "@/context/event-context";
import { can } from "@/lib/auth/permissions";
import { utcToZoned } from "@/lib/events/time";
import { checkIn, setPaid } from "@/lib/registrations/actions";
import { describeScan } from "@/lib/registrations/door";
import type { CheckInResult, Guest } from "@/lib/registrations/types";
import { formatMoney, formatNumber, percent } from "@/lib/utils/format";
import { Card, CardBody, CardHeader } from "@/vendor/untitledui/application/card";
import { Avatar } from "@/vendor/untitledui/base/avatar";
import { Badge } from "@/vendor/untitledui/base/badge";
import { Button } from "@/vendor/untitledui/base/button";
import { Input } from "@/vendor/untitledui/base/input";
import { ProgressBar } from "@/vendor/untitledui/base/progress-bar";
import { CameraScanner } from "./camera-scanner";

const tones = {
  success: "bg-success-50 text-success-700",
  warning: "bg-warning-50 text-warning-700",
  error: "bg-error-50 text-error-700",
};
const shown = 50;

/** Arrivals counter, camera and typed codes, and the guest list for people without their ticket. */
export function DoorConsole({ guests }: { guests: Guest[] }) {
  const event = useEvent();
  const { role } = useAuth();
  const router = useRouter();
  const canScan = can(role, "attendees:check-in");
  const [q, setQ] = useState("");
  const [code, setCode] = useState("");
  const [scan, setScan] = useState<CheckInResult | null>(null);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const arrived = guests.filter((g) => g.checkedInAt).length;

  // Other doors are checking people in too.
  useEffect(() => {
    const timer = setInterval(() => router.refresh(), 15_000);
    return () => clearInterval(timer);
  }, [router]);

  function admit(who: { code?: string; guest?: string; allowUnpaid?: boolean }, payFirst?: string) {
    startTransition(async () => {
      setError("");
      if (payFirst) {
        const paid = await setPaid(payFirst, true);
        if (paid.error) return setError(paid.error);
      }
      const answer = await checkIn(event.id, who);
      setScan(answer.data ?? null);
      setError(answer.error ?? "");
    });
  }

  const view = scan && describeScan(scan, event.timezone);
  const matches = guests.filter((g) => `${g.name} ${g.email}`.toLowerCase().includes(q.trim().toLowerCase()));

  return (
    <div className="grid items-start gap-6 lg:grid-cols-3">
      <div className="flex flex-col gap-6">
        <Card>
          <CardHeader title="Arrivals" />
          <CardBody className="flex flex-col gap-3">
            <p className="text-display font-semibold text-gray-900">{formatNumber(arrived)}</p>
            <ProgressBar value={percent(arrived, guests.length)} />
            <p className="text-sm text-gray-500">
              of {formatNumber(guests.length)} {guests.length === 1 ? "guest" : "guests"}
            </p>
          </CardBody>
        </Card>
        {canScan && (
          <Card>
            <CardHeader title="Scan a ticket" />
            <CardBody className="flex flex-col gap-4">
              <div aria-live="assertive">
                {view && (
                  <div className={`flex flex-col gap-1 rounded-md px-4 py-3 ${tones[view.tone]}`}>
                    <p className="text-lg font-semibold break-words">{view.title}</p>
                    <p className="text-sm break-words">{view.detail}</p>
                  </div>
                )}
              </div>
              {scan?.result === "payment_due" && (
                <div className="flex flex-col gap-2">
                  {can(role, "orders:mark-paid") && (
                    <Button disabled={pending} onClick={() => admit({ guest: scan.guest }, scan.orderId)}>
                      Mark paid and check in
                    </Button>
                  )}
                  <Button color="secondary" disabled={pending} onClick={() => admit({ guest: scan.guest, allowUnpaid: true })}>
                    Check in anyway
                  </Button>
                </div>
              )}
              {error && (
                <p role="alert" className="text-sm font-medium text-error-600">
                  {error}
                </p>
              )}
              {/* Hold still while someone decides about payment. */}
              <CameraScanner paused={pending || scan?.result === "payment_due"} onCode={(found) => admit({ code: found })} />
              <form
                className="flex items-end gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!code.trim()) return;
                  admit({ code });
                  setCode("");
                }}
              >
                <Input name="code" label="Or type the code" autoComplete="off" value={code} onChange={(e) => setCode(e.target.value)} className="flex-1" />
                <Button type="submit" size="lg" color="secondary" disabled={pending}>
                  Check
                </Button>
              </form>
            </CardBody>
          </Card>
        )}
      </div>
      <Card className="lg:col-span-2">
        <CardHeader title="Guest list" description={canScan ? "Find someone by name or email to check them in." : "Your role can see arrivals but not check people in."} />
        <CardBody className="flex flex-col gap-4">
          <Input name="guest" placeholder="Search guests" icon={SearchLg} value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search guests" />
          {guests.length === 0 && <p className="text-sm text-gray-600">Nobody has booked yet.</p>}
          <ul className="flex flex-col divide-y divide-gray-200">
            {matches.slice(0, shown).map((g) => (
              <li key={g.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div className="flex min-w-0 items-center gap-3">
                  <Avatar name={g.name} size="sm" />
                  <div className="min-w-0">
                    <p className="text-sm font-medium break-words text-gray-900">{g.name}</p>
                    <p className="text-sm break-all text-gray-500">
                      {g.ticket} · {g.email}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {g.payment === "due" && <Badge color="warning">{formatMoney(g.due, g.currency)} due</Badge>}
                  {g.checkedInAt ? (
                    <Badge color="success">In at {utcToZoned(g.checkedInAt, event.timezone).time}</Badge>
                  ) : (
                    canScan && (
                      <Button size="sm" color="secondary" disabled={pending} onClick={() => admit({ guest: g.id })} aria-label={`Check in ${g.name}`}>
                        Check in
                      </Button>
                    )
                  )}
                </div>
              </li>
            ))}
          </ul>
          {matches.length > shown && <p className="text-sm text-gray-500">Showing the first {shown}. Search to narrow the list.</p>}
        </CardBody>
      </Card>
    </div>
  );
}
