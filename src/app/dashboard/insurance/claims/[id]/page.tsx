import ClaimView from "@/components/insurance/claim-view";

export default async function InsuranceClaimDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <ClaimView claimId={id} />;
}
