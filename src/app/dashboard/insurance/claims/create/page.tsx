import InsuranceShell from "@/components/insurance/insurance-shell";
import ClaimForm from "@/components/insurance/claim-form";

export default function CreateClaimPage() {
  return (
    <InsuranceShell title="Create Insurance Claim" description="Submit a new claim against an active patient policy.">
      <div className="mx-auto max-w-4xl rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
        <ClaimForm />
      </div>
    </InsuranceShell>
  );
}
