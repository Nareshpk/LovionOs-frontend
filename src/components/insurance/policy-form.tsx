"use client";

import { FormEvent, useEffect, useState } from "react";
import { InsuranceProvider, PatientOption, insuranceApi, fetchPatients } from "@/lib/insurance-api";

export default function PolicyForm({
  onSaved,
  patientId,
}: {
  onSaved: () => void;
  patientId?: string;
}) {
  const [patients, setPatients] = useState<PatientOption[]>([]);
  const [providers, setProviders] = useState<InsuranceProvider[]>([]);
  const [loadingOptions, setLoadingOptions] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    patientId: patientId ?? "",
    providerId: "",
    policyNumber: "",
    memberId: "",
    groupNumber: "",
    planName: "",
    policyHolderName: "",
    relationshipToPatient: "self",
    coverageAmount: "",
    deductibleAmount: "0",
    copayAmount: "0",
    validFrom: new Date().toISOString().slice(0, 10),
    validTo: "",
    status: "active",
    notes: "",
  });

  useEffect(() => {
    Promise.all([fetchPatients(), insuranceApi.providers({ page: 1, limit: 100, status: "active" })])
      .then(([p, v]) => { setPatients(p); setProviders(v.data); })
      .catch((e) => setError(e instanceof Error ? e.message : "Unable to load form options"))
      .finally(() => setLoadingOptions(false));
  }, []);

  const input = "mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100";
  const label = "block text-sm font-medium text-slate-700";
  const set = (key: string, value: string) => setForm((old) => ({ ...old, [key]: value }));

  async function submit(e: FormEvent) {
    e.preventDefault(); setSaving(true); setError("");
    try {
      await insuranceApi.createPolicy({
        ...form,
        coverageAmount: Number(form.coverageAmount),
        deductibleAmount: Number(form.deductibleAmount || 0),
        copayAmount: Number(form.copayAmount || 0),
      });
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to save policy");
    } finally { setSaving(false); }
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      {error && <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>}
      {loadingOptions ? <p className="text-sm text-slate-500">Loading patients and providers...</p> : (
        <div className="grid gap-4 sm:grid-cols-2">
          <label className={label}>Patient <span className="text-rose-500">*</span><select required className={input} value={form.patientId} onChange={(e) => set("patientId", e.target.value)}><option value="">Select patient</option>{patients.map((p) => <option key={p._id} value={p._id}>{p.name || [p.firstName, p.lastName].filter(Boolean).join(" ") || p.uhid} {p.uhid ? `(${p.uhid})` : ""}</option>)}</select></label>
          <label className={label}>Insurance provider <span className="text-rose-500">*</span><select required className={input} value={form.providerId} onChange={(e) => set("providerId", e.target.value)}><option value="">Select provider</option>{providers.map((p) => <option key={p._id} value={p._id}>{p.name}</option>)}</select></label>
          <label className={label}>Policy number <span className="text-rose-500">*</span><input required className={input} value={form.policyNumber} onChange={(e) => set("policyNumber", e.target.value)} /></label>
          <label className={label}>Member ID<input className={input} value={form.memberId} onChange={(e) => set("memberId", e.target.value)} /></label>
          <label className={label}>Group number<input className={input} value={form.groupNumber} onChange={(e) => set("groupNumber", e.target.value)} /></label>
          <label className={label}>Plan name<input className={input} value={form.planName} onChange={(e) => set("planName", e.target.value)} /></label>
          <label className={label}>Policy holder name <span className="text-rose-500">*</span><input required className={input} value={form.policyHolderName} onChange={(e) => set("policyHolderName", e.target.value)} /></label>
          <label className={label}>Relationship<select className={input} value={form.relationshipToPatient} onChange={(e) => set("relationshipToPatient", e.target.value)}><option value="self">Self</option><option value="spouse">Spouse</option><option value="child">Child</option><option value="parent">Parent</option><option value="other">Other</option></select></label>
          <label className={label}>Coverage amount (₹) <span className="text-rose-500">*</span><input required min="0" type="number" className={input} value={form.coverageAmount} onChange={(e) => set("coverageAmount", e.target.value)} /></label>
          <label className={label}>Deductible (₹)<input min="0" type="number" className={input} value={form.deductibleAmount} onChange={(e) => set("deductibleAmount", e.target.value)} /></label>
          <label className={label}>Copay (₹)<input min="0" type="number" className={input} value={form.copayAmount} onChange={(e) => set("copayAmount", e.target.value)} /></label>
          <label className={label}>Valid from <span className="text-rose-500">*</span><input required type="date" className={input} value={form.validFrom} onChange={(e) => set("validFrom", e.target.value)} /></label>
          <label className={label}>Valid to <span className="text-rose-500">*</span><input required type="date" min={form.validFrom} className={input} value={form.validTo} onChange={(e) => set("validTo", e.target.value)} /></label>
          <label className={label}>Status<select className={input} value={form.status} onChange={(e) => set("status", e.target.value)}><option value="active">Active</option><option value="expired">Expired</option><option value="cancelled">Cancelled</option></select></label>
          <label className={`${label} sm:col-span-2`}>Notes<textarea rows={2} className={input} value={form.notes} onChange={(e) => set("notes", e.target.value)} /></label>
        </div>
      )}
      <div className="flex justify-end border-t border-slate-100 pt-4"><button disabled={saving || loadingOptions} className="rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60">{saving ? "Saving..." : "Save Policy"}</button></div>
    </form>
  );
}
