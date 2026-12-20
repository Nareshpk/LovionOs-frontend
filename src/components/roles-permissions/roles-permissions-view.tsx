"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import {
    Activity, ArrowLeft, ArrowRight, Building2, Check, CheckCheck,
    ChevronDown, ChevronRight, ClipboardList, Filter, KeyRound, Loader2,
    Pencil, Plus, RefreshCw, Search, ShieldCheck, Trash2, Users, X,
} from "lucide-react";
import { rolesPermissionsApi } from "@/lib/roles-permissions-api";
import type { Department, PermissionGroup, Role } from "@/lib/roles-permissions-api";

type RoleForm = {
    name: string;
    departmentId: string;
    description: string;
    status: "active" | "inactive";
};

const EMPTY_FORM: RoleForm = {
    name: "",
    departmentId: "",
    description: "",
    status: "active",
};

// These role names match the login-role categories available in the Staff form.
const STAFF_LOGIN_ROLE_OPTIONS = [
    { value: "DOCTOR", label: "Doctor" },
    { value: "NURSE", label: "Nurse" },
    { value: "PHARMACY", label: "Pharmacy" },
    { value: "LAB_TECHNICIAN", label: "Lab Technician" },
    { value: "RECEPTIONIST", label: "Receptionist" },
    { value: "BILLING", label: "Billing" },
    { value: "ACCOUNTANT", label: "Accountant" },
    { value: "STORE_MANAGER", label: "Store Manager" },
    { value: "HR_MANAGER", label: "HR Manager" },
    { value: "GENERAL_STAFF", label: "General Staff" },
] as const;

