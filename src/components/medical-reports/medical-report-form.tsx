"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { API_URL } from "@/lib/api";
import { ArrowLeft, FilePlus2, Save } from "lucide-react";
import Link from "next/link";
import MedicalReportsShell from "./medical-reports-shell";
import {
  medicalReportsRequest, responseData, getId, getPatientName,
} from "@/lib/medical-reports-api";

const inputClass = "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-50 disabled:bg-slate-100";
const buttonClass = "inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50";

const categories = ["LAB", "RADIOLOGY", "CARDIOLOGY", "DISCHARGE_SUMMARY", "PRESCRIPTION", "PROCEDURE", "OTHER"];
const sources = ["MANUAL", "LABORATORY", "RADIOLOGY", "OTHER"];

type Patient = ApiRecord;

export default function MedicalReportForm({ patientId }: { patientId?: string }) {
  const router = useRouter();
  const [patients, setPatients] = useState<Patient[]>([]);
  const [loadingPatients, setLoadingPatients] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [patientSearch, setPatientSearch] = useState("");
  const [form, setForm] = useState({
    patientId: patientId || "",
    title: "",
    category: "LAB",
    reportType: "",
    sourceModule: "MANUAL",
    reportDate: new Date().toISOString().slice(0, 10),
    findings: "",
    impression: "",
    recommendations: "",
    clinicalNotes: "",
    attachmentFileName: "",
    attachmentFileUrl: "",
    attachmentMimeType: "application/pdf",
    tags: "",
  });

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const result = await fetch(`${API_URL}/hospital/patients?page=1&limit=100`, {
          headers: {
            ...(localStorage.getItem("pharmaos_token")
              ? { Authorization: `Bearer ${localStorage.getItem("pharmaos_token")}` } : {}),
          },
          cache: "no-store",
        });
        const json = await result.json();
        const list = (json?.patients || json?.data?.patients || json?.data?.items || json?.items || json?.data || []);
        if (active) setPatients(Array.isArray(list) ? list : []);
      } catch {
        if (active) setPatients([]);
      } finally {
        if (active) setLoadingPatients(false);
      }
    })();
    return () => { active = false; };
  }, []);

  const filteredPatients = patients.filter((patient) => {
    const text = `${getPatientName(patient)} ${patient.uhid || ""} ${patient.phone || ""}`.toLowerCase();
    return text.includes(patientSearch.toLowerCase());
  });

  function update(key: string, value: string) {
    setForm((old) => ({ ...old, [key]: value }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true); setError(""); setSuccess("");
    try {
      const attachments = form.attachmentFileUrl.trim()
        ? [{
            fileName: form.attachmentFileName.trim() || "medical-report",
            fileUrl: form.attachmentFileUrl.trim(),
            mimeType: form.attachmentMimeType,
          }]
        : [];
      const payload = {
        patientId: form.patientId,
        title: form.title.trim(),
        category: form.category,
        reportType: form.reportType.trim() || undefined,
        sourceModule: form.sourceModule,
        reportDate: new Date(`${form.reportDate}T00:00:00`).toISOString(),
        findings: form.findings.trim(),
        impression: form.impression.trim(),
        recommendations: form.recommendations.trim(),
        clinicalNotes: form.clinicalNotes.trim(),
        attachments,
        tags: form.tags.split(",").map((tag) => tag.trim()).filter(Boolean),
      };
      const result = await medicalReportsRequest<any>("", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      const created = responseData<any>(result);
      setSuccess("Medical report created successfully.");
      const id = getId(created?._id || created?.data?._id);
      if (id) router.push(`/dashboard/hospital/medical-reports/${id}`);
      else router.push("/dashboard/hospital/medical-reports");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to create report.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <MedicalReportsShell>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Create Medical Report</h2>
          <p className="mt-1 text-sm text-slate-500">Enter report details and attach an existing stored document.</p>
        </div>
        <Link href="/dashboard/hospital/medical-reports" className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-emerald-700">
          <ArrowLeft className="h-4 w-4" /> Back to reports
        </Link>
      </div>

      {error && <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>}
      {success && <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{success}</div>}

      <form onSubmit={handleSubmit} className="space-y-5">
        <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center gap-3 border-b border-slate-100 px-5 py-4">
            <div className="rounded-xl bg-emerald-50 p-2.5 text-emerald-700"><FilePlus2 className="h-5 w-5" /></div>
            <div><h3 className="font-semibold text-slate-900">Report Information</h3><p className="text-xs text-slate-500">Patient and report classification</p></div>
          </div>
          <div className="grid gap-4 p-5 md:grid-cols-2">
            <label className="block space-y-1.5 md:col-span-2">
              <span className="text-sm font-medium text-slate-700">Search Patient *</span>
              <input className={inputClass} value={patientSearch} onChange={(e) => setPatientSearch(e.target.value)} placeholder="Search by patient name, UHID or phone..." />
              <select required value={form.patientId} onChange={(e) => update("patientId", e.target.value)} className={inputClass}>
                <option value="">{loadingPatients ? "Loading patients..." : "Select patient"}</option>
                {filteredPatients.map((patient, index) => {
                  const id = getId(patient._id || patient.id);
                  return id ? <option key={`${id}-${index}`} value={id}>{getPatientName(patient)} {patient.uhid ? `· ${patient.uhid}` : ""}</option> : null;
                })}
              </select>
              {!loadingPatients && patients.length === 0 && <span className="text-xs text-amber-700">Patient list could not be loaded. Check your API base URL and patient endpoint.</span>}
            </label>
            <label className="block space-y-1.5"><span className="text-sm font-medium text-slate-700">Report Title *</span><input required maxLength={180} className={inputClass} value={form.title} onChange={(e) => update("title", e.target.value)} placeholder="e.g. Complete Blood Count" /></label>
            <label className="block space-y-1.5"><span className="text-sm font-medium text-slate-700">Report Type</span><input className={inputClass} value={form.reportType} onChange={(e) => update("reportType", e.target.value)} placeholder="e.g. CBC, Chest X-Ray, MRI Brain" /></label>
            <label className="block space-y-1.5"><span className="text-sm font-medium text-slate-700">Category *</span><select className={inputClass} value={form.category} onChange={(e) => update("category", e.target.value)}>{categories.map((item) => <option key={item} value={item}>{item.replaceAll("_", " ")}</option>)}</select></label>
            <label className="block space-y-1.5"><span className="text-sm font-medium text-slate-700">Source Module</span><select className={inputClass} value={form.sourceModule} onChange={(e) => update("sourceModule", e.target.value)}>{sources.map((item) => <option key={item} value={item}>{item.replaceAll("_", " ")}</option>)}</select></label>
            <label className="block space-y-1.5"><span className="text-sm font-medium text-slate-700">Report Date *</span><input required type="date" className={inputClass} value={form.reportDate} onChange={(e) => update("reportDate", e.target.value)} /></label>
            <label className="block space-y-1.5"><span className="text-sm font-medium text-slate-700">Tags</span><input className={inputClass} value={form.tags} onChange={(e) => update("tags", e.target.value)} placeholder="CBC, routine, follow-up (comma separated)" /></label>
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-100 px-5 py-4"><h3 className="font-semibold text-slate-900">Clinical Details</h3><p className="mt-1 text-xs text-slate-500">Record the report content as supplied by the clinical team.</p></div>
          <div className="grid gap-4 p-5 md:grid-cols-2">
            {([
              ["findings", "Findings", "Enter report findings..."],
              ["impression", "Impression", "Enter the report impression..."],
              ["recommendations", "Recommendations", "Enter recommendations..."],
              ["clinicalNotes", "Clinical Notes", "Additional clinical notes..."],
            ] as const).map(([key, label, placeholder]) => (
              <label key={key} className="block space-y-1.5"><span className="text-sm font-medium text-slate-700">{label}</span><textarea rows={4} className={inputClass} value={form[key]} onChange={(e) => update(key, e.target.value)} placeholder={placeholder} /></label>
            ))}
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-100 px-5 py-4"><h3 className="font-semibold text-slate-900">Report Attachment</h3><p className="mt-1 text-xs text-slate-500">Paste a secure URL returned by your existing upload/storage service.</p></div>
          <div className="grid gap-4 p-5 md:grid-cols-3">
            <label className="block space-y-1.5"><span className="text-sm font-medium text-slate-700">File Name</span><input className={inputClass} value={form.attachmentFileName} onChange={(e) => update("attachmentFileName", e.target.value)} placeholder="lab-report.pdf" /></label>
            <label className="block space-y-1.5 md:col-span-2"><span className="text-sm font-medium text-slate-700">Secure File URL</span><input type="url" className={inputClass} value={form.attachmentFileUrl} onChange={(e) => update("attachmentFileUrl", e.target.value)} placeholder="https://secure-storage/..." /></label>
            <label className="block space-y-1.5"><span className="text-sm font-medium text-slate-700">MIME Type</span><select className={inputClass} value={form.attachmentMimeType} onChange={(e) => update("attachmentMimeType", e.target.value)}><option value="application/pdf">PDF</option><option value="image/jpeg">JPEG</option><option value="image/png">PNG</option></select></label>
          </div>
        </section>

        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Link href="/dashboard/hospital/medical-reports" className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700">Cancel</Link>
          <button type="submit" disabled={saving} className={buttonClass}><Save className="h-4 w-4" />{saving ? "Saving..." : "Save Medical Report"}</button>
        </div>
      </form>
    </MedicalReportsShell>
  );
}
