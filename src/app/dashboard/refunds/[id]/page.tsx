import RefundView from "@/components/refunds/refund-view";
export default async function RefundDetailsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <RefundView id={id} />;
}
