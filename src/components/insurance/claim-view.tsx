"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, CheckCircle2, Printer, RefreshCw } from "lucide-react";
import {
  ClaimStatus, formatCurrency, formatDate, getPatientName, InsuranceClaim,
  insuranceApi,
} from "@/lib/insurance-api";
import InsuranceShell, { ErrorMessage, Panel, StatusPill } from "./insurance-shell";

const transitions: Record<ClaimStatus, ClaimStatus[]> = {
  draft: ["submitted", "cancelled"],
  submitted: ["under_review", "approved", "partially_approved", "rejected", "cancelled"],
  under_review: ["approved", "partially_approved", "rejected", "cancelled"],
  approved: ["settled"],
  partially_approved: ["settled"],
  rejected: [],
  settled: [],
  cancelled: [],
};

export default function ClaimView({ claimId }: { claimId: string }) {
  const router = useRouter();
  const [claim, setClaim] = useState<InsuranceClaim | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [status, setStatus] = useState<ClaimStatus>("under_review");
  const [approvedAmount, setApprovedAmount] = useState("");
  const [settledAmount, setSettledAmount] = useState("");
  const [rejectionReason, setRejectionReason] = useState("");
  const [insurerReference, setInsurerReference] = useState("");

  async function load() {
    try {
      const data = await insuranceApi.claim(claimId);
      setClaim(data);
      setApprovedAmount(String(data.approvedAmount ?? 0));
      setSettledAmount(String(data.settledAmount ?? 0));
      setRejectionReason(data.rejectionReason ?? "");
      setInsurerReference(data.insurerReference ?? "");
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to load claim"); }
    finally { setLoading(false); }
  }

  useEffect(() => { void load(); }, [claimId]);

  async function updateStatus() {
    if (!claim) return;
    setBusy(true); setError("");
    try {
      await insuranceApi.updateClaimStatus(claim._id, {
        status,
        approvedAmount: Number(approvedAmount || 0),
        settledAmount: Number(settledAmount || 0),
        rejectionReason,
        insurerReference,
      });
      await load();
      router.refresh();
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to update claim"); }
    finally { setBusy(false); }
  }

  if (loading) return <InsuranceShell title="Claim Details"><div className="rounded-2xl bg-white p-8 text-sm text-slate-500">Loading claim...</div></InsuranceShell>;
  if (!claim) return <InsuranceShell title="Claim Details"><ErrorMessage>{error || "Claim not found"}</ErrorMessage></InsuranceShell>;

  const provider = typeof claim.providerId === "string" ? null : claim.providerId;
  const policy = typeof claim.policyId === "string" ? null : claim.policyId;
  const allowed = transitions[claim.status] ?? [];

  return (
    <InsuranceShell title="Insurance Claim" description={`Claim reference ${claim.claimNumber}`} action={<button onClick={() => window.print()} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"><Printer size={16} /> Print</button>}>
      <div className="mb-5 flex items-center justify-between">
        <Link href="/dashboard/insurance/claims" className="inline-flex items-center gap-2 text-sm font-semibold text-slate-500 hover:text-emerald-700"><ArrowLeft size={16} /> Back to claims</Link>
        <StatusPill status={claim.status} />
      </div>
      {error && <div className="mb-5"><ErrorMessage>{error}</ErrorMessage></div>}
      <div className="grid gap-5 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          <Panel title="Claim Information">
            <div className="grid gap-5 sm:grid-cols-2">
              <Info label="Claim number" value={claim.claimNumber} />
              <Info label="Patient" value={getPatientName(claim.patientId)} />
              <Info label="Insurance provider" value={provider?.name ?? "—"} />
              <Info label="Policy number" value={policy?.policyNumber ?? "—"} />
              <Info label="Invoice number" value={claim.invoiceNumber ?? "—"} />
              <Info label="Claim type" value={claim.claimType} />
              <Info label="Diagnosis" value={claim.diagnosis ?? "—"} />
              <Info label="Created" value={formatDate(claim.createdAt)} />
              <Info label="Treatment details" value={claim.treatmentDetails ?? "—"} />
              <Info label="Insurer reference" value={claim.insurerReference ?? "—"} />
            </div>
          </Panel>
          <Panel title="Claim Amounts">
            <div className="grid gap-3 sm:grid-cols-3">
              <Amount label="Claimed amount" value={claim.claimedAmount} />
              <Amount label="Approved amount" value={claim.approvedAmount} />
              <Amount label="Settled amount" value={claim.settledAmount} />
            </div>
          </Panel>
        </div>
        <div className="h-fit rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center gap-2"><RefreshCw size={18} className="text-emerald-700" /><h2 className="font-semibold text-slate-900">Update Claim Status</h2></div>
          {allowed.length === 0 ? <p className="text-sm leading-6 text-slate-500">This claim is in a final status. No further status changes are available.</p> : (
            <div className="space-y-4">
              <label className="block text-sm font-medium text-slate-700">New status<select className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm" value={status} onChange={(e) => setStatus(e.target.value as ClaimStatus)}>{allowed.map((s) => <option key={s} value={s}>{s.replaceAll("_", " ")}</option>)}</select></label>
              {["approved", "partially_approved", "settled"].includes(status) && <label className="block text-sm font-medium text-slate-700">Approved amount (₹)<input type="number" min="0" max={claim.claimedAmount} className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm" value={approvedAmount} onChange={(e) => setApprovedAmount(e.target.value)} /></label>}
              {status === "settled" && <label className="block text-sm font-medium text-slate-700">Settled amount (₹)<input type="number" min="0" max={Number(approvedAmount)} className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm" value={settledAmount} onChange={(e) => setSettledAmount(e.target.value)} /></label>}
              {status === "rejected" && <label className="block text-sm font-medium text-slate-700">Rejection reason<textarea rows={3} className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm" value={rejectionReason} onChange={(e) => setRejectionReason(e.target.value)} /></label>}
              <label className="block text-sm font-medium text-slate-700">Insurer reference<input className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm" value={insurerReference} onChange={(e) => setInsurerReference(e.target.value)} /></label>
              <button disabled={busy} onClick={updateStatus} className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"><CheckCircle2 size={16} />{busy ? "Updating..." : "Update Status"}</button>
            </div>
          )}
        </div>
      </div>
    </InsuranceShell>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return <div><p className="text-xs font-medium uppercase tracking-wide text-slate-400">{label}</p><p className="mt-1 text-sm font-medium capitalize text-slate-800">{value}</p></div>;
}
function Amount({ label, value }: { label: string; value: number }) {
  return <div className="rounded-xl bg-slate-50 p-4"><p className="text-xs text-slate-500">{label}</p><p className="mt-2 text-lg font-bold text-slate-900">{formatCurrency(value)}</p></div>;
}
