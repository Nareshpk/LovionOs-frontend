"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle, ArrowLeft, Ban, CheckCircle2, Clock3, FileText, Loader2,
  Printer, RefreshCw, Trash2,
} from "lucide-react";
import BillingShell from "./billing-shell";
import {
  BillingRecord, formatCurrency, getBilling, updateBillingStatus, deleteBilling,
} from "@/lib/billing-api";

const statusPill: Record<string, string> = {
  draft: "bg-slate-100 text-slate-700", issued: "bg-blue-50 text-blue-700", cancelled: "bg-rose-50 text-rose-700",
};
const paymentPill: Record<string, string> = {
  unpaid: "bg-rose-50 text-rose-700", partially_paid: "bg-amber-50 text-amber-700",
  paid: "bg-emerald-50 text-emerald-700", refunded: "bg-violet-50 text-violet-700",
};

function Detail({ label, value }: { label: string; value?: string }) {
  return <div><p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">{label}</p><p className="mt-1 text-sm font-semibold text-slate-800">{value || "—"}</p></div>;
}

export default function BillingView({ id }: { id: string }) {
  const router = useRouter();
  const [bill, setBill] = useState<BillingRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try { setBill(await getBilling(id)); }
    catch (e) { setError(e instanceof Error ? e.message : "Unable to load invoice."); }
    finally { setLoading(false); }
  }, [id]);

  useEffect(() => { load(); }, [load]);

  const changeStatus = async (status: "issued" | "cancelled") => {
    if (!bill) return;
    const message = status === "cancelled" ? "Cancel this invoice? This cannot be undone." : "Issue this draft invoice?";
    if (!window.confirm(message)) return;
    setBusy(true); setError("");
    try { setBill(await updateBillingStatus(bill._id, status)); }
    catch (e) { setError(e instanceof Error ? e.message : "Unable to update invoice."); }
    finally { setBusy(false); }
  };

  const removeDraft = async () => {
    if (!bill || !window.confirm("Delete this draft invoice permanently?")) return;
    setBusy(true); setError("");
    try { await deleteBilling(bill._id); router.push("/dashboard/billing"); }
    catch (e) { setError(e instanceof Error ? e.message : "Unable to delete invoice."); setBusy(false); }
  };

  if (loading) return <BillingShell><div className="rounded-2xl border border-slate-200 bg-white py-20 text-center text-sm text-slate-400"><Loader2 className="mr-2 inline animate-spin" size={18} />Loading invoice...</div></BillingShell>;
  if (!bill) return <BillingShell><div className="rounded-2xl border border-slate-200 bg-white p-10 text-center"><AlertCircle className="mx-auto text-rose-500" size={28} /><h2 className="mt-3 font-bold text-slate-800">Invoice not found</h2><p className="mt-1 text-sm text-slate-500">{error || "The invoice may have been removed."}</p><Link href="/dashboard/billing" className="mt-4 inline-flex rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white">Back to billing</Link></div></BillingShell>;

  return (
    <BillingShell title="Invoice details" description="Review invoice information, charges and payment balance.">
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link href="/dashboard/billing" className="inline-flex items-center gap-2 text-sm font-semibold text-slate-500 hover:text-emerald-700"><ArrowLeft size={16} /> Back to invoices</Link>
          <div className="flex flex-wrap gap-2">
            <button onClick={() => window.print()} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50"><Printer size={16} /> Print</button>
            {bill.status === "draft" && <button disabled={busy} onClick={() => changeStatus("issued")} className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-3.5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"><CheckCircle2 size={16} /> Issue invoice</button>}
            {bill.status !== "cancelled" && bill.amountPaid <= 0 && <button disabled={busy} onClick={() => changeStatus("cancelled")} className="inline-flex items-center gap-2 rounded-xl border border-rose-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-rose-600 hover:bg-rose-50 disabled:opacity-50"><Ban size={16} /> Cancel</button>}
            {bill.status === "draft" && <button disabled={busy} onClick={removeDraft} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-500 hover:border-rose-200 hover:text-rose-600 disabled:opacity-50"><Trash2 size={16} /> Delete draft</button>}
          </div>
        </div>
        {error && <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error}</div>}

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7 print:border-0 print:shadow-none">
          <div className="flex flex-col gap-5 border-b border-slate-100 pb-6 sm:flex-row sm:items-start sm:justify-between">
            <div><div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700"><FileText size={21} /></div><p className="mt-4 text-xs font-bold uppercase tracking-[0.16em] text-emerald-700">PharmaOS · Patient invoice</p><h2 className="mt-1 text-2xl font-bold text-slate-900">{bill.invoiceNumber}</h2><p className="mt-1 text-sm text-slate-500">Invoice date: {new Date(bill.invoiceDate).toLocaleDateString("en-IN")}</p></div>
            <div className="flex flex-wrap gap-2"><span className={`rounded-full px-3 py-1.5 text-xs font-bold capitalize ${statusPill[bill.status]}`}>{bill.status}</span><span className={`rounded-full px-3 py-1.5 text-xs font-bold capitalize ${paymentPill[bill.paymentStatus]}`}>{bill.paymentStatus.replace("_", " ")}</span></div>
          </div>

          <div className="grid gap-6 border-b border-slate-100 py-6 sm:grid-cols-2 lg:grid-cols-4">
            <Detail label="Patient name" value={bill.patientSnapshot?.name} />
            <Detail label="UHID" value={bill.patientSnapshot?.uhid} />
            <Detail label="Contact number" value={bill.patientSnapshot?.phone} />
            <Detail label="Due date" value={bill.dueDate ? new Date(bill.dueDate).toLocaleDateString("en-IN") : "Not specified"} />
          </div>

          <div className="mt-6 overflow-x-auto">
            <table className="w-full min-w-[650px] text-left text-sm">
              <thead><tr className="border-b border-slate-100 text-xs uppercase tracking-wider text-slate-400"><th className="py-3 pr-3">Description</th><th className="px-3 py-3">Category</th><th className="px-3 py-3 text-right">Qty</th><th className="px-3 py-3 text-right">Unit price</th><th className="px-3 py-3 text-right">Discount</th><th className="px-3 py-3 text-right">Tax</th><th className="py-3 pl-3 text-right">Amount</th></tr></thead>
              <tbody>{bill.items?.map((item, i) => <tr key={item._id || i} className="border-b border-slate-50"><td className="py-4 pr-3"><p className="font-semibold text-slate-800">{item.description}</p>{item.serviceCode && <p className="mt-1 text-xs text-slate-400">{item.serviceCode}</p>}</td><td className="px-3 py-4 capitalize text-slate-500">{item.itemType}</td><td className="px-3 py-4 text-right text-slate-600">{item.quantity}</td><td className="px-3 py-4 text-right text-slate-600">{formatCurrency(item.unitPrice, bill.currency)}</td><td className="px-3 py-4 text-right text-slate-600">{formatCurrency(item.discountAmount, bill.currency)}</td><td className="px-3 py-4 text-right text-slate-600">{item.taxPercent || 0}%</td><td className="py-4 pl-3 text-right font-semibold text-slate-800">{formatCurrency(item.totalAmount ?? ((item.quantity * item.unitPrice) - item.discountAmount), bill.currency)}</td></tr>)}</tbody>
            </table>
          </div>

          <div className="mt-6 flex justify-end">
            <div className="w-full max-w-sm space-y-3 text-sm">
              <div className="flex justify-between text-slate-500"><span>Subtotal</span><span>{formatCurrency(bill.subTotal, bill.currency)}</span></div>
              <div className="flex justify-between text-slate-500"><span>Discount</span><span>− {formatCurrency(bill.discountAmount, bill.currency)}</span></div>
              <div className="flex justify-between text-slate-500"><span>Tax</span><span>{formatCurrency(bill.taxAmount, bill.currency)}</span></div>
              <div className="flex justify-between border-t border-slate-200 pt-3 text-base font-bold text-slate-900"><span>Invoice total</span><span>{formatCurrency(bill.totalAmount, bill.currency)}</span></div>
              <div className="flex justify-between text-slate-500"><span>Amount paid</span><span>{formatCurrency(bill.amountPaid, bill.currency)}</span></div>
              <div className="flex justify-between rounded-xl bg-emerald-50 p-3 font-bold text-emerald-800"><span>Balance due</span><span className="text-lg">{formatCurrency(bill.balanceDue, bill.currency)}</span></div>
            </div>
          </div>
          {(bill.notes || bill.termsAndConditions) && <div className="mt-7 grid gap-5 border-t border-slate-100 pt-6 sm:grid-cols-2">{bill.notes && <div><h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Notes</h3><p className="mt-2 whitespace-pre-wrap text-sm text-slate-600">{bill.notes}</p></div>}{bill.termsAndConditions && <div><h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Terms & conditions</h3><p className="mt-2 whitespace-pre-wrap text-sm text-slate-600">{bill.termsAndConditions}</p></div>}</div>}
          <div className="mt-8 border-t border-dashed border-slate-200 pt-5 text-center text-xs text-slate-400">This is a computer-generated invoice.</div>
        </div>
      </div>
      <style jsx global>{`@media print { body { background: white !important; } body * { visibility: hidden; } .print\\\\:border-0, .print\\\\:border-0 * { visibility: visible; } }`}</style>
    </BillingShell>
  );
}
