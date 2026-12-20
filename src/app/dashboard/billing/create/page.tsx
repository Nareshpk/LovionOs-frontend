import BillingShell from "@/components/billing/billing-shell";
import BillingForm from "@/components/billing/billing-form";

export default function CreateBillingPage() {
  return (
    <BillingShell title="Create invoice" description="Create a new patient invoice with itemised hospital charges.">
      <BillingForm />
    </BillingShell>
  );
}
