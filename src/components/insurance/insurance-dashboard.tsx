"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Activity, BadgeCheck, Building2, FileText, IndianRupee, PlusCircle, ShieldAlert } from "lucide-react";
import InsuranceShell, { EmptyState, ErrorMessage, Panel, PrimaryLink, StatusPill } from "./insurance-shell";
import { formatCurrency, formatDate, getPatientName, insuranceApi, InsuranceClaim, InsuranceSummary } from "@/lib/insurance-api";

const zero: InsuranceSummary = {
  activeProviders: 0, activePolicies: 0, totalClaims: 0,
  totalClaimed: 0, totalApproved: 0, totalSettled: 0, claimsByStatus: {},
};

export default function InsuranceDashboard() {
  const [summary, setSummary] = useState<InsuranceSummary>(zero);
  const [claims, setClaims] = useState<InsuranceClaim[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([insuranceApi.summary(), insuranceApi.claims({ page: 1, limit: 6 })])
      .then(([s, c]) => { setSummary(s); setClaims(c.data); })
      .catch((e) => setError(e instanceof Error ? e.message : "Unable to load insurance dashboard"))
      .finally(() => setLoading(false));
  }, []);

  const cards = [
    { label: "Active Providers", value: summary.activeProviders, icon: Building2, color: "bg-blue-50 text-blue-700" },
    { label: "Active Policies", value: summary.activePolicies, icon: FileText, color: "bg-violet-50 text-violet-700" },
    { label: "Total Claims", value: summary.totalClaims, icon: Activity, color: "bg-amber-50 text-amber-700" },
    { label: "Settled Amount", value: formatCurrency(summary.totalSettled), icon: IndianRupee, color: "bg-emerald-50 text-emerald-700" },
  ];

  return (
    <InsuranceShell
      title="Insurance Management"
      description="Manage insurance providers, patient policies and claim settlements."
      action={<PrimaryLink href="/dashboard/insurance/claims/create">Create Claim</PrimaryLink>}
    >
      {error && <div className="mb-5"><ErrorMessage>{error}</ErrorMessage></div>}
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-start justify-between">
              <p className="text-sm font-medium text-slate-500">{label}</p>
              <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${color}`}><Icon size={19} /></span>
            </div>
            <p className="mt-4 text-2xl font-bold tracking-tight text-slate-900">{loading ? "—" : value}</p>
          </div>
        ))}
      </div>

      <div className="mb-6 grid gap-5 lg:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-2">
          <div className="mb-5 flex items-center justify-between">
            <div><h2 className="font-semibold text-slate-900">Claim Financial Overview</h2><p className="mt-1 text-xs text-slate-500">Amounts recorded against insurance claims</p></div>
            <ShieldAlert className="text-emerald-700" size={20} />
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-xl bg-slate-50 p-4"><p className="text-xs text-slate-500">Claimed</p><p className="mt-2 text-lg font-bold text-slate-900">{formatCurrency(summary.totalClaimed)}</p></div>
            <div className="rounded-xl bg-slate-50 p-4"><p className="text-xs text-slate-500">Approved</p><p className="mt-2 text-lg font-bold text-slate-900">{formatCurrency(summary.totalApproved)}</p></div>
            <div className="rounded-xl bg-emerald-50 p-4"><p className="text-xs text-emerald-700">Settled</p><p className="mt-2 text-lg font-bold text-emerald-800">{formatCurrency(summary.totalSettled)}</p></div>
          </div>
          <div className="mt-5 flex flex-wrap gap-2">
            {Object.entries(summary.claimsByStatus || {}).map(([status, count]) => (
              <span key={status} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-600"><StatusPill status={status} /> <b>{count}</b></span>
            ))}
          </div>
        </div>
        <div className="rounded-2xl border border-emerald-100 bg-emerald-800 p-5 text-white shadow-sm">
          <BadgeCheck size={23} className="mb-4 text-emerald-200" />
          <h2 className="text-lg font-semibold">Insurance workspace</h2>
          <p className="mt-2 text-sm leading-6 text-emerald-100">Keep provider records, patient coverage and claim progress in one place.</p>
          <div className="mt-5 space-y-2">
            <Link href="/dashboard/insurance/providers" className="block rounded-xl bg-white/10 px-4 py-3 text-sm font-medium hover:bg-white/15">Manage providers →</Link>
            <Link href="/dashboard/insurance/policies" className="block rounded-xl bg-white/10 px-4 py-3 text-sm font-medium hover:bg-white/15">View patient policies →</Link>
          </div>
        </div>
      </div>

      <Panel title="Recent Insurance Claims" action={<Link href="/dashboard/insurance/claims" className="text-sm font-semibold text-emerald-700 hover:text-emerald-800">View all</Link>}>
        {loading ? <p className="text-sm text-slate-500">Loading claims...</p> : claims.length === 0 ? <EmptyState message="No insurance claims have been created yet." /> : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead><tr className="text-xs uppercase tracking-wide text-slate-400"><th className="pb-3">Claim</th><th className="pb-3">Patient</th><th className="pb-3">Claimed</th><th className="pb-3">Status</th><th className="pb-3">Created</th><th className="pb-3"></th></tr></thead>
              <tbody className="divide-y divide-slate-100">
                {claims.map((claim) => <tr key={claim._id}>
                  <td className="py-3 font-semibold text-slate-800">{claim.claimNumber}</td>
                  <td className="py-3 text-slate-600">{getPatientName(claim.patientId)}</td>
                  <td className="py-3 font-medium text-slate-800">{formatCurrency(claim.claimedAmount)}</td>
                  <td className="py-3"><StatusPill status={claim.status} /></td>
                  <td className="py-3 text-slate-500">{formatDate(claim.createdAt)}</td>
                  <td className="py-3 text-right"><Link className="font-semibold text-emerald-700" href={`/dashboard/insurance/claims/${claim._id}`}>Open</Link></td>
                </tr>)}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </InsuranceShell>
  );
}
