"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import InsuranceShell, { EmptyState, ErrorMessage, Panel, StatusPill } from "@/components/insurance/insurance-shell";
import PolicyForm from "@/components/insurance/policy-form";
import { formatCurrency, formatDate, InsuranceClaim, PatientPolicy, insuranceApi } from "@/lib/insurance-api";
import { Plus } from "lucide-react";

export default function PatientInsurancePage() {
  const params = useParams<{ patientId: string }>();
  const patientId = params.patientId;
  const [policies, setPolicies] = useState<PatientPolicy[]>([]);
  const [claims, setClaims] = useState<InsuranceClaim[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState("");

  async function load() {
    try {
      const [p, c] = await Promise.all([
        insuranceApi.policies({ patientId, page: 1, limit: 100 }),
        insuranceApi.claims({ patientId, page: 1, limit: 100 }),
      ]);
      setPolicies(p.data); setClaims(c.data); setError("");
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to load patient insurance"); }
  }
  useEffect(() => { void load(); }, [patientId]);

  return (
    <InsuranceShell title="Patient Insurance" description="Patient policy records and related insurance claims." action={<button onClick={() => setShowForm((v) => !v)} className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white"><Plus size={16} /> Add Policy</button>}>
      <div className="mb-5"><Link href="/dashboard/insurance/policies" className="text-sm font-semibold text-emerald-700">← Back to policies</Link></div>
      {error && <div className="mb-5"><ErrorMessage>{error}</ErrorMessage></div>}
      {showForm && <div className="mb-5"><Panel title="Add Patient Policy"><PolicyForm patientId={patientId} onSaved={() => { setShowForm(false); void load(); }} /></Panel></div>}
      <div className="mb-5"><Panel title="Patient Policies">{policies.length === 0 ? <EmptyState message="No insurance policies registered for this patient." /> : <div className="overflow-x-auto"><table className="w-full min-w-[650px] text-left text-sm"><thead><tr className="text-xs text-slate-400"><th className="pb-3">Policy number</th><th className="pb-3">Coverage</th><th className="pb-3">Valid until</th><th className="pb-3">Status</th></tr></thead><tbody className="divide-y divide-slate-100">{policies.map((p) => <tr key={p._id}><td className="py-3 font-semibold">{p.policyNumber}</td><td className="py-3">{formatCurrency(p.coverageAmount)}</td><td className="py-3">{formatDate(p.validTo)}</td><td className="py-3"><StatusPill status={p.status} /></td></tr>)}</tbody></table></div>}</Panel></div>
      <Panel title="Patient Claims">{claims.length === 0 ? <EmptyState message="No insurance claims found for this patient." /> : <div className="overflow-x-auto"><table className="w-full min-w-[650px] text-left text-sm"><thead><tr className="text-xs text-slate-400"><th className="pb-3">Claim number</th><th className="pb-3">Claimed</th><th className="pb-3">Settled</th><th className="pb-3">Status</th><th></th></tr></thead><tbody className="divide-y divide-slate-100">{claims.map((c) => <tr key={c._id}><td className="py-3 font-semibold">{c.claimNumber}</td><td className="py-3">{formatCurrency(c.claimedAmount)}</td><td className="py-3">{formatCurrency(c.settledAmount)}</td><td className="py-3"><StatusPill status={c.status} /></td><td className="py-3 text-right"><Link href={`/dashboard/insurance/claims/${c._id}`} className="font-semibold text-emerald-700">View</Link></td></tr>)}</tbody></table></div>}</Panel>
    </InsuranceShell>
  );
}
