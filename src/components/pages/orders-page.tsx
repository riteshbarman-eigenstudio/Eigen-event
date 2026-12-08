import { PageHeader } from "@/components/layout/page-header";
import { OrdersTable } from "@/components/sections/orders/orders-table";
import type { OrderSummary } from "@/lib/registrations/types";

export function OrdersPage({ orders }: { orders: OrderSummary[] }) {
  return (
    <>
      <PageHeader title="Registrations" description="Who booked, what they owe and cancellations." />
      <OrdersTable orders={orders} />
    </>
  );
}
