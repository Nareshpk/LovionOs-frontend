"use client";

import { useCallback, useEffect, useState } from "react";
import HospitalUserForm from "@/components/hospital/hospitalUserForm";
import {
  deactivateHospitalUser, getHospitalUsers, resetHospitalUserPassword,
  type HospitalUser, type HospitalUserRole, type HospitalUserStatus,
} from "@/lib/hospital-user-api";

const roleLabels: Record<HospitalUserRole, string> = {
  HOSPITAL_ADMIN: "Hospital Admin", DOCTOR: "Doctor", NURSE: "Nurse",
  RECEPTIONIST: "Receptionist", PHARMACIST: "Pharmacist",
  LAB_TECHNICIAN: "Lab Technician", BILLING_STAFF: "Billing Staff",
  HR_MANAGER: "HR Manager", ACCOUNTANT: "Accountant", STAFF: "Staff",
};
const statusStyles: Record<HospitalUserStatus, string> = {
  ACTIVE: "bg-emerald-50 text-emerald-700",
  INACTIVE: "bg-slate-100 text-slate-600",
  LOCKED: "bg-rose-50 text-rose-700",
};

export default function HospitalUsersPage() {
  const [users, setUsers] = useState<HospitalUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [role, setRole] = useState<HospitalUserRole | "">("");
  const [status, setStatus] = useState<HospitalUserStatus | "">("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [formOpen, setFormOpen] = useState(false);
  const [selected, setSelected] = useState<HospitalUser | null>(null);
  const [passwordUser, setPasswordUser] = useState<HospitalUser | null>(null);
  const [newPassword, setNewPassword] = useState("");
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [passwordError, setPasswordError] = useState("");

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const result = await getHospitalUsers({ page, limit: 10, search, role, status });
      setUsers(result.users || []);
      setTotal(result.pagination?.total ?? result.users?.length ?? 0);
      setTotalPages(result.pagination?.totalPages || 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load users");
    } finally {
      setLoading(false);
    }
  }, [page, search, role, status]);

  useEffect(() => { loadUsers(); }, [loadUsers]);

  async function deactivate(user: HospitalUser) {
    if (!window.confirm(`Deactivate login for ${user.firstName} ${user.lastName}?`)) return;
    try {
      await deactivateHospitalUser(user._id);
      await loadUsers();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to deactivate user");
    }
  }

  async function submitPassword(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!passwordUser) return;
    setPasswordLoading(true);
    setPasswordError("");
    try {
      await resetHospitalUserPassword(passwordUser._id, newPassword);
      setPasswordUser(null);
      setNewPassword("");
      window.alert("Password reset successfully.");
    } catch (err) {
      setPasswordError(err instanceof Error ? err.message : "Unable to reset password");
    } finally {
      setPasswordLoading(false);
    }
  }

  const activeCount = users.filter((user) => user.status === "ACTIVE").length;

  return (
    <main className="min-h-screen bg-slate-50/70 p-4 md:p-7">
      <div className="mx-auto max-w-7xl">
        <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-600">Administration</p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 md:text-3xl">User Management</h1>
            <p className="mt-1 text-sm text-slate-500">Manage hospital login accounts, roles and profile assignments.</p>
          </div>
          <button onClick={() => { setSelected(null); setFormOpen(true); }} className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700"><span className="text-lg leading-none">+</span> Create User</button>
        </div>

        <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Stat title="Total Users" value={total} hint="Matching accounts" />
          <Stat title="Active on This Page" value={activeCount} hint="Can sign in, subject to auth rules" />
          <Stat title="Inactive / Locked" value={users.length - activeCount} hint="On current page" />
        </div>

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col gap-3 border-b border-slate-100 p-4 md:flex-row md:items-center">
            <div className="relative min-w-0 flex-1">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">⌕</span>
              <input value={search} onChange={(e) => { setPage(1); setSearch(e.target.value); }} placeholder="Search name, email or phone..." className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-50" />
            </div>
            <select value={role} onChange={(e) => { setPage(1); setRole(e.target.value as HospitalUserRole | ""); }} className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-emerald-500"><option value="">All Roles</option>{Object.entries(roleLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select>
            <select value={status} onChange={(e) => { setPage(1); setStatus(e.target.value as HospitalUserStatus | ""); }} className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-emerald-500"><option value="">All Status</option><option value="ACTIVE">Active</option><option value="INACTIVE">Inactive</option><option value="LOCKED">Locked</option></select>
            <button onClick={() => { setSearch(""); setRole(""); setStatus(""); setPage(1); }} className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50">Clear</button>
          </div>

          {error && <div className="m-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>}

          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left">
              <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500"><tr>
                <th className="px-5 py-3.5 font-semibold">User</th>
                <th className="px-5 py-3.5 font-semibold">Role</th>
                <th className="px-5 py-3.5 font-semibold">Department</th>
                <th className="px-5 py-3.5 font-semibold">Linked Profile</th>
                <th className="px-5 py-3.5 font-semibold">Last Login</th>
                <th className="px-5 py-3.5 font-semibold">Status</th>
                <th className="px-5 py-3.5 text-right font-semibold">Actions</th>
              </tr></thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? <tr><td colSpan={7} className="px-5 py-14 text-center text-sm text-slate-500">Loading users...</td></tr>
                : users.length === 0 ? <tr><td colSpan={7} className="px-5 py-14 text-center"><div className="text-sm font-semibold text-slate-700">No users found</div><p className="mt-1 text-xs text-slate-400">Create a user or change your filters.</p></td></tr>
                : users.map((user) => (
                  <tr key={user._id} className="transition hover:bg-slate-50/80">
                    <td className="px-5 py-4"><div className="flex items-center gap-3"><div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-sm font-bold text-emerald-700">{user.firstName?.[0]}{user.lastName?.[0]}</div><div><div className="font-semibold text-slate-800">{user.firstName} {user.lastName}</div><div className="mt-0.5 text-xs text-slate-500">{user.email}</div></div></div></td>
                    <td className="px-5 py-4"><span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">{roleLabels[user.role] || user.role}</span></td>
                    <td className="px-5 py-4 text-sm text-slate-600">{typeof user.departmentId === "object" ? user.departmentId?.departmentName : "—"}</td>
                    <td className="px-5 py-4"><div className="text-sm text-slate-700">{user.linkedProfileType === "NONE" ? "—" : user.linkedProfileType}</div><div className="mt-0.5 max-w-36 truncate text-xs text-slate-400">{user.linkedProfileId || ""}</div></td>
                    <td className="px-5 py-4 text-sm text-slate-600">{user.lastLoginAt ? new Date(user.lastLoginAt).toLocaleString("en-IN") : "Never"}</td>
                    <td className="px-5 py-4"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${statusStyles[user.status]}`}>{user.status}</span></td>
                    <td className="px-5 py-4"><div className="flex justify-end gap-1.5"><button onClick={() => { setSelected(user); setFormOpen(true); }} className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-50">Edit</button><button onClick={() => { setPasswordUser(user); setNewPassword(""); setPasswordError(""); }} className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-50">Reset Password</button><button onClick={() => deactivate(user)} disabled={user.status === "INACTIVE"} className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 disabled:opacity-40">Deactivate</button></div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex flex-col gap-3 border-t border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-slate-500">Showing {users.length} records · {total} total</p>
            <div className="flex items-center gap-2"><button disabled={page <= 1 || loading} onClick={() => setPage((p) => p - 1)} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 disabled:opacity-40">Previous</button><span className="min-w-20 text-center text-xs font-medium text-slate-500">Page {page} of {totalPages}</span><button disabled={page >= totalPages || loading} onClick={() => setPage((p) => p + 1)} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 disabled:opacity-40">Next</button></div>
          </div>
        </section>
      </div>

      {formOpen && <HospitalUserForm user={selected} onClose={() => setFormOpen(false)} onSaved={() => { setFormOpen(false); loadUsers(); }} />}
      {passwordUser && <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/40 p-4 backdrop-blur-sm"><form onSubmit={submitPassword} className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"><h2 className="text-lg font-bold text-slate-900">Reset Password</h2><p className="mt-1 text-sm text-slate-500">Set a new password for {passwordUser.email}</p>{passwordError && <div className="mt-4 rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700">{passwordError}</div>}<label className="mt-5 block"><span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">New Password</span><input required minLength={8} type="password" autoComplete="new-password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-50" placeholder="Minimum 8 characters" /></label><div className="mt-6 flex justify-end gap-2"><button type="button" onClick={() => setPasswordUser(null)} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600">Cancel</button><button disabled={passwordLoading} type="submit" className="rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60">{passwordLoading ? "Updating..." : "Update Password"}</button></div></form></div>}
    </main>
  );
}

function Stat({ title, value, hint }: { title: string; value: number; hint: string }) {
  return <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><p className="text-xs font-semibold uppercase tracking-wider text-slate-500">{title}</p><div className="mt-2 text-3xl font-bold tracking-tight text-slate-900">{value}</div><p className="mt-1 text-xs text-slate-400">{hint}</p></div>;
}
