"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import WardForm from "@/components/hospital/wardForm";
import {
  Ward, WardPayload, WardType, WardStatus, getWards,
  createWard, updateWard, deactivateWard,
} from "@/lib/hospital-ward-api";

const typeLabels: Record<WardType, string> = {
  GENERAL: "General", PRIVATE: "Private", SEMI_PRIVATE: "Semi Private",
  ICU: "ICU", NICU: "NICU", PICU: "PICU", EMERGENCY: "Emergency",
  MATERNITY: "Maternity", ISOLATION: "Isolation", SPECIALITY: "Speciality",
};
const inputClass = "rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-700 outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10";
const departmentName = (value: Ward["departmentId"]) =>
  value && typeof value === "object" ? value.departmentName : "—";

export default function HospitalWardsPage() {
  const [wards, setWards] = useState<Ward[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [wardType, setWardType] = useState<WardType | "">("");
  const [status, setStatus] = useState<WardStatus | "">("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [modal, setModal] = useState<"create" | "edit" | "details" | null>(null);
  const [selected, setSelected] = useState<Ward | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const result = await getWards({ page, limit: 10, search, wardType, status });
      setWards(result.wards || []);
      setTotal(result.pagination?.total ?? result.wards?.length ?? 0);
      setTotalPages(result.pagination?.totalPages ?? 1);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to load wards.");
    } finally {
      setLoading(false);
    }
  }, [page, search, wardType, status]);

  useEffect(() => { void load(); }, [load]);

  const pageStats = useMemo(() => ({
    active: wards.filter((ward) => ward.status === "ACTIVE").length,
    inactive: wards.filter((ward) => ward.status === "INACTIVE").length,
    beds: wards.reduce((sum, ward) => sum + (ward.totalBeds || 0), 0),
    icu: wards.filter((ward) => ["ICU", "NICU", "PICU"].includes(ward.wardType)).length,
  }), [wards]);

  async function saveWard(payload: WardPayload) {
    setSubmitting(true);
    try {
      if (modal === "edit" && selected) await updateWard(selected._id, payload);
      else await createWard(payload);
      setModal(null);
      setSelected(null);
      setNotice(modal === "edit" ? "Ward updated successfully." : "Ward created successfully.");
      await load();
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDeactivate(ward: Ward) {
    if (!window.confirm(`Deactivate "${ward.wardName}"?`)) return;
    try {
      await deactivateWard(ward._id);
      setNotice("Ward deactivated successfully.");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to deactivate ward.");
    }
  }

  function openModal(kind: "create" | "edit" | "details", ward?: Ward) {
    setSelected(ward || null);
    setModal(kind);
  }

  return (
    <div className="min-h-screen space-y-6 bg-slate-50/70 p-4 sm:p-6 lg:p-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="mb-1 flex items-center gap-2 text-sm font-medium text-emerald-700"><span className="h-2 w-2 rounded-full bg-emerald-500" /> Hospital Management</div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Wards</h1>
          <p className="mt-1 text-sm text-slate-500">Manage hospital wards, departments and bed capacity.</p>
        </div>
        <button onClick={() => openModal("create")} className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700">
          <span className="text-lg leading-none">＋</span> Add New Ward
        </button>
      </div>

      {notice && <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"><span>{notice}</span><button onClick={() => setNotice("")} aria-label="Dismiss">×</button></div>}
      {error && <div className="flex items-center justify-between rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"><span>{error}</span><button onClick={() => setError("")} aria-label="Dismiss">×</button></div>}

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {[
          { label: "Total Wards", value: wards.length, sub: "On this page", icon: "▦" },
          { label: "Active Wards", value: pageStats.active, sub: "On this page", icon: "✓" },
          { label: "Critical Care", value: pageStats.icu, sub: "ICU / NICU / PICU", icon: "✚" },
          { label: "Bed Capacity", value: pageStats.beds, sub: "Beds on this page", icon: "▤" },
        ].map((item) => <div key={item.label} className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:p-5">
          <div className="flex items-start justify-between"><p className="text-sm font-medium text-slate-500">{item.label}</p><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-lg text-emerald-700">{item.icon}</span></div>
          <p className="mt-3 text-2xl font-bold tabular-nums text-slate-900">{item.value}</p><p className="mt-1 text-xs text-slate-400">{item.sub}</p>
        </div>)}
      </div>

      <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div><h2 className="font-semibold text-slate-900">Ward Directory</h2><p className="mt-1 text-xs text-slate-500">{total} records found</p></div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            <input className={inputClass} placeholder="Search wards..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
            <select className={inputClass} value={wardType} onChange={(e) => { setWardType(e.target.value as WardType | ""); setPage(1); }}>
              <option value="">All ward types</option>{Object.entries(typeLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
            <select className={inputClass} value={status} onChange={(e) => { setStatus(e.target.value as WardStatus | ""); setPage(1); }}>
              <option value="">All statuses</option><option value="ACTIVE">Active</option><option value="INACTIVE">Inactive</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr>
              <th className="px-5 py-3.5 font-semibold">Ward</th><th className="px-5 py-3.5 font-semibold">Type</th><th className="px-5 py-3.5 font-semibold">Department</th><th className="px-5 py-3.5 font-semibold">Floor</th><th className="px-5 py-3.5 font-semibold">Beds</th><th className="px-5 py-3.5 font-semibold">Status</th><th className="px-5 py-3.5 text-right font-semibold">Actions</th>
            </tr></thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? <tr><td colSpan={7} className="px-5 py-14 text-center text-slate-500">Loading wards...</td></tr>
              : wards.length === 0 ? <tr><td colSpan={7} className="px-5 py-14 text-center"><div className="text-3xl">▦</div><p className="mt-2 font-medium text-slate-700">No wards found</p><p className="mt-1 text-xs text-slate-400">Create a ward or change your filters.</p></td></tr>
              : wards.map((ward) => <tr key={ward._id} className="transition hover:bg-slate-50/70">
                <td className="px-5 py-4"><div className="font-semibold text-slate-800">{ward.wardName}</div><div className="mt-1 text-xs text-slate-400">{ward.wardCode}</div></td>
                <td className="px-5 py-4"><span className="rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-medium text-slate-600">{typeLabels[ward.wardType]}</span></td>
                <td className="px-5 py-4 text-slate-600">{departmentName(ward.departmentId)}</td>
                <td className="px-5 py-4 text-slate-600">{ward.floor}</td>
                <td className="px-5 py-4 font-semibold tabular-nums text-slate-800">{ward.totalBeds}</td>
                <td className="px-5 py-4"><span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${ward.status === "ACTIVE" ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"}`}><span className={`h-1.5 w-1.5 rounded-full ${ward.status === "ACTIVE" ? "bg-emerald-500" : "bg-slate-400"}`} />{ward.status}</span></td>
                <td className="px-5 py-4"><div className="flex justify-end gap-2">
                  <button onClick={() => openModal("details", ward)} className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50">View</button>
                  <button onClick={() => openModal("edit", ward)} className="rounded-lg border border-emerald-200 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-50">Edit</button>
                  {ward.status === "ACTIVE" && <button onClick={() => void handleDeactivate(ward)} className="rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50">Deactivate</button>}
                </div></td>
              </tr>)}
            </tbody>
          </table>
        </div>
        <div className="flex flex-col gap-3 border-t border-slate-100 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <p className="text-xs text-slate-500">Page {page} of {Math.max(1, totalPages)} · {total} total wards</p>
          <div className="flex gap-2"><button disabled={page <= 1 || loading} onClick={() => setPage((p) => p - 1)} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 disabled:opacity-40">Previous</button><button disabled={page >= totalPages || loading} onClick={() => setPage((p) => p + 1)} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 disabled:opacity-40">Next</button></div>
        </div>
      </section>

      {modal && <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-3 backdrop-blur-[2px]" onMouseDown={(e) => { if (e.target === e.currentTarget) setModal(null); }}>
        <div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
          <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white px-5 py-4 sm:px-6">
            <div><h3 className="font-semibold text-slate-900">{modal === "create" ? "Create New Ward" : modal === "edit" ? "Edit Ward" : "Ward Details"}</h3><p className="mt-1 text-xs text-slate-500">{modal === "details" ? "Ward information" : "Enter the ward information below."}</p></div>
            <button onClick={() => setModal(null)} className="rounded-lg p-2 text-xl text-slate-400 hover:bg-slate-100" aria-label="Close">×</button>
          </div>
          <div className="p-5 sm:p-6">
            {modal === "details" && selected ? <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {[
                ["Ward Name", selected.wardName], ["Ward Code", selected.wardCode],
                ["Ward Type", typeLabels[selected.wardType]], ["Department", departmentName(selected.departmentId)],
                ["Floor", selected.floor], ["Total Beds", String(selected.totalBeds)],
                ["Nurse In Charge", selected.nurseInCharge || "—"], ["Phone", selected.phone || "—"],
                ["Status", selected.status], ["Description", selected.description || "—"],
              ].map(([label, value]) => <div key={label} className="rounded-xl bg-slate-50 p-4"><p className="text-xs font-medium uppercase tracking-wide text-slate-400">{label}</p><p className="mt-1 text-sm font-semibold text-slate-800">{value}</p></div>)}
              <div className="flex justify-end sm:col-span-2"><button onClick={() => setModal(null)} className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700">Close</button></div>
            </div> : <WardForm initialData={modal === "edit" ? selected : null} onSubmit={saveWard} onCancel={() => setModal(null)} submitting={submitting} />}
          </div>
        </div>
      </div>}
    </div>
  );
}
