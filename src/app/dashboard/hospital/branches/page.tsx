"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import {
  Plus, Search, RefreshCw, Building2, BedDouble, UserRound,
  Eye, Pencil, Trash2, X, Phone, Mail, MapPin, FileText,
  AlertCircle, ChevronLeft, ChevronRight,
} from "lucide-react";
import BranchForm from "@/components/hospital/branchForm";
import {
  getBranches, createBranch, updateBranch, deleteBranch,
  type HospitalBranch, type HospitalBranchInput,
  type BranchFilters, type BranchStatus, type BranchPagination,
} from "@/lib/hospital-branch-api";

const initialPagination: BranchPagination = {
  total: 0, page: 1, limit: 10, totalPages: 0,
};

export default function HospitalBranchesPage() {
  const [branches, setBranches] = useState<HospitalBranch[]>([]);
  const [pagination, setPagination] = useState<BranchPagination>(initialPagination);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<"" | BranchStatus>("");
  const [page, setPage] = useState(1);
  const [showForm, setShowForm] = useState(false);
  const [selectedBranch, setSelectedBranch] = useState<HospitalBranch | null>(null);
  const [viewBranch, setViewBranch] = useState<HospitalBranch | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<HospitalBranch | null>(null);

  const fetchBranches = useCallback(async (showLoader = true) => {
    if (showLoader) setLoading(true);
    setError("");
    try {
      const filters: BranchFilters = {
        page, limit: 10, search: search.trim() || undefined,
        status: status || undefined,
      };
      const result = await getBranches(filters);
      setBranches(result.branches);
      setPagination(result.pagination);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load branches");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [page, search, status]);

  useEffect(() => { void fetchBranches(); }, [fetchBranches]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchBranches(false);
  };

  const handleCreate = () => {
    setSelectedBranch(null);
    setShowForm(true);
    setError("");
    setSuccess("");
  };

  const handleEdit = (branch: HospitalBranch) => {
    setSelectedBranch(branch);
    setShowForm(true);
    setError("");
    setSuccess("");
  };

  const handleSubmit = async (payload: HospitalBranchInput) => {
    setError("");
    setSuccess("");
    if (selectedBranch) {
      await updateBranch(selectedBranch._id, payload);
      setSuccess("Branch updated successfully");
    } else {
      await createBranch(payload);
      setSuccess("Branch created successfully");
    }
    setShowForm(false);
    setSelectedBranch(null);
    if (page !== 1) setPage(1);
    else await fetchBranches(false);
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      setDeleting(true);
      setError("");
      await deleteBranch(deleteTarget._id);
      setDeleteTarget(null);
      setSuccess("Branch deleted successfully");
      await fetchBranches(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to delete branch");
    } finally {
      setDeleting(false);
    }
  };

  const activeCount = branches.filter((item) => item.status === "active").length;
  const inactiveCount = branches.filter((item) => item.status === "inactive").length;
  const totalBeds = branches.reduce((sum, item) => sum + Number(item.totalBeds || 0), 0);

  return (
    <>
      <div className="space-y-6 p-4 sm:p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="flex items-center gap-2 text-sm text-slate-500">
              <span>Dashboard</span><span>/</span><span>Hospital Management</span>
              <span>/</span><span className="font-medium text-emerald-600">Branches</span>
            </div>
            <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">Hospital Branches</h1>
            <p className="mt-1 text-sm text-slate-500">Manage hospital branches, contact details and bed capacity.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={handleRefresh} disabled={refreshing} className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 shadow-sm transition hover:bg-slate-50 disabled:opacity-50">
              <RefreshCw size={16} className={refreshing ? "animate-spin" : ""} />Refresh
            </button>
            <button type="button" onClick={handleCreate} className="flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700">
              <Plus size={17} />Add Branch
            </button>
          </div>
        </div>

        {error && (
          <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <AlertCircle size={18} className="mt-0.5 shrink-0" /><p>{error}</p>
            <button type="button" onClick={() => setError("")} className="ml-auto"><X size={17} /></button>
          </div>
        )}
        {success && (
          <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-700">
            <span>{success}</span><button type="button" onClick={() => setSuccess("")}><X size={17} /></button>
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard title="Total Branches" value={pagination.total.toLocaleString("en-IN")} subtitle="Matching branch records" icon={<Building2 size={20} />} color="blue" />
          <StatCard title="Active Branches" value={String(activeCount)} subtitle="On current page" icon={<Building2 size={20} />} color="emerald" />
          <StatCard title="Inactive Branches" value={String(inactiveCount)} subtitle="On current page" icon={<Building2 size={20} />} color="orange" />
          <StatCard title="Total Bed Capacity" value={totalBeds.toLocaleString("en-IN")} subtitle="On current page" icon={<BedDouble size={20} />} color="violet" />
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-[1fr_200px]">
            <div className="relative">
              <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Search branch name, code, phone or city..." className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-4 text-sm outline-none transition focus:border-emerald-500 focus:bg-white" />
            </div>
            <select value={status} onChange={(e) => { setStatus(e.target.value as "" | BranchStatus); setPage(1); }} className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm outline-none transition focus:border-emerald-500">
              <option value="">All Branches</option><option value="active">Active</option><option value="inactive">Inactive</option>
            </select>
          </div>
        </div>

        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-5">
            <div><h2 className="text-lg font-bold text-slate-900">Branch List</h2><p className="mt-1 text-sm text-slate-500">{pagination.total} branch records</p></div>
            <span className="rounded-lg bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700">{branches.length} displayed</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[950px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-4">Branch</th><th className="px-5 py-4">Contact</th>
                  <th className="px-5 py-4">Location</th><th className="px-5 py-4">Beds</th>
                  <th className="px-5 py-4">Status</th><th className="px-5 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr><td colSpan={6} className="px-5 py-14 text-center text-slate-500"><RefreshCw size={22} className="mx-auto animate-spin text-emerald-600" /><p className="mt-3">Loading branches...</p></td></tr>
                ) : branches.length === 0 ? (
                  <tr><td colSpan={6} className="px-5 py-16 text-center"><Building2 size={40} className="mx-auto text-slate-300" /><p className="mt-3 font-semibold text-slate-700">No branches found</p><p className="mt-1 text-sm text-slate-400">Add your first hospital branch to get started.</p><button type="button" onClick={handleCreate} className="mt-4 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"><Plus size={16} />Add Branch</button></td></tr>
                ) : branches.map((branch) => (
                  <tr key={branch._id} className="transition hover:bg-slate-50/70">
                    <td className="px-5 py-4"><div className="flex items-center gap-3"><div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 font-bold text-emerald-700"><Building2 size={18} /></div><div><p className="font-semibold text-slate-900">{branch.branchName}</p><p className="mt-1 text-xs text-slate-400">{branch.branchCode} {branch.registrationNumber ? `• ${branch.registrationNumber}` : ""}</p></div></div></td>
                    <td className="px-5 py-4"><p className="flex items-center gap-2 font-medium text-slate-700"><Phone size={14} className="text-slate-400" />{branch.phone}</p><p className="mt-1 flex items-center gap-2 text-xs text-slate-400"><Mail size={13} />{branch.email || "No email"}</p></td>
                    <td className="px-5 py-4"><p className="flex items-center gap-2 text-slate-600"><MapPin size={14} className="shrink-0 text-slate-400" />{branch.city || "-"}</p><p className="mt-1 pl-5 text-xs text-slate-400">{branch.state || ""}</p></td>
                    <td className="px-5 py-4 font-semibold text-slate-800">{Number(branch.totalBeds || 0).toLocaleString("en-IN")}</td>
                    <td className="px-5 py-4"><StatusBadge status={branch.status} /></td>
                    <td className="px-5 py-4"><div className="flex justify-end gap-1">
                      <ActionButton title="View branch" onClick={() => setViewBranch(branch)}><Eye size={17} /></ActionButton>
                      <ActionButton title="Edit branch" onClick={() => handleEdit(branch)}><Pencil size={16} /></ActionButton>
                      <ActionButton title="Delete branch" onClick={() => setDeleteTarget(branch)} danger><Trash2 size={16} /></ActionButton>
                    </div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-5 py-4">
            <p className="text-sm text-slate-500">Page {pagination.page} of {pagination.totalPages || 1}<span className="ml-2 text-slate-400">({pagination.total} records)</span></p>
            <div className="flex items-center gap-2">
              <button type="button" disabled={page <= 1 || loading} onClick={() => setPage((current) => current - 1)} className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"><ChevronLeft size={15} className="inline" /> Previous</button>
              <button type="button" disabled={page >= pagination.totalPages || loading || pagination.totalPages === 0} onClick={() => setPage((current) => current + 1)} className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40">Next <ChevronRight size={15} className="inline" /></button>
            </div>
          </div>
        </div>
      </div>

      {showForm && <BranchForm branch={selectedBranch} onClose={() => { setShowForm(false); setSelectedBranch(null); }} onSubmit={handleSubmit} />}
      {viewBranch && <BranchDetails branch={viewBranch} onClose={() => setViewBranch(null)} onEdit={() => { setViewBranch(null); handleEdit(viewBranch); }} />}
      {deleteTarget && <DeleteConfirmation branch={deleteTarget} deleting={deleting} onClose={() => setDeleteTarget(null)} onConfirm={handleDelete} />}
    </>
  );
}

function StatCard({ title, value, subtitle, icon, color }: {
  title: string; value: string; subtitle: string; icon: ReactNode;
  color: "blue" | "emerald" | "orange" | "violet";
}) {
  const colors = {
    blue: "bg-blue-50 text-blue-600",
    emerald: "bg-emerald-50 text-emerald-600",
    orange: "bg-orange-50 text-orange-600",
    violet: "bg-violet-50 text-violet-600",
  };
  return <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex items-center justify-between gap-3"><p className="text-sm font-medium text-slate-500">{title}</p><div className={`rounded-xl p-2.5 ${colors[color]}`}>{icon}</div></div><p className="mt-4 text-2xl font-bold tracking-tight text-slate-900">{value}</p><p className="mt-1 text-xs text-slate-400">{subtitle}</p></div>;
}

function StatusBadge({ status }: { status: BranchStatus }) {
  return <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold capitalize ${status === "active" ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"}`}>{status}</span>;
}

function ActionButton({ children, title, onClick, danger = false }: {
  children: ReactNode; title: string; onClick: () => void; danger?: boolean;
}) {
  return <button type="button" title={title} onClick={onClick} className={`rounded-lg p-2 transition ${danger ? "text-slate-400 hover:bg-red-50 hover:text-red-600" : "text-slate-500 hover:bg-emerald-50 hover:text-emerald-600"}`}>{children}</button>;
}

function DetailItem({ label, value, icon }: { label: string; value?: string; icon: ReactNode }) {
  return <div className="rounded-xl border border-slate-100 p-3"><div className="flex items-center gap-2 text-xs font-medium text-slate-400">{icon}{label}</div><p className="mt-2 break-words text-sm font-semibold text-slate-800">{value || "-"}</p></div>;
}

function BranchDetails({ branch, onClose, onEdit }: {
  branch: HospitalBranch; onClose: () => void; onEdit: () => void;
}) {
  return <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-3 backdrop-blur-sm"><div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
    <div className="flex items-center justify-between border-b border-slate-100 p-5"><div><h2 className="text-lg font-bold text-slate-900">Branch Details</h2><p className="mt-1 text-xs text-slate-500">Branch profile and operational information</p></div><button type="button" onClick={onClose} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"><X size={20} /></button></div>
    <div className="space-y-5 p-5"><div className="flex flex-wrap items-center gap-4 rounded-xl bg-slate-50 p-4"><div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700"><Building2 size={24} /></div><div className="min-w-0 flex-1"><h3 className="text-lg font-bold text-slate-900">{branch.branchName}</h3><p className="mt-1 text-sm text-slate-500">{branch.branchCode}</p></div><StatusBadge status={branch.status} /></div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <DetailItem label="Branch Code" value={branch.branchCode} icon={<Building2 size={16} />} />
        <DetailItem label="Registration Number" value={branch.registrationNumber} icon={<FileText size={16} />} />
        <DetailItem label="Contact Person" value={branch.contactPerson} icon={<UserRound size={16} />} />
        <DetailItem label="Phone" value={branch.phone} icon={<Phone size={16} />} />
        <DetailItem label="Alternate Phone" value={branch.alternatePhone} icon={<Phone size={16} />} />
        <DetailItem label="Email" value={branch.email} icon={<Mail size={16} />} />
        <DetailItem label="City" value={branch.city} icon={<MapPin size={16} />} />
        <DetailItem label="State" value={branch.state} icon={<MapPin size={16} />} />
        <DetailItem label="Pincode" value={branch.pincode} icon={<MapPin size={16} />} />
        <DetailItem label="Total Beds" value={String(branch.totalBeds ?? 0)} icon={<BedDouble size={16} />} />
      </div>
      <div className="rounded-xl border border-slate-100 p-4"><p className="text-xs font-semibold uppercase text-slate-400">Address</p><p className="mt-2 text-sm leading-6 text-slate-700">{[branch.address, branch.city, branch.state, branch.country, branch.pincode].filter(Boolean).join(", ") || "No address available"}</p></div>
    </div>
    <div className="flex justify-end gap-3 border-t border-slate-100 p-4"><button type="button" onClick={onClose} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50">Close</button><button type="button" onClick={onEdit} className="flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"><Pencil size={15} />Edit Branch</button></div>
  </div></div>;
}

function DeleteConfirmation({ branch, deleting, onClose, onConfirm }: {
  branch: HospitalBranch; deleting: boolean; onClose: () => void; onConfirm: () => void;
}) {
  return <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm"><div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"><div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-600"><Trash2 size={22} /></div><h2 className="mt-4 text-center text-lg font-bold text-slate-900">Delete Branch?</h2><p className="mt-2 text-center text-sm leading-6 text-slate-500">Are you sure you want to delete <span className="font-semibold text-slate-800">{branch.branchName}</span>? This action cannot be undone.</p><div className="mt-6 flex gap-3"><button type="button" onClick={onClose} disabled={deleting} className="flex-1 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50">Cancel</button><button type="button" onClick={onConfirm} disabled={deleting} className="flex-1 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50">{deleting ? "Deleting..." : "Delete Branch"}</button></div></div></div>;
}
