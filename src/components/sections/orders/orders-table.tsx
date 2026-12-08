"use client";

import { Receipt } from "@untitledui/icons";
import { useState, useTransition } from "react";
import { FormMessage } from "@/components/sections/shared/form-message";
import { useAuth } from "@/context/auth-context";
import { useEvent } from "@/context/event-context";
import { downloadCsv, toCsv } from "@/lib/csv";
import type { FormState } from "@/lib/auth/form-state";
import { can } from "@/lib/auth/permissions";
import { formatEventDate } from "@/lib/events/time";
import { cancelOrder, setPaid } from "@/lib/registrations/actions";
import type { OrderSummary } from "@/lib/registrations/types";
import { formatMoney } from "@/lib/utils/format";
import { Card, CardHeader } from "@/vendor/untitledui/application/card";
import { EmptyState } from "@/vendor/untitledui/application/empty-state";
import { Table, TableCell, TableHead, TableRow } from "@/vendor/untitledui/application/table";
import { Badge, type BadgeColor } from "@/vendor/untitledui/base/badge";
import { Button } from "@/vendor/untitledui/base/button";

const payments: Record<OrderSummary["payment"], { label: string; color: BadgeColor }> = {
  free: { label: "Free", color: "gray" },
  due: { label: "To pay", color: "warning" },
  paid: { label: "Paid", color: "success" },
};

export function OrdersTable({ orders }: { orders: OrderSummary[] }) {
  const event = useEvent();
  const { role } = useAuth();
  const [state, setState] = useState<FormState>({});
  const [pending, startTransition] = useTransition();
  const run = (action: () => Promise<FormState>) => startTransition(async () => setState(await action()));

  if (!can(role, "orders:view")) {
    return (
      <Card>
        <EmptyState icon={Receipt} title="Registrations are hidden" description="Your role can see the guest list under Attendees, but not bookings or money." />
      </Card>
    );
  }

  const exportCsv = () =>
    downloadCsv(
      `${event.slug}-registrations.csv`,
      toCsv(
        ["reference", "name", "email", "tickets", "total", "currency", "payment", "status", "date"],
        orders.map((o) => [o.reference, o.buyer, o.email, o.items, o.total, o.currency, o.payment, o.status, formatEventDate(o.createdAt, event.timezone)]),
      ),
    );

  return (
    <Card>
      <CardHeader
        title="All registrations"
        actions={
          <Button color="secondary" size="sm" onClick={exportCsv} disabled={orders.length === 0}>
            Export CSV
          </Button>
        }
      />
      {(state.error || state.message) && (
        <div className="border-b border-gray-200 px-6 py-3">
          <FormMessage state={state} />
        </div>
      )}
      {orders.length === 0 ? (
        <EmptyState icon={Receipt} title="No registrations yet" description="They appear here when guests book on the event page." />
      ) : (
        <Table>
          <TableHead columns={["Reference", "Registrant", "Tickets", "Total", "Payment", "Date", ""]} />
          <tbody>
            {orders.map((o) => {
              const cancelled = o.status === "cancelled";
              return (
                <TableRow key={o.id}>
                  <TableCell className="font-semibold text-gray-900">{o.reference}</TableCell>
                  <TableCell>
                    <p className="font-medium text-gray-900">{o.buyer}</p>
                    <p>{o.email}</p>
                    {o.source === "import" && <p className="text-xs text-gray-500">CSV import</p>}
                  </TableCell>
                  <TableCell>{o.items}</TableCell>
                  <TableCell>{formatMoney(o.total, o.currency)}</TableCell>
                  <TableCell>{cancelled ? <Badge color="error">Cancelled</Badge> : <Badge color={payments[o.payment].color}>{payments[o.payment].label}</Badge>}</TableCell>
                  <TableCell>{formatEventDate(o.createdAt, event.timezone)}</TableCell>
                  <TableCell>
                    {!cancelled && (
                      <div className="flex justify-end gap-2">
                        {o.payment === "due" && can(role, "orders:mark-paid") && (
                          <Button color="secondary" size="sm" disabled={pending} aria-label={`Mark ${o.reference} paid`} onClick={() => run(() => setPaid(o.id, true))}>
                            Mark paid
                          </Button>
                        )}
                        {o.payment === "paid" && can(role, "orders:undo-paid") && (
                          <Button color="tertiary" size="sm" disabled={pending} aria-label={`Undo payment for ${o.reference}`} onClick={() => run(() => setPaid(o.id, false))}>
                            Undo paid
                          </Button>
                        )}
                        {can(role, "orders:cancel") && (
                          <Button
                            color="tertiary"
                            size="sm"
                            disabled={pending}
                            aria-label={`Cancel ${o.reference}`}
                            onClick={() => {
                              if (window.confirm(`Cancel ${o.buyer}'s booking? Their tickets stop working. This cannot be undone.`)) run(() => cancelOrder(o.id));
                            }}
                          >
                            Cancel
                          </Button>
                        )}
                      </div>
                    )}
                  </TableCell>
                </TableRow>
              );
            })}
          </tbody>
        </Table>
      )}
    </Card>
  );
}
