"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ConsultationRecord, ConsultationStatus, deleteConsultation, getConsultations } from "@/lib/hospital-consultation-api";

const statusStyle: Record<ConsultationStatus, string> = {
  DRAFT: "bg-slate-100 text-slate-700",
  IN_PROGRESS: "bg-amber-50 text-amber-700",
  COMPLETED: "bg-emerald-50 text-emerald-700",
  CANCELLED: "bg-rose-50 text-rose-700",
};

function displayName(value: any) {
  if (!value) return "—";
  if (typeof value === "string") return value;
  return value.name || [value.firstName, value.lastName].filter(Boolean).join(" ") || value.uhid || "—";
}

export default function ConsultationsPage() {
  const [records, setRecords] = useState<ConsultationRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const result = await getConsultations({ page, limit: 10, search, status });
      setRecords(result.data || []);
      setTotalPages(result.pagination?.totalPages || 1);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to load consultations");
    } finally {
      setLoading(false);
    }
  }, [page, search, status]);

  useEffect(() => { void load(); }, [load]);

  const handleDelete = async (id: string) => {
    if (!window.confirm("Delete this consultation? This action cannot be undone.")) return;
    try {
      await deleteConsultation(id);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to delete consultation");
    }
  };

  return (
    <div className="min-h-screen bg-slate-50/70 p-4 md:p-6 lg:p-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-medium text-emerald-600">Hospital Management / OPD</p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">Consultations</h1>
            <p className="mt-1 text-sm text-slate-500">Manage patient examinations, diagnosis and treatment notes.</p>
          </div>
          <Link href="/dashboard/hospital/consultations/create" className="inline-flex items-center justify-center rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700">
            + New Consultation
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {[
            { label: "Total on this page", value: records.length, tone: "text-slate-900" },
            { label: "In progress", value: records.filter((r) => r.status === "IN_PROGRESS").length, tone: "text-amber-600" },
            { label: "Completed", value: records.filter((r) => r.status === "COMPLETED").length, tone: "text-emerald-600" },
          ].map((item) => (
            <div key={item.label} className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
              <p className="text-sm text-slate-500">{item.label}</p>
              <p className={`mt-2 text-2xl font-bold ${item.tone}`}>{item.value}</p>
            </div>
          ))}
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
          <div className="flex flex-col gap-3 md:flex-row">
            <input value={search} onChange={(e) => { setPage(1); setSearch(e.target.value); }} placeholder="Search patient, complaint or diagnosis..." className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10" />
            <select value={status} onChange={(e) => { setPage(1); setStatus(e.target.value); }} className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-emerald-500">
              <option value="">All statuses</option>
              <option value="DRAFT">Draft</option>
              <option value="IN_PROGRESS">In progress</option>
              <option value="COMPLETED">Completed</option>
              <option value="CANCELLED">Cancelled</option>
            </select>
          </div>
          {error && <div className="mt-4 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>}
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[850px] text-left text-sm">
              <thead className="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-400">
                <tr>
                  <th className="px-3 py-3 font-semibold">Patient</th>
                  <th className="px-3 py-3 font-semibold">Doctor</th>
                  <th className="px-3 py-3 font-semibold">Chief complaint</th>
                  <th className="px-3 py-3 font-semibold">Date</th>
                  <th className="px-3 py-3 font-semibold">Status</th>
                  <th className="px-3 py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr><td colSpan={6} className="px-3 py-12 text-center text-slate-500">Loading consultations...</td></tr>
                ) : records.length === 0 ? (
                  <tr><td colSpan={6} className="px-3 py-12 text-center text-slate-500">No consultations found.</td></tr>
                ) : records.map((record) => (
                  <tr key={record._id} className="hover:bg-slate-50/70">
                    <td className="px-3 py-4">
                      <p className="font-semibold text-slate-800">{displayName(record.patientId)}</p>
                      <p className="mt-0.5 text-xs text-slate-400">{record.patientId?.uhid || ""}</p>
                    </td>
                    <td className="px-3 py-4 text-slate-600">{displayName(record.doctorId)}</td>
                    <td className="max-w-xs truncate px-3 py-4 text-slate-600">{record.chiefComplaint}</td>
                    <td className="px-3 py-4 text-slate-600">{record.consultationDate ? new Date(record.consultationDate).toLocaleDateString() : "—"}</td>
                    <td className="px-3 py-4"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${statusStyle[record.status || "DRAFT"]}`}>{(record.status || "DRAFT").replace("_", " ")}</span></td>
                    <td className="px-3 py-4">
                      <div className="flex justify-end gap-3">
                        <Link className="font-semibold text-emerald-700 hover:text-emerald-800" href={`/dashboard/hospital/consultations/${record._id}`}>View</Link>
                        <button onClick={() => void handleDelete(record._id)} className="font-semibold text-rose-600 hover:text-rose-700">Delete</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4 text-sm">
            <span className="text-slate-500">Page {page} of {totalPages}</span>
            <div className="flex gap-2">
              <button disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="rounded-lg border border-slate-200 px-3 py-2 disabled:opacity-40">Previous</button>
              <button disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)} className="rounded-lg border border-slate-200 px-3 py-2 disabled:opacity-40">Next</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
