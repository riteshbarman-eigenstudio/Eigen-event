import { OrdersPage } from "@/components/pages/orders-page";
import { loadOrders } from "@/lib/registrations/page-data";

export default async function Page({ params }: { params: Promise<{ eventId: string }> }) {
  return <OrdersPage orders={await loadOrders(params)} />;
}
