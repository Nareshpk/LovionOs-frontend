"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  fetchPatients, formatCurrency, getPatientName, InsuranceProvider,
  PatientOption, PatientPolicy, insuranceApi,
} from "@/lib/insurance-api";

export default function ClaimForm() {
  const router = useRouter();
  const [patients, setPatients] = useState<PatientOption[]>([]);
  const [providers, setProviders] = useState<InsuranceProvider[]>([]);
  const [policies, setPolicies] = useState<PatientPolicy[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    patientId: "", providerId: "", policyId: "", invoiceId: "", invoiceNumber: "",
    claimType: "cashless", diagnosis: "", treatmentDetails: "", claimedAmount: "", notes: "",
  });

  useEffect(() => {
    Promise.all([fetchPatients(), insuranceApi.providers({ page: 1, limit: 100, status: "active" }), insuranceApi.policies({ page: 1, limit: 100, status: "active" })])
      .then(([p, v, pol]) => { setPatients(p); setProviders(v.data); setPolicies(pol.data); })
      .catch((e) => setError(e instanceof Error ? e.message : "Unable to load claim form"))
      .finally(() => setLoading(false));
  }, []);

  const selectedPolicy = policies.find((p) => p._id === form.policyId);
  const filteredPolicies = policies.filter((p) =>
    (!form.patientId || (typeof p.patientId === "string" ? p.patientId : p.patientId._id) === form.patientId) &&
    (!form.providerId || (typeof p.providerId === "string" ? p.providerId : p.providerId._id) === form.providerId)
  );
  const input = "mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100";
  const label = "block text-sm font-medium text-slate-700";
  const set = (key: string, value: string) => setForm((old) => ({ ...old, [key]: value }));

  async function submit(e: FormEvent) {
    e.preventDefault(); setSaving(true); setError("");
    try {
      const result = await insuranceApi.createClaim({
        ...form,
        invoiceId: form.invoiceId || undefined,
        invoiceNumber: form.invoiceNumber || undefined,
        claimedAmount: Number(form.claimedAmount),
      });
      router.push(`/dashboard/insurance/claims/${result._id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to create claim");
    } finally { setSaving(false); }
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      {error && <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>}
      {loading ? <p className="text-sm text-slate-500">Loading patients, providers and policies...</p> : (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className={label}>Patient <span className="text-rose-500">*</span><select required className={input} value={form.patientId} onChange={(e) => setForm((old) => ({ ...old, patientId: e.target.value, policyId: "" }))}><option value="">Select patient</option>{patients.map((p) => <option key={p._id} value={p._id}>{getPatientName(p)} {p.uhid ? `(${p.uhid})` : ""}</option>)}</select></label>
            <label className={label}>Insurance provider <span className="text-rose-500">*</span><select required className={input} value={form.providerId} onChange={(e) => setForm((old) => ({ ...old, providerId: e.target.value, policyId: "" }))}><option value="">Select provider</option>{providers.map((p) => <option key={p._id} value={p._id}>{p.name}</option>)}</select></label>
            <label className={label}>Patient policy <span className="text-rose-500">*</span><select required className={input} value={form.policyId} onChange={(e) => set("policyId", e.target.value)}><option value="">Select policy</option>{filteredPolicies.map((p) => <option key={p._id} value={p._id}>{p.policyNumber} {p.planName ? `— ${p.planName}` : ""}</option>)}</select></label>
            <label className={label}>Claim type<select className={input} value={form.claimType} onChange={(e) => set("claimType", e.target.value)}><option value="cashless">Cashless</option><option value="reimbursement">Reimbursement</option></select></label>
            <label className={label}>Claimed amount (₹) <span className="text-rose-500">*</span><input required min="0.01" step="0.01" type="number" className={input} value={form.claimedAmount} onChange={(e) => set("claimedAmount", e.target.value)} /></label>
            <label className={label}>Invoice number<input className={input} value={form.invoiceNumber} onChange={(e) => set("invoiceNumber", e.target.value)} placeholder="Optional invoice reference" /></label>
            <label className={label}>Invoice ID<input className={input} value={form.invoiceId} onChange={(e) => set("invoiceId", e.target.value)} placeholder="Optional MongoDB invoice ID" /></label>
            <label className={label}>Diagnosis<input className={input} value={form.diagnosis} onChange={(e) => set("diagnosis", e.target.value)} /></label>
            <label className={`${label} sm:col-span-2`}>Treatment details<textarea rows={3} className={input} value={form.treatmentDetails} onChange={(e) => set("treatmentDetails", e.target.value)} /></label>
            <label className={`${label} sm:col-span-2`}>Notes<textarea rows={2} className={input} value={form.notes} onChange={(e) => set("notes", e.target.value)} /></label>
          </div>
          {selectedPolicy && (
            <div className="rounded-xl border border-emerald-100 bg-emerald-50 p-4 text-sm">
              <p className="font-semibold text-emerald-900">Selected policy coverage</p>
              <div className="mt-2 flex flex-wrap gap-x-6 gap-y-1 text-emerald-800"><span>Policy: {selectedPolicy.policyNumber}</span><span>Coverage: {formatCurrency(selectedPolicy.coverageAmount)}</span><span>Valid to: {new Date(selectedPolicy.validTo).toLocaleDateString("en-IN")}</span></div>
            </div>
          )}
        </>
      )}
      <div className="flex justify-end border-t border-slate-100 pt-4"><button disabled={saving || loading} className="rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60">{saving ? "Creating..." : "Create Insurance Claim"}</button></div>
    </form>
  );
}
