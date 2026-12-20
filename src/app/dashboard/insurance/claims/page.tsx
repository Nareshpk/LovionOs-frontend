"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import InsuranceShell, { EmptyState, ErrorMessage, Panel, PrimaryLink, StatusPill } from "@/components/insurance/insurance-shell";
import { formatCurrency, formatDate, getPatientName, InsuranceClaim, insuranceApi } from "@/lib/insurance-api";

export default function ClaimsPage() {
  const [items, setItems] = useState<InsuranceClaim[]>([]);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    insuranceApi.claims({ page: 1, limit: 100, ...(status ? { status } : {}), ...(search ? { search } : {}) })
      .then((r) => { if (alive) { setItems(r.data); setError(""); } })
      .catch((e) => { if (alive) setError(e instanceof Error ? e.message : "Unable to load claims"); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [search, status]);

  return (
    <InsuranceShell title="Insurance Claims" description="Track submitted claims, insurer decisions and settlement progress." action={<PrimaryLink href="/dashboard/insurance/claims/create">Create Claim</PrimaryLink>}>
      {error && <div className="mb-5"><ErrorMessage>{error}</ErrorMessage></div>}
      <Panel title="Claims Register">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1"><Search size={16} className="absolute left-3 top-3 text-slate-400" /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search claim or invoice number..." className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-emerald-500" /></div>
          <select value={status} onChange={(e) => setStatus(e.target.value)} className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm"><option value="">All statuses</option>{["draft","submitted","under_review","approved","partially_approved","rejected","settled","cancelled"].map((s) => <option key={s} value={s}>{s.replaceAll("_", " ")}</option>)}</select>
        </div>
        {loading ? <p className="py-8 text-center text-sm text-slate-500">Loading claims...</p> : items.length === 0 ? <EmptyState message="No insurance claims found." /> : (
          <div className="overflow-x-auto"><table className="w-full min-w-[850px] text-left text-sm"><thead><tr className="text-xs uppercase tracking-wide text-slate-400"><th className="pb-3">Claim number</th><th className="pb-3">Patient</th><th className="pb-3">Invoice</th><th className="pb-3">Claimed</th><th className="pb-3">Approved</th><th className="pb-3">Status</th><th className="pb-3">Date</th><th></th></tr></thead><tbody className="divide-y divide-slate-100">{items.map((c) => <tr key={c._id}><td className="py-4 font-semibold text-slate-800">{c.claimNumber}</td><td className="py-4 text-slate-600">{getPatientName(c.patientId)}</td><td className="py-4 text-slate-500">{c.invoiceNumber || "—"}</td><td className="py-4 font-medium">{formatCurrency(c.claimedAmount)}</td><td className="py-4">{formatCurrency(c.approvedAmount)}</td><td className="py-4"><StatusPill status={c.status} /></td><td className="py-4 text-slate-500">{formatDate(c.createdAt)}</td><td className="py-4 text-right"><Link href={`/dashboard/insurance/claims/${c._id}`} className="font-semibold text-emerald-700">View</Link></td></tr>)}</tbody></table></div>
        )}
      </Panel>
    </InsuranceShell>
  );
}
