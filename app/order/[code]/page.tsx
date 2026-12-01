import { OrderTicket } from "@/components/order-ticket";

export default async function OrderPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  return <OrderTicket code={code.toUpperCase()} />;
}
