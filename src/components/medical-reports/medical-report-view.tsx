"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Download, FileText, Printer, RefreshCw, ShieldCheck } from "lucide-react";
import MedicalReportsShell from "./medical-reports-shell";
import {
  medicalReportsRequest, responseData, getPatientName,
  formatReportDate, formatReportDateTime, formatReportLabel, type MedicalReport,
} from "@/lib/medical-reports-api";

const secondaryButtonClass = "inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50";

function StatusBadge({ status }: { status?: string }) {
  const style = status === "VERIFIED" ? "bg-emerald-50 text-emerald-700"
    : status === "REJECTED" ? "bg-rose-50 text-rose-700"
    : status === "DRAFT" ? "bg-slate-100 text-slate-700"
    : "bg-amber-50 text-amber-700";
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${style}`}>{formatReportLabel(status)}</span>;
}

export default function MedicalReportView({ reportId }: { reportId: string }) {
  const router = useRouter();
  const [report, setReport] = useState<MedicalReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const result = await medicalReportsRequest<any>(`/${reportId}`);
      setReport(responseData<MedicalReport>(result));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load report.");
    } finally { setLoading(false); }
  }, [reportId]);

  useEffect(() => { void load(); }, [load]);

  async function changeStatus(status: "VERIFIED" | "REJECTED") {
    const rejectionReason = status === "REJECTED" ? window.prompt("Enter rejection reason:") : undefined;
    if (status === "REJECTED" && !rejectionReason?.trim()) return;
    setBusy(true); setError("");
    try {
      await medicalReportsRequest(`/${reportId}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status, ...(rejectionReason ? { rejectionReason } : {}) }),
      });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to update report status.");
    } finally { setBusy(false); }
  }

  async function deleteReport() {
    if (!window.confirm("Delete this report? Verified reports cannot be deleted.")) return;
    setBusy(true);
    try {
      await medicalReportsRequest(`/${reportId}`, { method: "DELETE" });
      router.push("/dashboard/hospital/medical-reports");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to delete report.");
      setBusy(false);
    }
  }

  return (
    <MedicalReportsShell>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div><h2 className="text-xl font-bold text-slate-900">Medical Report Details</h2><p className="mt-1 text-sm text-slate-500">Review report information, attachments and verification status.</p></div>
        <div className="flex flex-wrap gap-2">
          <Link href="/dashboard/hospital/medical-reports" className={secondaryButtonClass}><ArrowLeft className="h-4 w-4" /> Back</Link>
          <button onClick={() => window.print()} className={secondaryButtonClass}><Printer className="h-4 w-4" /> Print</button>
          <button onClick={() => void load()} className={secondaryButtonClass}><RefreshCw className="h-4 w-4" /> Refresh</button>
        </div>
      </div>

      {error && <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>}
      {loading ? <div className="py-16 text-center text-sm text-slate-500">Loading medical report...</div> : !report ? (
        <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-10 text-center text-sm text-slate-500">Medical report not found.</div>
      ) : (
        <>
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="flex gap-3">
                <div className="rounded-xl bg-emerald-50 p-3 text-emerald-700"><FileText className="h-6 w-6" /></div>
                <div><p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">{report.reportNumber}</p><h3 className="mt-1 text-xl font-bold text-slate-900">{report.title}</h3><p className="mt-1 text-sm text-slate-500">{formatReportLabel(report.category)} · {report.reportType || "General report"}</p></div>
              </div>
              <StatusBadge status={report.status} />
            </div>
            <div className="mt-6 grid gap-4 border-t border-slate-100 pt-5 sm:grid-cols-2 lg:grid-cols-4">
              <Info label="Patient" value={getPatientName(report.patientId)} />
              <Info label="UHID" value={report.patientId?.uhid || report.patientId?.patientId || "—"} />
              <Info label="Report Date" value={formatReportDate(report.reportDate)} />
              <Info label="Source" value={formatReportLabel(report.sourceModule)} />
            </div>
          </section>

          <div className="grid gap-5 lg:grid-cols-3">
            <div className="space-y-5 lg:col-span-2">
              <DetailPanel title="Findings" value={report.findings} />
              <DetailPanel title="Impression" value={report.impression} />
              <DetailPanel title="Recommendations" value={report.recommendations} />
              <DetailPanel title="Clinical Notes" value={report.clinicalNotes} />
              <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
                <div className="border-b border-slate-100 px-5 py-4"><h3 className="font-semibold text-slate-900">Attachments</h3></div>
                <div className="space-y-2 p-5">
                  {report.attachments?.length ? report.attachments.map((file, index) => (
                    <div key={`${file._id || file.fileUrl}-${index}`} className="flex flex-col gap-3 rounded-xl border border-slate-100 p-3 sm:flex-row sm:items-center sm:justify-between">
                      <div className="flex min-w-0 items-center gap-3"><div className="rounded-lg bg-emerald-50 p-2 text-emerald-700"><FileText className="h-5 w-5" /></div><div className="min-w-0"><p className="truncate text-sm font-semibold text-slate-800">{file.fileName}</p><p className="text-xs text-slate-500">{file.mimeType}</p></div></div>
                      <a href={file.fileUrl} target="_blank" rel="noreferrer" className="inline-flex shrink-0 items-center gap-2 text-sm font-semibold text-emerald-700 hover:text-emerald-800"><Download className="h-4 w-4" /> Open file</a>
                    </div>
                  )) : <p className="text-sm text-slate-500">No attachments added.</p>}
                </div>
              </section>
            </div>
            <div className="space-y-5">
              <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
                <div className="border-b border-slate-100 px-5 py-4"><h3 className="font-semibold text-slate-900">Verification</h3></div>
                <div className="space-y-3 p-5">
                  {report.status === "VERIFIED" ? <div className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800"><ShieldCheck className="mb-1 h-5 w-5" /> Verified on {formatReportDateTime(report.verifiedAt)}</div> : report.status === "REJECTED" ? <div className="rounded-xl bg-rose-50 p-3 text-sm text-rose-800">Rejected: {report.rejectionReason || "No reason supplied."}</div> : <p className="text-sm text-slate-500">This report is awaiting clinical review.</p>}
                  {report.status !== "VERIFIED" && report.status !== "ARCHIVED" && (
                    <>
                      <button disabled={busy} onClick={() => void changeStatus("VERIFIED")} className="w-full rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50">Verify Report</button>
                      <button disabled={busy} onClick={() => void changeStatus("REJECTED")} className="w-full rounded-xl border border-rose-200 bg-white px-4 py-2.5 text-sm font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-50">Reject Report</button>
                    </>
                  )}
                  {report.status !== "VERIFIED" && <button disabled={busy} onClick={() => void deleteReport()} className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50">Delete Report</button>}
                </div>
              </section>
              <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <h3 className="font-semibold text-slate-900">Record Details</h3>
                <div className="mt-3 space-y-3 text-sm"><Info label="Created" value={formatReportDateTime(report.createdAt)} /><Info label="Updated" value={formatReportDateTime(report.updatedAt)} /><Info label="Source Record ID" value={report.sourceRecordId || "—"} /></div>
                {report.tags?.length ? <div className="mt-4 flex flex-wrap gap-2">{report.tags.map((tag, i) => <span key={`${tag}-${i}`} className="rounded-full bg-slate-100 px-2.5 py-1 text-xs text-slate-600">{tag}</span>)}</div> : null}
              </section>
            </div>
          </div>
        </>
      )}
    </MedicalReportsShell>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return <div className="min-w-0"><p className="text-xs font-medium text-slate-400">{label}</p><p className="mt-1 break-words text-sm font-semibold text-slate-800">{value}</p></div>;
}

function DetailPanel({ title, value }: { title: string; value?: string }) {
  return <section className="rounded-2xl border border-slate-200 bg-white shadow-sm"><div className="border-b border-slate-100 px-5 py-4"><h3 className="font-semibold text-slate-900">{title}</h3></div><div className="whitespace-pre-wrap p-5 text-sm leading-6 text-slate-700">{value?.trim() || <span className="text-slate-400">No information provided.</span>}</div></section>;
}
