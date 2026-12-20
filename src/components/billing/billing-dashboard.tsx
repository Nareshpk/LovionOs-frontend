"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle, ArrowDownRight, ArrowUpRight, CalendarDays, CheckCircle2,
  ChevronLeft, ChevronRight, CircleDollarSign, Clock3, Eye, FilePlus2,
  Filter, Loader2, Search, TrendingUp, XCircle,
} from "lucide-react";
import BillingShell from "./billing-shell";
import {
  BillingRecord, BillingSummary, formatCurrency, getBillings, getBillingSummary,
} from "@/lib/billing-api";

const statusStyle: Record<string, string> = {
  draft: "bg-slate-100 text-slate-600",
  issued: "bg-blue-50 text-blue-700",
  cancelled: "bg-rose-50 text-rose-700",
};
const paymentStyle: Record<string, string> = {
  unpaid: "bg-rose-50 text-rose-700",
  partially_paid: "bg-amber-50 text-amber-700",
  paid: "bg-emerald-50 text-emerald-700",
  refunded: "bg-violet-50 text-violet-700",
};

function StatCard({ title, value, hint, icon: Icon, tone }: {
  title: string; value: string; hint: string; icon: React.ElementType; tone: string;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-slate-500">{title}</p>
          <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900">{value}</p>
          <p className="mt-1 text-xs text-slate-400">{hint}</p>
        </div>
        <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${tone}`}><Icon size={20} /></div>
      </div>
    </div>
  );
}

export default function BillingDashboard() {
  const [summary, setSummary] = useState<BillingSummary | null>(null);
  const [records, setRecords] = useState<BillingRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [paymentStatus, setPaymentStatus] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalRecords, setTotalRecords] = useState(0);

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const [stats, list] = await Promise.all([
        getBillingSummary(),
        getBillings({ page, limit: 10, search, status, paymentStatus }),
      ]);
      setSummary(stats);
      setRecords(list.data || []);
      setTotalPages(list.pagination?.totalPages || 1);
      setTotalRecords(list.pagination?.total || 0);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to load billing records.");
    } finally { setLoading(false); }
  }, [page, search, status, paymentStatus]);

  useEffect(() => { load(); }, [load]);

  const stats = useMemo(() => [
    { title: "Total billed", value: formatCurrency(summary?.billedAmount || 0), hint: `${summary?.totalInvoices || 0} invoices created`, icon: CircleDollarSign, tone: "bg-emerald-50 text-emerald-700" },
    { title: "Collected", value: formatCurrency(summary?.collectedAmount || 0), hint: `${summary?.paidCount || 0} fully paid invoices`, icon: TrendingUp, tone: "bg-blue-50 text-blue-700" },
    { title: "Outstanding", value: formatCurrency(summary?.outstandingAmount || 0), hint: `${(summary?.unpaidCount || 0) + (summary?.partiallyPaidCount || 0)} invoices pending`, icon: Clock3, tone: "bg-amber-50 text-amber-700" },
    { title: "Issued invoices", value: String(summary?.issuedInvoices || 0), hint: `${summary?.draftInvoices || 0} drafts waiting`, icon: FilePlus2, tone: "bg-violet-50 text-violet-700" },
  ], [summary]);

  return (
    <BillingShell>
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-4">
          {stats.map((stat) => <StatCard key={stat.title} {...stat} />)}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Recent invoices</h2>
              <p className="mt-1 text-sm text-slate-500">Search and review patient billing records.</p>
            </div>
            <Link href="/dashboard/billing/create" className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700">
              <FilePlus2 size={16} /> Create invoice
            </Link>
          </div>

          <div className="mt-5 grid gap-3 lg:grid-cols-[minmax(220px,1fr)_190px_210px]">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={17} />
              <input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Search invoice, patient or UHID..." className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-emerald-400 focus:ring-4 focus:ring-emerald-50" />
            </div>
            <div className="relative">
              <Filter className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={15} />
              <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="h-11 w-full appearance-none rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-sm text-slate-600 outline-none focus:border-emerald-400">
                <option value="">All invoice statuses</option><option value="draft">Draft</option><option value="issued">Issued</option><option value="cancelled">Cancelled</option>
              </select>
            </div>
            <select value={paymentStatus} onChange={(e) => { setPaymentStatus(e.target.value); setPage(1); }} className="h-11 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-600 outline-none focus:border-emerald-400">
              <option value="">All payment statuses</option><option value="unpaid">Unpaid</option><option value="partially_paid">Partially paid</option><option value="paid">Paid</option><option value="refunded">Refunded</option>
            </select>
          </div>

          {error && <div className="mt-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700"><AlertCircle size={17} className="mt-0.5 shrink-0" />{error}</div>}

          <div className="mt-5 overflow-x-auto">
            <table className="w-full min-w-[850px] border-separate border-spacing-0 text-left">
              <thead><tr className="text-xs uppercase tracking-wider text-slate-400">
                {["Invoice", "Patient", "Invoice date", "Total amount", "Balance due", "Status", "Payment", ""].map((h) => <th key={h} className="border-b border-slate-100 px-3 py-3 font-semibold">{h}</th>)}
              </tr></thead>
              <tbody>
                {loading ? <tr><td colSpan={8} className="py-14 text-center text-sm text-slate-400"><Loader2 className="mr-2 inline animate-spin" size={17} />Loading invoices...</td></tr> :
                  records.length === 0 ? <tr><td colSpan={8} className="py-14 text-center"><div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-50 text-slate-400"><ReceiptIcon /></div><p className="mt-3 text-sm font-semibold text-slate-700">No invoices found</p><p className="mt-1 text-xs text-slate-400">Create an invoice or adjust your filters.</p></td></tr> :
                  records.map((bill) => <tr key={bill._id} className="group text-sm transition hover:bg-slate-50/80">
                    <td className="border-b border-slate-50 px-3 py-4"><Link href={`/dashboard/billing/${bill._id}`} className="font-semibold text-emerald-700 hover:text-emerald-800">{bill.invoiceNumber}</Link><p className="mt-1 text-xs text-slate-400">{bill.items?.length || 0} line items</p></td>
                    <td className="border-b border-slate-50 px-3 py-4"><p className="font-semibold text-slate-800">{bill.patientSnapshot?.name || "Patient"}</p><p className="mt-1 text-xs text-slate-400">{bill.patientSnapshot?.uhid || "—"}</p></td>
                    <td className="border-b border-slate-50 px-3 py-4 text-slate-600">{bill.invoiceDate ? new Date(bill.invoiceDate).toLocaleDateString("en-IN") : "—"}</td>
                    <td className="border-b border-slate-50 px-3 py-4 font-semibold text-slate-800">{formatCurrency(bill.totalAmount, bill.currency)}</td>
                    <td className="border-b border-slate-50 px-3 py-4 font-semibold text-slate-800">{formatCurrency(bill.balanceDue, bill.currency)}</td>
                    <td className="border-b border-slate-50 px-3 py-4"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${statusStyle[bill.status] || statusStyle.draft}`}>{bill.status}</span></td>
                    <td className="border-b border-slate-50 px-3 py-4"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${paymentStyle[bill.paymentStatus] || paymentStyle.unpaid}`}>{bill.paymentStatus?.replace("_", " ")}</span></td>
                    <td className="border-b border-slate-50 px-3 py-4 text-right"><Link aria-label="View invoice" href={`/dashboard/billing/${bill._id}`} className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-emerald-50 hover:text-emerald-700"><Eye size={17} /></Link></td>
                  </tr>)}
              </tbody>
            </table>
          </div>
          <div className="mt-4 flex flex-col gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-slate-400">Showing {records.length} of {totalRecords} invoices</p>
            <div className="flex items-center gap-2">
              <button disabled={page <= 1 || loading} onClick={() => setPage((p) => p - 1)} className="inline-flex h-9 items-center gap-1 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-600 disabled:opacity-40"><ChevronLeft size={15} /> Previous</button>
              <span className="px-2 text-xs font-semibold text-slate-500">Page {page} / {totalPages}</span>
              <button disabled={page >= totalPages || loading} onClick={() => setPage((p) => p + 1)} className="inline-flex h-9 items-center gap-1 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-600 disabled:opacity-40">Next <ChevronRight size={15} /></button>
            </div>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <div className="rounded-2xl border border-emerald-100 bg-emerald-50/70 p-4"><div className="flex items-center gap-2 text-sm font-semibold text-emerald-800"><CheckCircle2 size={17} /> Paid invoices</div><p className="mt-2 text-2xl font-bold text-emerald-900">{summary?.paidCount || 0}</p><p className="mt-1 text-xs text-emerald-700/70">Fully settled invoices</p></div>
          <div className="rounded-2xl border border-amber-100 bg-amber-50/70 p-4"><div className="flex items-center gap-2 text-sm font-semibold text-amber-800"><ArrowDownRight size={17} /> Partially paid</div><p className="mt-2 text-2xl font-bold text-amber-900">{summary?.partiallyPaidCount || 0}</p><p className="mt-1 text-xs text-amber-700/70">Invoices with remaining balance</p></div>
          <div className="rounded-2xl border border-rose-100 bg-rose-50/70 p-4"><div className="flex items-center gap-2 text-sm font-semibold text-rose-800"><AlertCircle size={17} /> Unpaid invoices</div><p className="mt-2 text-2xl font-bold text-rose-900">{summary?.unpaidCount || 0}</p><p className="mt-1 text-xs text-rose-700/70">Awaiting payment collection</p></div>
        </div>
      </div>
    </BillingShell>
  );
}

function ReceiptIcon() {
  return <FilePlus2 size={21} />;
}
