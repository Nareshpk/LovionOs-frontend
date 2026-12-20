"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Loader2, ReceiptText } from "lucide-react";
import BillingShell from "@/components/billing/billing-shell";
import { BillingRecord, formatCurrency, getBillings } from "@/lib/billing-api";

export default function PatientBillingPage() {
  const params = useParams<{ patientId: string }>();
  const patientId = params.patientId;
  const [records, setRecords] = useState<BillingRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    if (!patientId) return;
    setLoading(true); setError("");
    try {
      const response = await getBillings({ patientId, page: 1, limit: 100 });
      setRecords(response.data || []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to load patient invoices.");
    } finally { setLoading(false); }
  }, [patientId]);

  useEffect(() => { load(); }, [load]);

  const patient = records[0]?.patientSnapshot;
  const totalBilled = records.reduce((sum, item) => sum + item.totalAmount, 0);
  const outstanding = records.reduce((sum, item) => sum + item.balanceDue, 0);

  return (
    <BillingShell title="Patient billing history" description="View invoices and outstanding balances for this patient.">
      <div className="space-y-5">
        <Link href="/dashboard/billing" className="inline-flex items-center gap-2 text-sm font-semibold text-slate-500 hover:text-emerald-700"><ArrowLeft size={16} /> Back to billing</Link>
        <div className="grid gap-4 md:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-5"><p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Patient</p><p className="mt-2 text-lg font-bold text-slate-900">{patient?.name || "Patient billing"}</p><p className="mt-1 text-xs text-slate-500">{patient?.uhid || patientId}</p></div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5"><p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Total billed</p><p className="mt-2 text-2xl font-bold text-slate-900">{formatCurrency(totalBilled)}</p><p className="mt-1 text-xs text-slate-500">{records.length} invoices</p></div>
          <div className="rounded-2xl border border-amber-100 bg-amber-50/70 p-5"><p className="text-xs font-semibold uppercase tracking-wider text-amber-700">Outstanding balance</p><p className="mt-2 text-2xl font-bold text-amber-900">{formatCurrency(outstanding)}</p><p className="mt-1 text-xs text-amber-700/70">Amount pending collection</p></div>
        </div>
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-100 px-5 py-4"><h2 className="font-bold text-slate-900">Invoice history</h2></div>
          {error && <p className="p-4 text-sm text-rose-600">{error}</p>}
          {loading ? <div className="py-14 text-center text-sm text-slate-400"><Loader2 className="mr-2 inline animate-spin" size={17} />Loading patient invoices...</div> :
            records.length === 0 ? <div className="py-14 text-center"><ReceiptText className="mx-auto text-slate-300" size={28} /><p className="mt-3 text-sm font-semibold text-slate-700">No billing records</p><p className="mt-1 text-xs text-slate-400">No invoices have been created for this patient.</p></div> :
            <div className="overflow-x-auto"><table className="w-full min-w-[700px] text-left text-sm"><thead><tr className="text-xs uppercase tracking-wider text-slate-400"><th className="px-5 py-3">Invoice</th><th className="px-5 py-3">Date</th><th className="px-5 py-3">Total</th><th className="px-5 py-3">Paid</th><th className="px-5 py-3">Balance</th><th className="px-5 py-3">Status</th></tr></thead><tbody>{records.map((record) => <tr key={record._id} className="border-t border-slate-50 hover:bg-slate-50"><td className="px-5 py-4"><Link href={`/dashboard/billing/${record._id}`} className="font-semibold text-emerald-700 hover:underline">{record.invoiceNumber}</Link></td><td className="px-5 py-4 text-slate-500">{new Date(record.invoiceDate).toLocaleDateString("en-IN")}</td><td className="px-5 py-4 font-semibold">{formatCurrency(record.totalAmount, record.currency)}</td><td className="px-5 py-4 text-slate-600">{formatCurrency(record.amountPaid, record.currency)}</td><td className="px-5 py-4 font-semibold">{formatCurrency(record.balanceDue, record.currency)}</td><td className="px-5 py-4 capitalize text-slate-600">{record.status}</td></tr>)}</tbody></table></div>}
        </div>
      </div>
    </BillingShell>
  );
}
