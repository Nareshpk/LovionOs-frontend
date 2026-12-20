"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import DepartmentForm from "@/components/hospital/departmentForm";
import {
  createDepartment,
  deleteDepartment,
  DepartmentInput,
  DepartmentStatus,
  DepartmentType,
  getDepartments,
  HospitalDepartment,
  updateDepartment,
} from "@/lib/hospital-department-api";

const typeLabels: Record<DepartmentType, string> = {
  CLINICAL: "Clinical",
  NON_CLINICAL: "Non Clinical",
  DIAGNOSTIC: "Diagnostic",
  ADMINISTRATIVE: "Administrative",
  SUPPORT: "Support",
};

function StatusBadge({ status }: { status: DepartmentStatus }) {
  const active = status === "ACTIVE";
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${
      active ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"
    }`}>
      <span className={`h-1.5 w-1.5 rounded-full ${active ? "bg-emerald-500" : "bg-slate-400"}`} />
      {active ? "Active" : "Inactive"}
    </span>
  );
}

function StatCard({ title, value, note, icon }: {
  title: string; value: number; note: string; icon: string;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-slate-500">{title}</p>
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-lg text-emerald-700">{icon}</span>
      </div>
      <p className="mt-3 text-2xl font-bold tracking-tight text-slate-900">{value}</p>
      <p className="mt-1 text-xs text-slate-500">{note}</p>
    </div>
  );
}

export default function HospitalDepartmentsPage() {
  const [departments, setDepartments] = useState<HospitalDepartment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<DepartmentStatus | "">("");
  const [departmentType, setDepartmentType] = useState<DepartmentType | "">("");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 10, totalPages: 1 });

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<HospitalDepartment | null>(null);
  const [viewing, setViewing] = useState<HospitalDepartment | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<HospitalDepartment | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const result = await getDepartments({
        page, limit: 10, search, status, departmentType,
      });
      setDepartments(result.departments || []);
      setPagination(result.pagination || { total: 0, page: 1, limit: 10, totalPages: 1 });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load departments.");
    } finally {
      setLoading(false);
    }
  }, [page, search, status, departmentType]);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 250);
    return () => window.clearTimeout(timer);
  }, [load]);

  const stats = useMemo(() => ({
    active: departments.filter((item) => item.status === "ACTIVE").length,
    inactive: departments.filter((item) => item.status === "INACTIVE").length,
    clinical: departments.filter((item) => item.departmentType === "CLINICAL").length,
  }), [departments]);

  const save = async (payload: DepartmentInput) => {
    if (editing) {
      await updateDepartment(editing._id, payload);
      setSuccess("Department updated successfully.");
    } else {
      await createDepartment(payload);
      setSuccess("Department created successfully.");
    }
    setFormOpen(false);
    setEditing(null);
    await load();
  };

  const deactivate = async () => {
    if (!deleteTarget) return;
    try {
      setDeleting(true);
      setError("");
      await deleteDepartment(deleteTarget._id);
      setDeleteTarget(null);
      setSuccess("Department deactivated successfully.");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to deactivate department.");
    } finally {
      setDeleting(false);
    }
  };

  const startEdit = (item: HospitalDepartment) => {
    setViewing(null);
    setEditing(item);
    setFormOpen(true);
  };

  return (
    <div className="min-h-full space-y-6 bg-slate-50/60 p-4 sm:p-6 lg:p-8">
      <div className="flex flex-wrap items-center gap-2 text-sm text-slate-500">
        <span>Dashboard</span><span className="text-slate-300">/</span>
        <span>Hospital</span><span className="text-slate-300">/</span>
        <span className="font-medium text-slate-800">Departments</span>
      </div>

      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Hospital Departments</h1>
          <p className="mt-1 text-sm text-slate-500">Manage departments, department heads and contact details.</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => void load()} className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50">
            ↻ Refresh
          </button>
          <button onClick={() => { setEditing(null); setFormOpen(true); }} className="rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700">
            + Add Department
          </button>
        </div>
      </div>

      {error && (
        <div className="flex justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <span>{error}</span><button onClick={() => setError("")}>✕</button>
        </div>
      )}
      {success && (
        <div className="flex justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          <span>{success}</span><button onClick={() => setSuccess("")}>✕</button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard title="Total Departments" value={pagination.total} note="All matching departments" icon="▦" />
        <StatCard title="Active on Page" value={stats.active} note="Active departments in this page" icon="✓" />
        <StatCard title="Inactive on Page" value={stats.inactive} note="Inactive departments in this page" icon="○" />
        <StatCard title="Clinical on Page" value={stats.clinical} note="Clinical departments in this page" icon="✚" />
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="font-semibold text-slate-900">Department Directory</h2>
            <p className="mt-1 text-xs text-slate-500">Search, filter and manage hospital departments.</p>
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 lg:w-[680px]">
            <input
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              placeholder="Search departments..."
              className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10"
            />
            <select value={departmentType} onChange={(e) => { setDepartmentType(e.target.value as DepartmentType | ""); setPage(1); }}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-emerald-500">
              <option value="">All Types</option>
              {Object.entries(typeLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
            <select value={status} onChange={(e) => { setStatus(e.target.value as DepartmentStatus | ""); setPage(1); }}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-emerald-500">
              <option value="">All Status</option><option value="ACTIVE">Active</option><option value="INACTIVE">Inactive</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[950px] text-left">
            <thead className="bg-slate-50">
              <tr className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                <th className="px-5 py-3.5">Department</th>
                <th className="px-5 py-3.5">Code</th>
                <th className="px-5 py-3.5">Type</th>
                <th className="px-5 py-3.5">Department Head</th>
                <th className="px-5 py-3.5">Contact</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr><td colSpan={7} className="px-5 py-14 text-center text-sm text-slate-500">Loading departments...</td></tr>
              ) : departments.length === 0 ? (
                <tr><td colSpan={7} className="px-5 py-14 text-center">
                  <div className="text-3xl text-slate-300">▦</div>
                  <p className="mt-2 font-semibold text-slate-800">No departments found</p>
                  <p className="mt-1 text-sm text-slate-500">Create a department or change your filters.</p>
                </td></tr>
              ) : departments.map((item) => (
                <tr key={item._id} className="transition hover:bg-slate-50/70">
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 font-bold text-emerald-700">{item.departmentName.slice(0, 1).toUpperCase()}</div>
                      <div><p className="font-semibold text-slate-800">{item.departmentName}</p><p className="mt-0.5 text-xs text-slate-500">{item.location || "Location not added"}</p></div>
                    </div>
                  </td>
                  <td className="px-5 py-4"><span className="rounded-lg bg-slate-100 px-2.5 py-1 font-mono text-xs font-semibold text-slate-700">{item.departmentCode}</span></td>
                  <td className="px-5 py-4 text-sm text-slate-600">{typeLabels[item.departmentType] || item.departmentType}</td>
                  <td className="px-5 py-4 text-sm text-slate-700">{item.headOfDepartment || "—"}</td>
                  <td className="px-5 py-4"><p className="text-sm text-slate-700">{item.phone || "—"}</p><p className="mt-0.5 text-xs text-slate-500">{item.email || ""}</p></td>
                  <td className="px-5 py-4"><StatusBadge status={item.status} /></td>
                  <td className="px-5 py-4">
                    <div className="flex justify-end gap-1">
                      <button title="View" onClick={() => setViewing(item)} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100">◉</button>
                      <button title="Edit" onClick={() => startEdit(item)} className="rounded-lg p-2 text-emerald-700 hover:bg-emerald-50">✎</button>
                      {item.status === "ACTIVE" && <button title="Deactivate" onClick={() => setDeleteTarget(item)} className="rounded-lg p-2 text-red-500 hover:bg-red-50">⌫</button>}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex flex-col gap-3 border-t border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-slate-500">
            Showing {departments.length ? (page - 1) * pagination.limit + 1 : 0}–{(page - 1) * pagination.limit + departments.length} of {pagination.total} departments
          </p>
          <div className="flex items-center gap-2">
            <button disabled={page <= 1 || loading} onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-600 hover:bg-slate-50 disabled:opacity-40">Previous</button>
            <span className="min-w-20 text-center text-sm text-slate-600">Page {page} of {Math.max(1, pagination.totalPages)}</span>
            <button disabled={page >= pagination.totalPages || loading} onClick={() => setPage((p) => p + 1)}
              className="rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-600 hover:bg-slate-50 disabled:opacity-40">Next</button>
          </div>
        </div>
      </div>

      <DepartmentForm
        open={formOpen}
        initialData={editing}
        onClose={() => { setFormOpen(false); setEditing(null); }}
        onSubmit={save}
      />

      {viewing && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-[2px]">
          <div className="w-full max-w-xl overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-5">
              <div><h2 className="font-semibold text-slate-900">Department Details</h2><p className="mt-1 text-sm text-slate-500">Department information</p></div>
              <button onClick={() => setViewing(null)} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100">✕</button>
            </div>
            <div className="grid grid-cols-1 gap-4 px-6 py-5 sm:grid-cols-2">
              {[
                ["Department Name", viewing.departmentName],
                ["Department Code", viewing.departmentCode],
                ["Department Type", typeLabels[viewing.departmentType]],
                ["Department Head", viewing.headOfDepartment || "—"],
                ["Phone", viewing.phone || "—"],
                ["Email", viewing.email || "—"],
                ["Location", viewing.location || "—"],
                ["Status", viewing.status],
                ["Description", viewing.description || "—"],
              ].map(([label, value]) => (
                <div key={label} className={label === "Description" ? "sm:col-span-2" : ""}>
                  <p className="text-xs font-medium uppercase tracking-wide text-slate-400">{label}</p>
                  <p className="mt-1 break-words text-sm font-medium text-slate-800">{value}</p>
                </div>
              ))}
            </div>
            <div className="flex justify-end gap-2 border-t border-slate-100 bg-slate-50/70 px-6 py-4">
              <button onClick={() => startEdit(viewing)} className="rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700">Edit Department</button>
              <button onClick={() => setViewing(null)} className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50">Close</button>
            </div>
          </div>
        </div>
      )}

      {deleteTarget && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-[2px]">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-red-50 text-xl font-bold text-red-600">!</div>
            <h2 className="mt-4 text-lg font-semibold text-slate-900">Deactivate Department?</h2>
            <p className="mt-2 text-sm leading-6 text-slate-500">
              Are you sure you want to deactivate <strong className="text-slate-800">{deleteTarget.departmentName}</strong>? The record will be retained and marked inactive.
            </p>
            <div className="mt-6 flex justify-end gap-2">
              <button disabled={deleting} onClick={() => setDeleteTarget(null)} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50">Cancel</button>
              <button disabled={deleting} onClick={() => void deactivate()} className="rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50">{deleting ? "Deactivating..." : "Deactivate"}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
