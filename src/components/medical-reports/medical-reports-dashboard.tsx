"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Activity, AlertCircle, CheckCircle2, Clock3, FileText, Plus,
  RefreshCw, Search, Stethoscope,
} from "lucide-react";
import MedicalReportsShell from "./medical-reports-shell";
import {
  medicalReportsRequest, responseData, responseItems, getId, getPatientName,
  formatReportDate, formatReportLabel, type MedicalReport,
} from "@/lib/medical-reports-api";

const inputClass = "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 pl-9 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-50";
const secondaryButtonClass = "inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50";

function StatusBadge({ status }: { status?: string }) {
  const style = status === "VERIFIED" ? "bg-emerald-50 text-emerald-700"
    : status === "REJECTED" ? "bg-rose-50 text-rose-700"
    : status === "DRAFT" ? "bg-slate-100 text-slate-700"
    : "bg-amber-50 text-amber-700";
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${style}`}>{formatReportLabel(status)}</span>;
}

export default function MedicalReportsDashboard({ patientId }: { patientId?: string }) {
  const [reports, setReports] = useState<MedicalReport[]>([]);
  const [summary, setSummary] = useState<any>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [status, setStatus] = useState("");

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const params = new URLSearchParams({ page: "1", limit: "100" });
      if (patientId) params.set("patientId", patientId);
      if (search.trim()) params.set("search", search.trim());
      if (category) params.set("category", category);
      if (status) params.set("status", status);
      const [listResult, summaryResult] = await Promise.all([
        medicalReportsRequest<any>(`?${params.toString()}`),
        medicalReportsRequest<any>("/summary"),
      ]);
      setReports(responseItems<MedicalReport>(listResult, "reports"));
      setSummary(responseData<any>(summaryResult) || {});
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load medical reports.");
    } finally { setLoading(false); }
  }, [patientId, search, category, status]);

  useEffect(() => { void load(); }, [load]);

  const filtered = useMemo(() => reports, [reports]);
  const stats = [
    { label: "Total Reports", value: summary.total ?? reports.length, detail: "All medical records", icon: <FileText className="h-5 w-5" /> },
    { label: "Pending Review", value: summary.pending ?? reports.filter((r) => r.status === "PENDING").length, detail: "Awaiting verification", icon: <Clock3 className="h-5 w-5" /> },
    { label: "Verified", value: summary.verified ?? reports.filter((r) => r.status === "VERIFIED").length, detail: "Clinically verified", icon: <CheckCircle2 className="h-5 w-5" /> },
    { label: "Rejected", value: summary.rejected ?? reports.filter((r) => r.status === "REJECTED").length, detail: "Requires correction", icon: <AlertCircle className="h-5 w-5" /> },
  ];

  return (
    <MedicalReportsShell>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div><h2 className="text-xl font-bold text-slate-900">{patientId ? "Patient Medical Reports" : "Medical Reports Overview"}</h2><p className="mt-1 text-sm text-slate-500">Manage laboratory, radiology and other clinical reports.</p></div>
        <div className="flex flex-wrap gap-2">
          <button onClick={() => void load()} className={secondaryButtonClass}><RefreshCw className="h-4 w-4" /> Refresh</button>
          <Link href={`/dashboard/hospital/medical-reports/create${patientId ? `?patientId=${patientId}` : ""}`} className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700"><Plus className="h-4 w-4" /> Create Report</Link>
        </div>
      </div>

      {error && <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => <div key={stat.label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex items-start justify-between gap-3"><div><p className="text-sm font-medium text-slate-500">{stat.label}</p><p className="mt-2 text-3xl font-bold tracking-tight text-slate-900">{loading ? "—" : stat.value}</p><p className="mt-1 text-xs text-slate-400">{stat.detail}</p></div><div className="rounded-xl bg-emerald-50 p-3 text-emerald-700">{stat.icon}</div></div></div>)}
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex items-center gap-3"><div className="rounded-xl bg-blue-50 p-3 text-blue-700"><Activity className="h-5 w-5" /></div><div><p className="font-semibold text-slate-900">Laboratory Reports</p><p className="text-xs text-slate-500">Blood, urine and pathology</p></div></div><p className="mt-4 text-2xl font-bold text-slate-900">{summary.byCategory?.LAB ?? "—"}</p></div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex items-center gap-3"><div className="rounded-xl bg-violet-50 p-3 text-violet-700"><Stethoscope className="h-5 w-5" /></div><div><p className="font-semibold text-slate-900">Radiology Reports</p><p className="text-xs text-slate-500">X-Ray, CT and MRI</p></div></div><p className="mt-4 text-2xl font-bold text-slate-900">{summary.byCategory?.RADIOLOGY ?? "—"}</p></div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex items-center gap-3"><div className="rounded-xl bg-amber-50 p-3 text-amber-700"><FileText className="h-5 w-5" /></div><div><p className="font-semibold text-slate-900">Other Reports</p><p className="text-xs text-slate-500">ECG, discharge and procedures</p></div></div><p className="mt-4 text-2xl font-bold text-slate-900">{Object.entries(summary.byCategory || {}).filter(([key]) => !["LAB", "RADIOLOGY"].includes(key)).reduce((sum: number, [, value]: any) => sum + Number(value || 0), 0) || "—"}</p></div>
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
          <div><h3 className="font-semibold text-slate-900">Medical Reports</h3><p className="mt-1 text-xs text-slate-500">Search, filter and open patient reports.</p></div>
          <div className="grid gap-2 sm:grid-cols-3">
            <div className="relative"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><input className={inputClass} value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search reports..." /></div>
            <select className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-emerald-500" value={category} onChange={(e) => setCategory(e.target.value)}><option value="">All categories</option>{["LAB", "RADIOLOGY", "CARDIOLOGY", "DISCHARGE_SUMMARY", "PRESCRIPTION", "PROCEDURE", "OTHER"].map((v) => <option key={v} value={v}>{formatReportLabel(v)}</option>)}</select>
            <select className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-emerald-500" value={status} onChange={(e) => setStatus(e.target.value)}><option value="">All statuses</option>{["DRAFT", "PENDING", "VERIFIED", "REJECTED", "ARCHIVED"].map((v) => <option key={v} value={v}>{formatReportLabel(v)}</option>)}</select>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[850px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-5 py-3 font-semibold">Report</th><th className="px-5 py-3 font-semibold">Patient</th><th className="px-5 py-3 font-semibold">Category</th><th className="px-5 py-3 font-semibold">Report Date</th><th className="px-5 py-3 font-semibold">Status</th><th className="px-5 py-3 text-right font-semibold">Action</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? <tr><td colSpan={6} className="px-5 py-12 text-center text-slate-500">Loading reports...</td></tr>
                : filtered.length ? filtered.map((report, index) => {
                  const id = getId(report._id);
                  return <tr key={`${id || report.reportNumber}-${index}`} className="hover:bg-slate-50/70"><td className="px-5 py-4"><p className="font-semibold text-slate-900">{report.title}</p><p className="mt-0.5 text-xs text-slate-400">{report.reportNumber}</p></td><td className="px-5 py-4"><p className="font-medium text-slate-800">{getPatientName(report.patientId)}</p><p className="mt-0.5 text-xs text-slate-400">{report.patientId?.uhid || ""}</p></td><td className="px-5 py-4 text-slate-600">{formatReportLabel(report.category)}</td><td className="px-5 py-4 text-slate-600">{formatReportDate(report.reportDate)}</td><td className="px-5 py-4"><StatusBadge status={report.status} /></td><td className="px-5 py-4 text-right"><Link href={`/dashboard/hospital/medical-reports/${id}`} className="font-semibold text-emerald-700 hover:text-emerald-800">View details</Link></td></tr>;
                }) : <tr><td colSpan={6} className="px-5 py-12 text-center text-slate-500">No medical reports found.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
    </MedicalReportsShell>
  );
}