export default function RolesPermissionsView() {
    const [departments, setDepartments] = useState<Department[]>([]);
    const [roles, setRoles] = useState<Role[]>([]);
    const [groups, setGroups] = useState<PermissionGroup[]>([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [pageError, setPageError] = useState("");
    const [dialogError, setDialogError] = useState("");
    const [notice, setNotice] = useState("");
    const [search, setSearch] = useState("");
    const [departmentFilter, setDepartmentFilter] = useState("all");

    const [roleDialogOpen, setRoleDialogOpen] = useState(false);
    const [permissionDialogOpen, setPermissionDialogOpen] = useState(false);
    const [editingRole, setEditingRole] = useState<Role | null>(null);
    const [activeRole, setActiveRole] = useState<Role | null>(null);
    const [form, setForm] = useState<RoleForm>(EMPTY_FORM);
    const [selectedPermissions, setSelectedPermissions] = useState<string[]>([]);
    const [expandedGroups, setExpandedGroups] = useState<string[]>([]);

    const load = useCallback(async () => {
        setLoading(true);
        setPageError("");
        try {
            const [departmentRows, roleRows, permissionRows] = await Promise.all([
                rolesPermissionsApi.getDepartments(),
                rolesPermissionsApi.getRoles(),
                rolesPermissionsApi.getPermissions(),
            ]);
            setDepartments(departmentRows.filter((item) => item.status !== "inactive"));
            setRoles(roleRows);
            setGroups(permissionRows);
            setExpandedGroups(permissionRows.map((item) => item.key));
        } catch (error) {
            setPageError(error instanceof Error ? error.message : "Unable to load role data.");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        void load();
    }, [load]);

    const filteredRoles = useMemo(() => {
        const query = search.trim().toLowerCase();
        return roles.filter((role) => {
            const department = getDepartmentLabel(role.departmentId, departments);
            const matchesSearch =
                !query ||
                role.name.toLowerCase().includes(query) ||
                department.toLowerCase().includes(query) ||
                (role.description || "").toLowerCase().includes(query);
            const roleDepartmentId =
                typeof role.departmentId === "string" ? role.departmentId : role.departmentId?._id;
            const matchesDepartment =
                departmentFilter === "all" || roleDepartmentId === departmentFilter;
            return matchesSearch && matchesDepartment;
        });
    }, [roles, search, departmentFilter]);

    const rolesWithPermissions = roles.filter((role) => (role.permissions || []).length > 0).length;
    const totalPermissionCount = groups.reduce((total, group) => total + group.permissions.length, 0);

    function openCreateDialog() {
        setEditingRole(null);
        setForm(EMPTY_FORM);
        setDialogError("");
        setRoleDialogOpen(true);
    }

    function openEditDialog(role: Role) {
        setEditingRole(role);
        setForm({
            name: role.name,
            departmentId:
                typeof role.departmentId === "string" ? role.departmentId : role.departmentId._id,
            description: role.description || "",
            status: role.status,
        });
        setDialogError("");
        setRoleDialogOpen(true);
    }

    // Step 1: persist the role and its department first.
    async function handleSaveRole() {
        if (!form.name.trim()) {
            setDialogError("Please enter a role name.");
            return;
        }
        if (!form.departmentId) {
            setDialogError("Please select a department.");
            return;
        }

        setSaving(true);
        setDialogError("");
        try {
            if (editingRole) {
                const updated = await rolesPermissionsApi.updateRole(editingRole._id, {
                    ...form,
                    name: form.name.trim(),
                });
                setRoleDialogOpen(false);
                setNotice("Role details updated. Review its permissions below.");
                await load();
                setActiveRole(updated);
                setSelectedPermissions(updated.permissions || []);
                setPermissionDialogOpen(true);
            } else {
                const created = await rolesPermissionsApi.createRole({
                    ...form,
                    name: form.name.trim(),
                });
                setRoleDialogOpen(false);
                setNotice("Role and department saved. Now choose its permissions.");
                await load();
                setActiveRole(created);
                setSelectedPermissions([]);
                setPermissionDialogOpen(true);
            }
        } catch (error) {
            setDialogError(error instanceof Error ? error.message : "Unable to save role.");
        } finally {
            setSaving(false);
        }
    }

    // Step 2: persist permissions against the role created in step 1.
    async function handleSavePermissions() {
        if (!activeRole) return;
        setSaving(true);
        setDialogError("");
        try {
            await rolesPermissionsApi.savePermissions(activeRole._id, selectedPermissions);
            setPermissionDialogOpen(false);
            setActiveRole(null);
            setNotice(`Permissions saved successfully for ${activeRole.name}.`);
            await load();
        } catch (error) {
            setDialogError(error instanceof Error ? error.message : "Unable to save permissions.");
        } finally {
            setSaving(false);
        }
    }

    function togglePermission(permissionKey: string) {
        setSelectedPermissions((current) =>
            current.includes(permissionKey)
                ? current.filter((key) => key !== permissionKey)
                : [...current, permissionKey]
        );
    }

    function togglePermissionGroup(group: PermissionGroup) {
        const keys = group.permissions.map((permission) => permission.key);
        const allSelected = keys.every((key) => selectedPermissions.includes(key));
        setSelectedPermissions((current) =>
            allSelected
                ? current.filter((key) => !keys.includes(key))
                : [...new Set([...current, ...keys])]
        );
    }

    function selectAllPermissions() {
        setSelectedPermissions(groups.flatMap((group) => group.permissions.map((item) => item.key)));
    }

    function clearAllPermissions() {
        setSelectedPermissions([]);
    }

    async function handleDeleteRole(role: Role) {
        if (role.isSystem) return;
        const confirmed = window.confirm(
            `Delete "${role.name}"? This action cannot be undone.`
        );
        if (!confirmed) return;

        setPageError("");
        setNotice("");
        try {
            await rolesPermissionsApi.deleteRole(role._id);
            setNotice(`"${role.name}" was deleted.`);
            await load();
        } catch (error) {
            setPageError(error instanceof Error ? error.message : "Unable to delete role.");
        }
    }

    function openPermissionDialog(role: Role) {
        setActiveRole(role);
        setSelectedPermissions(role.permissions || []);
        setDialogError("");
        setPermissionDialogOpen(true);
    }

    return (
        <main className="min-h-screen bg-[#f5f7f8] px-4 py-6 md:px-7 md:py-8">
            <div className="mx-auto max-w-[1440px] space-y-6">
                <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
                    <div>
                        <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-emerald-100 bg-emerald-50 px-3 py-1 text-xs font-semibold uppercase tracking-[0.12em] text-emerald-700">
                            <ShieldCheck size={14} /> Administration
                        </div>
                        <h1 className="text-2xl font-bold tracking-tight text-slate-900 md:text-3xl">
                            Roles &amp; Permissions
                        </h1>
                        <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
                            Create a role under an existing department first. Then choose which PharmaOS
                            sidebar modules that role can access.
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={openCreateDialog}
                        className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 focus:outline-none focus:ring-4 focus:ring-emerald-100"
                    >
                        <Plus size={17} /> Create Role
                    </button>
                </div>

                {pageError && <Alert tone="error" message={pageError} onClose={() => setPageError("")} />}
                {notice && <Alert tone="success" message={notice} onClose={() => setNotice("")} />}

                <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <MetricCard icon={<Building2 size={19} />} label="Active Departments" value={departments.length} hint="Existing hospital departments" />
                    <MetricCard icon={<Users size={19} />} label="Total Roles" value={roles.length} hint="Saved role definitions" />
                    <MetricCard icon={<KeyRound size={19} />} label="Configured Roles" value={rolesWithPermissions} hint="Roles with at least one permission" />
                    <MetricCard icon={<ClipboardList size={19} />} label="Available Permissions" value={totalPermissionCount} hint="Across all sidebar modules" />
                </section>

                <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_2px_12px_rgba(15,23,42,0.04)]">
                    <div className="flex flex-col gap-4 border-b border-slate-100 p-5 xl:flex-row xl:items-center xl:justify-between">
                        <div>
                            <h2 className="text-base font-bold text-slate-900">Role Directory</h2>
                            <p className="mt-1 text-xs text-slate-500">
                                Each role is linked to one department in your existing Department module.
                            </p>
                        </div>
                        <div className="flex flex-col gap-2 sm:flex-row">
                            <div className="relative">
                                <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                                <input
                                    value={search}
                                    onChange={(event) => setSearch(event.target.value)}
                                    placeholder="Search role or department"
                                    className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:ring-3 focus:ring-emerald-50 sm:w-64"
                                />
                            </div>
                            <div className="relative">
                                <Filter className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={15} />
                                <select
                                    value={departmentFilter}
                                    onChange={(event) => setDepartmentFilter(event.target.value)}
                                    className="h-10 w-full appearance-none rounded-xl border border-slate-200 bg-white pl-9 pr-8 text-sm text-slate-700 outline-none focus:border-emerald-500 sm:w-52"
                                >
                                    <option value="all">All departments</option>
                                    {departments.map((department) => (
                                        <option key={department._id} value={department._id}>{department.name}</option>
                                    ))}
                                </select>
                            </div>
                            <button
                                type="button"
                                onClick={() => void load()}
                                disabled={loading}
                                className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-slate-200 px-3 text-sm font-medium text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
                            >
                                <RefreshCw size={15} className={loading ? "animate-spin" : ""} /> Refresh
                            </button>
                        </div>
                    </div>

                    {loading ? (
                        <div className="flex min-h-64 flex-col items-center justify-center gap-3 text-sm text-slate-500">
                            <Loader2 size={24} className="animate-spin text-emerald-600" />
                            Loading roles and departments...
                        </div>
                    ) : filteredRoles.length === 0 ? (
                        <div className="flex min-h-72 flex-col items-center justify-center px-5 text-center">
                            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
                                <ShieldCheck size={26} />
                            </div>
                            <h3 className="mt-4 text-base font-semibold text-slate-800">
                                {roles.length === 0 ? "No roles created yet" : "No matching roles"}
                            </h3>
                            <p className="mt-1 max-w-md text-sm text-slate-500">
                                {roles.length === 0
                                    ? "Create your first role and connect it to one of your existing departments."
                                    : "Try another search term or change the department filter."}
                            </p>
                            {roles.length === 0 && (
                                <button onClick={openCreateDialog} className="mt-4 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700">
                                    <Plus size={16} /> Create first role
                                </button>
                            )}
                        </div>
                    ) : (
                        <>
                            <div className="hidden overflow-x-auto md:block">
                                <table className="w-full min-w-[850px] text-left text-sm">
                                    <thead className="bg-slate-50/80 text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-500">
                                        <tr>
                                            <th className="px-6 py-4">Role details</th>
                                            <th className="px-6 py-4">Department</th>
                                            <th className="px-6 py-4">Permissions</th>
                                            <th className="px-6 py-4">Status</th>
                                            <th className="px-6 py-4 text-right">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {filteredRoles.map((role) => (
                                            <tr key={role._id} className="transition hover:bg-slate-50/70">
                                                <td className="px-6 py-4">
                                                    <div className="font-semibold text-slate-900">{role.name}</div>
                                                    <div className="mt-1 max-w-xs truncate text-xs text-slate-500">{role.description || "No description added"}</div>
                                                </td>
                                                <td className="px-6 py-4">
                                                    <span className="inline-flex items-center gap-1.5 rounded-lg border border-blue-100 bg-blue-50 px-2.5 py-1.5 text-xs font-medium text-blue-700">
                                                        <Building2 size={13} /> {getDepartmentLabel(role.departmentId, departments)}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4">
                                                    <div className="flex items-center gap-2">
                                                        <div className="h-1.5 w-20 overflow-hidden rounded-full bg-slate-100">
                                                            <div className="h-full rounded-full bg-emerald-500" style={{ width: `${Math.min(100, ((role.permissions?.length || 0) / Math.max(1, totalPermissionCount)) * 100)}%` }} />
                                                        </div>
                                                        <span className="text-xs font-medium text-slate-600">{role.permissions?.length || 0} selected</span>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4">
                                                    <StatusPill status={role.status} />
                                                </td>
                                                <td className="px-6 py-4">
                                                    <div className="flex justify-end gap-2">
                                                        <button type="button" onClick={() => openPermissionDialog(role)} className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100">
                                                            <KeyRound size={14} /> Permissions
                                                        </button>
                                                        <IconButton title="Edit role" onClick={() => openEditDialog(role)}><Pencil size={15} /></IconButton>
                                                        <IconButton title="Delete role" danger disabled={role.isSystem} onClick={() => void handleDeleteRole(role)}><Trash2 size={15} /></IconButton>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>

                            <div className="grid gap-3 p-4 md:hidden">
                                {filteredRoles.map((role) => (
                                    <article key={role._id} className="rounded-xl border border-slate-200 p-4">
                                        <div className="flex items-start justify-between gap-3">
                                            <div className="min-w-0">
                                                <h3 className="font-semibold text-slate-900">{role.name}</h3>
                                                <p className="mt-1 text-xs text-slate-500">{role.description || "No description added"}</p>
                                            </div>
                                            <StatusPill status={role.status} />
                                        </div>
                                        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                                            <span className="rounded-lg bg-blue-50 px-2.5 py-1.5 font-medium text-blue-700">{getDepartmentLabel(role.departmentId, departments)}</span>
                                            <span className="rounded-lg bg-slate-100 px-2.5 py-1.5 text-slate-600">{role.permissions?.length || 0} permissions</span>
                                        </div>
                                        <div className="mt-4 flex gap-2">
                                            <button onClick={() => openPermissionDialog(role)} className="flex-1 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white">Manage permissions</button>
                                            <IconButton title="Edit role" onClick={() => openEditDialog(role)}><Pencil size={15} /></IconButton>
                                            <IconButton title="Delete role" danger disabled={role.isSystem} onClick={() => void handleDeleteRole(role)}><Trash2 size={15} /></IconButton>
                                        </div>
                                    </article>
                                ))}
                            </div>
                        </>
                    )}
                    <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3 text-xs text-slate-500">
                        <span>Showing {filteredRoles.length} of {roles.length} roles</span>
                        <span className="inline-flex items-center gap-1"><Activity size={13} className="text-emerald-600" /> Hospital scoped</span>
                    </div>
                </section>
            </div>

            {roleDialogOpen && (
                <Dialog
                    title={editingRole ? "Edit role details" : "Create a new role"}
                    subtitle="Step 1 of 2 · Save the role and select its existing department."
                    onClose={() => setRoleDialogOpen(false)}
                >
                    {dialogError && <Alert tone="error" message={dialogError} />}
                    <div className="grid gap-4 sm:grid-cols-2">
                        <FormField label="Role name" required>
                            <select
                                autoFocus
                                value={form.name}
                                onChange={(event) => setForm((old) => ({ ...old, name: event.target.value }))}
                                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-emerald-500 focus:ring-3 focus:ring-emerald-50"
                            >
                                <option value="">Select staff login role</option>
                                {form.name && !STAFF_LOGIN_ROLE_OPTIONS.some((option) => option.value === form.name) && (
                                    <option value={form.name}>{form.name}</option>
                                )}
                                {STAFF_LOGIN_ROLE_OPTIONS.map((option) => (
                                    <option key={option.value} value={option.value}>
                                        {option.label}
                                    </option>
                                ))}
                            </select>
                            <p className="mt-1.5 text-xs text-slate-500">
                                Select the same role category used when creating staff login access.
                            </p>
                        </FormField>
                        <FormField label="Department" required>
                            <select
                                value={form.departmentId}
                                onChange={(event) => setForm((old) => ({ ...old, departmentId: event.target.value }))}
                                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:ring-3 focus:ring-emerald-50"
                            >
                                <option value="">Choose an existing department</option>
                                {departments.map((department) => (
                                    <option key={department._id} value={department._id}>
                                        {department.name}{department.code ? ` (${department.code})` : ""}
                                    </option>
                                ))}
                            </select>
                            {departments.length === 0 && (
                                <p className="mt-2 text-xs text-amber-700">No active departments found. Add a department in Hospital Management first.</p>
                            )}
                        </FormField>
                        <FormField label="Description" className="sm:col-span-2">
                            <textarea
                                rows={3}
                                value={form.description}
                                onChange={(event) => setForm((old) => ({ ...old, description: event.target.value }))}
                                placeholder="Briefly describe the responsibilities of this role"
                                className="form-control resize-none"
                            />
                        </FormField>
                        <FormField label="Status">
                            <select
                                value={form.status}
                                onChange={(event) => setForm((old) => ({ ...old, status: event.target.value as RoleForm["status"] }))}
                                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:ring-3 focus:ring-emerald-50"
                            >
                                <option value="active">Active</option>
                                <option value="inactive">Inactive</option>
                            </select>
                        </FormField>
                    </div>
                    <div className="mt-6 flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:justify-between">
                        <button onClick={() => setRoleDialogOpen(false)} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50">Cancel</button>
                        <button
                            onClick={() => void handleSaveRole()}
                            disabled={saving || departments.length === 0}
                            className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            {saving ? <Loader2 size={16} className="animate-spin" /> : <ArrowRight size={16} />}
                            {saving ? "Saving role..." : editingRole ? "Save changes" : "Save role & continue"}
                        </button>
                    </div>
                </Dialog>
            )}

            {permissionDialogOpen && activeRole && (
                <Dialog
                    wide
                    title="Configure role permissions"
                    subtitle="Step 2 of 2 · Choose the sidebar modules this role can access."
                    onClose={() => setPermissionDialogOpen(false)}
                >
                    {dialogError && <Alert tone="error" message={dialogError} />}
                    <div className="mb-4 flex flex-col gap-3 rounded-xl border border-emerald-100 bg-emerald-50/70 p-4 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                            <p className="text-sm font-bold text-emerald-950">{activeRole.name}</p>
                            <p className="mt-1 text-xs text-emerald-800">{getDepartmentLabel(activeRole.departmentId)} · {selectedPermissions.length} permissions selected</p>
                        </div>
                        <div className="flex gap-2">
                            <button onClick={clearAllPermissions} className="rounded-lg border border-emerald-200 bg-white px-3 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-50">Clear all</button>
                            <button onClick={selectAllPermissions} className="rounded-lg bg-emerald-700 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-800">Select all</button>
                        </div>
                    </div>

                    <div className="mb-3 flex items-center justify-between text-xs text-slate-500">
                        <span>Module access</span>
                        <span>{selectedPermissions.length} / {totalPermissionCount} selected</span>
                    </div>
                    <div className="max-h-[52vh] space-y-3 overflow-y-auto pr-1">
                        {groups.map((group) => {
                            const keys = group.permissions.map((permission) => permission.key);
                            const selectedCount = keys.filter((key) => selectedPermissions.includes(key)).length;
                            const allSelected = selectedCount === keys.length;
                            const isExpanded = expandedGroups.includes(group.key);
                            return (
                                <section key={group.key} className="overflow-hidden rounded-xl border border-slate-200">
                                    <div className="flex items-center gap-3 bg-slate-50 px-4 py-3">
                                        <input
                                            type="checkbox"
                                            aria-label={`Select all ${group.label} permissions`}
                                            checked={allSelected}
                                            ref={(element) => { if (element) element.indeterminate = selectedCount > 0 && !allSelected; }}
                                            onChange={() => togglePermissionGroup(group)}
                                            className="h-4 w-4 rounded border-slate-300 accent-emerald-600"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setExpandedGroups((old) => isExpanded ? old.filter((key) => key !== group.key) : [...old, group.key])}
                                            className="flex min-w-0 flex-1 items-center justify-between gap-3 text-left"
                                        >
                                            <span className="truncate text-sm font-semibold text-slate-800">{group.label}</span>
                                            <span className="flex shrink-0 items-center gap-2">
                                                <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${allSelected ? "bg-emerald-100 text-emerald-700" : "bg-slate-200 text-slate-600"}`}>{selectedCount}/{keys.length}</span>
                                                {isExpanded ? <ChevronDown size={16} className="text-slate-500" /> : <ChevronRight size={16} className="text-slate-500" />}
                                            </span>
                                        </button>
                                    </div>
                                    {isExpanded && (
                                        <div className="grid gap-2 p-3 sm:grid-cols-2">
                                            {group.permissions.map((permission) => {
                                                const checked = selectedPermissions.includes(permission.key);
                                                return (
                                                    <label key={permission.key} className={`flex cursor-pointer gap-3 rounded-lg border p-3 transition ${checked ? "border-emerald-200 bg-emerald-50/60" : "border-slate-100 bg-white hover:border-slate-200 hover:bg-slate-50"}`}>
                                                        <input
                                                            type="checkbox"
                                                            checked={checked}
                                                            onChange={() => togglePermission(permission.key)}
                                                            className="mt-0.5 h-4 w-4 shrink-0 rounded border-slate-300 accent-emerald-600"
                                                        />
                                                        <span className="min-w-0">
                                                            <span className="block text-sm font-semibold text-slate-800">{permission.label}</span>
                                                            <span className="mt-0.5 block text-xs leading-5 text-slate-500">{permission.description}</span>
                                                            <span className="mt-1.5 block break-all font-mono text-[10px] text-slate-400">{permission.key}</span>
                                                        </span>
                                                    </label>
                                                );
                                            })}
                                        </div>
                                    )}
                                </section>
                            );
                        })}
                    </div>
                    <div className="mt-5 flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
                        <button
                            onClick={() => { setPermissionDialogOpen(false); setActiveRole(null); }}
                            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                        >
                            <ArrowLeft size={15} /> Back to role list
                        </button>
                        <button
                            onClick={() => void handleSavePermissions()}
                            disabled={saving}
                            className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                        >
                            {saving ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />}
                            {saving ? "Saving permissions..." : "Save permissions"}
                        </button>
                    </div>
                </Dialog>
            )}
        </main>
    );
}

function getDepartmentLabel(
    department: Role["departmentId"],
    departments: Department[] = []
): string {
    if (typeof department === "object" && department) {
        return department.departmentName || department.name || "Department";
    }
    return departments.find((item) => item._id === department)?.name || "Department";
}

function MetricCard({
    icon, label, value, hint,
}: {
    icon: ReactNode; label: string; value: number; hint: string;
}) {
    return (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_2px_12px_rgba(15,23,42,0.035)]">
            <div className="flex items-start justify-between">
                <div>
                    <p className="text-xs font-medium text-slate-500">{label}</p>
                    <p className="mt-2 text-3xl font-bold tracking-tight text-slate-900">{value}</p>
                </div>
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">{icon}</div>
            </div>
            <p className="mt-2 text-xs text-slate-400">{hint}</p>
        </div>
    );
}

function StatusPill({ status }: { status: "active" | "inactive" }) {
    return (
        <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold capitalize ${status === "active" ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"}`}>
            <span className={`h-1.5 w-1.5 rounded-full ${status === "active" ? "bg-emerald-500" : "bg-slate-400"}`} />
            {status}
        </span>
    );
}

function IconButton({
    children, title, onClick, danger = false, disabled = false,
}: {
    children: ReactNode; title: string; onClick: () => void; danger?: boolean; disabled?: boolean;
}) {
    return (
        <button
            type="button"
            title={title}
            aria-label={title}
            disabled={disabled}
            onClick={onClick}
            className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border transition disabled:cursor-not-allowed disabled:opacity-30 ${danger ? "border-rose-100 text-rose-600 hover:bg-rose-50" : "border-slate-200 text-slate-600 hover:bg-slate-100"}`}
        >
            {children}
        </button>
    );
}

function Alert({
    tone, message, onClose,
}: {
    tone: "success" | "error"; message: string; onClose?: () => void;
}) {
    return (
        <div className={`flex items-start justify-between gap-3 rounded-xl border px-4 py-3 text-sm ${tone === "success" ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-rose-200 bg-rose-50 text-rose-700"}`}>
            <span className="flex items-start gap-2">
                {tone === "success" ? <CheckCheck size={17} className="mt-0.5 shrink-0" /> : <ShieldCheck size={17} className="mt-0.5 shrink-0" />}
                {message}
            </span>
            {onClose && <button onClick={onClose} aria-label="Dismiss message"><X size={16} /></button>}
        </div>
    );
}

function Dialog({
    title, subtitle, children, onClose, wide = false,
}: {
    title: string; subtitle: string; children: ReactNode; onClose: () => void; wide?: boolean;
}) {
    return (
        <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/55 p-3 backdrop-blur-[2px] sm:p-6"
            onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}
        >
            <section className={`flex max-h-[94vh] w-full flex-col overflow-hidden rounded-2xl bg-white shadow-2xl ${wide ? "max-w-5xl" : "max-w-2xl"}`}>
                <header className="flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-4 sm:px-6">
                    <div>
                        <h2 className="text-lg font-bold text-slate-900">{title}</h2>
                        <p className="mt-1 text-xs leading-5 text-slate-500">{subtitle}</p>
                    </div>
                    <button onClick={onClose} aria-label="Close dialog" className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700">
                        <X size={18} />
                    </button>
                </header>
                <div className="overflow-y-auto px-5 py-5 sm:px-6">{children}</div>
            </section>
        </div>
    );
}

function FormField({
    label, required = false, className = "", children,
}: {
    label: string; required?: boolean; className?: string; children: ReactNode;
}) {
    return (
        <div className={className}>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                {label}{required && <span className="ml-1 text-rose-500">*</span>}
            </label>
            {children}
        </div>
    );
}
