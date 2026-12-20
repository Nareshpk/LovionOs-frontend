import BillingView from "@/components/billing/billing-view";

export default async function BillingDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <BillingView id={id} />;
}
