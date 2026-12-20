"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  callNextPatient,
  deleteQueueEntry,
  getQueueEntries,
  personName,
  type PatientQueue,
  type QueueStatus,
} from "@/lib/hospital-patient-queue-api";

const statusStyles: Record<QueueStatus, string> = {
  WAITING: "bg-amber-50 text-amber-700 ring-amber-200",
  IN_CONSULTATION: "bg-blue-50 text-blue-700 ring-blue-200",
  COMPLETED: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  SKIPPED: "bg-slate-100 text-slate-600 ring-slate-200",
  CANCELLED: "bg-rose-50 text-rose-700 ring-rose-200",
};

const pretty = (value: string) => value.replaceAll("_", " ").toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());

export default function PatientQueuePage() {
  const [items, setItems] = useState<PatientQueue[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [actionLoading, setActionLoading] = useState(false);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const result = await getQueueEntries({ search, status, date, page, limit: 20 });
      setItems(result.items);
      setPages(Math.max(1, result.pagination.pages || 1));
      setTotal(result.pagination.total || 0);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to load patient queue.");
    } finally {
      setLoading(false);
    }
  }, [search, status, date, page]);

  useEffect(() => { load(); }, [load]);

  async function handleCallNext() {
    try {
      setActionLoading(true);
      await callNextPatient();
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to call next patient.");
    } finally {
      setActionLoading(false);
    }
  }

  async function handleDelete(id: string) {
    if (!window.confirm("Delete this queue entry? This action cannot be undone.")) return;
    try {
      await deleteQueueEntry(id);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to delete queue entry.");
    }
  }

  const stats = [
    { label: "Total Patients", value: total, tone: "text-slate-900", icon: "👥" },
    { label: "Waiting", value: items.filter((x) => x.status === "WAITING").length, tone: "text-amber-700", icon: "⏳" },
    { label: "In Consultation", value: items.filter((x) => x.status === "IN_CONSULTATION").length, tone: "text-blue-700", icon: "🩺" },
    { label: "Completed", value: items.filter((x) => x.status === "COMPLETED").length, tone: "text-emerald-700", icon: "✓" },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-medium text-emerald-700">Clinical Management / OPD</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">Patient Queue</h1>
          <p className="mt-1 text-sm text-slate-500">Manage OPD patients, tokens and consultation flow.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={handleCallNext} disabled={actionLoading} className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-semibold text-emerald-700 hover:bg-emerald-100 disabled:opacity-60">
            {actionLoading ? "Calling..." : "Call Next Patient"}
          </button>
          <Link href="/dashboard/hospital/opd/queue/create" className="rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700">
            + Add to Queue
          </Link>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <div key={stat.label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-sm text-slate-500">{stat.label}</p>
              <span className="text-xl">{stat.icon}</span>
            </div>
            <p className={`mt-3 text-2xl font-bold ${stat.tone}`}>{stat.value}</p>
          </div>
        ))}
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="grid gap-3 md:grid-cols-[1fr_190px_190px_auto]">
          <input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Search patient, UHID or token..." className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10" />
          <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-emerald-500">
            <option value="">All statuses</option>
            <option value="WAITING">Waiting</option>
            <option value="IN_CONSULTATION">In Consultation</option>
            <option value="COMPLETED">Completed</option>
            <option value="SKIPPED">Skipped</option>
            <option value="CANCELLED">Cancelled</option>
          </select>
          <input type="date" value={date} onChange={(e) => { setDate(e.target.value); setPage(1); }} className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-emerald-500" />
          <button onClick={() => { setSearch(""); setStatus(""); setPage(1); setDate(new Date().toISOString().slice(0, 10)); }} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50">Reset</button>
        </div>
      </div>

      {error && <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>}

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div>
            <h2 className="font-semibold text-slate-900">Queue Entries</h2>
            <p className="mt-0.5 text-xs text-slate-500">{total} records found</p>
          </div>
          <button onClick={load} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50">Refresh</button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[950px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-3 font-semibold">Token</th>
                <th className="px-5 py-3 font-semibold">Patient</th>
                <th className="px-5 py-3 font-semibold">Doctor</th>
                <th className="px-5 py-3 font-semibold">Department</th>
                <th className="px-5 py-3 font-semibold">Priority</th>
                <th className="px-5 py-3 font-semibold">Status</th>
                <th className="px-5 py-3 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr><td colSpan={7} className="px-5 py-12 text-center text-slate-500">Loading patient queue...</td></tr>
              ) : items.length === 0 ? (
                <tr><td colSpan={7} className="px-5 py-12 text-center text-slate-500">No queue entries found for this date.</td></tr>
              ) : items.map((item) => (
                <tr key={item._id} className="hover:bg-slate-50/70">
                  <td className="px-5 py-4"><span className="inline-flex min-w-12 justify-center rounded-lg bg-slate-100 px-2.5 py-1.5 font-bold text-slate-800">#{item.tokenNumber}</span></td>
                  <td className="px-5 py-4">
                    <p className="font-semibold text-slate-900">{personName(item.patientId)}</p>
                    <p className="mt-0.5 text-xs text-slate-500">{(item.patientId as any)?.uhid || "No UHID"}</p>
                  </td>
                  <td className="px-5 py-4 text-slate-700">{personName(item.doctorId as any)}</td>
                  <td className="px-5 py-4 text-slate-700">{item.departmentName}</td>
                  <td className="px-5 py-4">
                    <span className={`text-xs font-semibold ${item.priority === "EMERGENCY" ? "text-rose-700" : item.priority === "URGENT" ? "text-amber-700" : "text-slate-600"}`}>{pretty(item.priority)}</span>
                  </td>
                  <td className="px-5 py-4"><span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${statusStyles[item.status]}`}>{pretty(item.status)}</span></td>
                  <td className="px-5 py-4">
                    <div className="flex justify-end gap-2">
                      <Link href={`/dashboard/hospital/opd/queue/${item._id}`} className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50">View / Edit</Link>
                      <button onClick={() => handleDelete(item._id)} className="rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50">Delete</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="flex items-center justify-between border-t border-slate-100 px-5 py-4">
          <p className="text-xs text-slate-500">Page {page} of {pages}</p>
          <div className="flex gap-2">
            <button disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 disabled:opacity-40">Previous</button>
            <button disabled={page >= pages} onClick={() => setPage((p) => p + 1)} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 disabled:opacity-40">Next</button>
          </div>
        </div>
      </div>
    </div>
  );
}
