"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Plus, Search } from "lucide-react";
import InsuranceShell, { EmptyState, ErrorMessage, Panel, StatusPill } from "@/components/insurance/insurance-shell";
import PolicyForm from "@/components/insurance/policy-form";
import { formatCurrency, formatDate, getPatientName, PatientPolicy, insuranceApi } from "@/lib/insurance-api";

export default function PoliciesPage() {
  const [items, setItems] = useState<PatientPolicy[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    try { const result = await insuranceApi.policies({ page: 1, limit: 100 }); setItems(result.data); setError(""); }
    catch (e) { setError(e instanceof Error ? e.message : "Unable to load policies"); }
    finally { setLoading(false); }
  }
  useEffect(() => { void load(); }, []);
  const filtered = items.filter((p) => `${p.policyNumber} ${p.planName ?? ""} ${getPatientName(p.patientId)}`.toLowerCase().includes(search.toLowerCase()));

  return (
    <InsuranceShell title="Patient Insurance Policies" description="Register and track patient policy coverage and validity." action={<button onClick={() => setShowForm((v) => !v)} className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white"><Plus size={16} /> Add Policy</button>}>
      {error && <div className="mb-5"><ErrorMessage>{error}</ErrorMessage></div>}
      {showForm && <div className="mb-5"><Panel title="Register Patient Policy"><PolicyForm onSaved={() => { setShowForm(false); void load(); }} /></Panel></div>}
      <Panel title="Policy Register">
        <div className="relative mb-4 max-w-sm"><Search size={16} className="absolute left-3 top-3 text-slate-400" /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search patient or policy number..." className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-emerald-500" /></div>
        {loading ? <p className="py-8 text-center text-sm text-slate-500">Loading policies...</p> : filtered.length === 0 ? <EmptyState message="No matching insurance policies found." /> : (
          <div className="overflow-x-auto"><table className="w-full min-w-[850px] text-left text-sm"><thead><tr className="text-xs uppercase tracking-wide text-slate-400"><th className="pb-3">Policy</th><th className="pb-3">Patient</th><th className="pb-3">Provider</th><th className="pb-3">Coverage</th><th className="pb-3">Validity</th><th className="pb-3">Status</th></tr></thead><tbody className="divide-y divide-slate-100">{filtered.map((p) => <tr key={p._id}><td className="py-4"><p className="font-semibold text-slate-800">{p.policyNumber}</p><p className="text-xs text-slate-400">{p.planName || "—"}</p></td><td className="py-4 text-slate-600">{getPatientName(p.patientId)}</td><td className="py-4 text-slate-600">{typeof p.providerId === "string" ? "—" : p.providerId.name}</td><td className="py-4 font-semibold text-slate-800">{formatCurrency(p.coverageAmount)}</td><td className="py-4 text-slate-500">{formatDate(p.validFrom)} – {formatDate(p.validTo)}</td><td className="py-4"><StatusPill status={p.status} /></td></tr>)}</tbody></table></div>
        )}
      </Panel>
    </InsuranceShell>
  );
}
