"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CalendarDays, Search, Plus, RefreshCw, Users, Clock3, CheckCircle2,
  AlertCircle, XCircle, Eye, Pencil, Trash2, Download, ChevronLeft,
  ChevronRight, X, Filter, CalendarRange, ClipboardList
} from "lucide-react";
import {
  dutyRosterApi, DutyRoster, DutyRosterPayload, DutyShift, DutyRosterStatus,
  DutyStaff, unwrapRosterList, unwrapRoster
} from "@/lib/duty-roster-api";
import { getStaff, Staff } from "@/lib/hospital-staff-api";

type ModalMode = "create" | "view" | "edit";
type StaffOption = Staff & {
  _id: string;
  firstName?: string;
  lastName?: string;
  employeeId?: string;
  employeeCode?: string;
  designation?: string;
};

const SHIFT_OPTIONS: DutyShift[] = ["GENERAL", "MORNING", "EVENING", "NIGHT"];
const STATUS_OPTIONS: DutyRosterStatus[] = ["SCHEDULED", "COMPLETED", "CANCELLED", "ABSENT"];

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

const staffName = (staff: any) => {
  if (!staff) return "Unknown staff";
  if (typeof staff === "string") return staff;
  return [staff.firstName, staff.lastName].filter(Boolean).join(" ") || staff.name || staff.employeeCode || staff.employeeId || "Staff";
};

const departmentName = (department: any) => {
  if (!department) return "Not assigned";
  if (typeof department === "string") return department;
  return department.departmentName || department.departmentCode || "Department";
};

const statusClass = (status: string) => {
  switch (status) {
    case "COMPLETED": return "bg-emerald-50 text-emerald-700 ring-emerald-200";
    case "CANCELLED": return "bg-rose-50 text-rose-700 ring-rose-200";
    case "ABSENT": return "bg-amber-50 text-amber-700 ring-amber-200";
    default: return "bg-blue-50 text-blue-700 ring-blue-200";
  }
};

const shiftTime = (shift: DutyShift) => ({
  GENERAL: ["09:00", "17:00"],
  MORNING: ["06:00", "14:00"],
  EVENING: ["14:00", "22:00"],
  NIGHT: ["22:00", "06:00"],
}[shift]);

function formatDate(value?: string) {
  if (!value) return "—";
  const date = new Date(`${value.slice(0, 10)}T00:00:00`);
  return date.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Something went wrong";
}

export default function DutyRosterView() {
  const [rosters, setRosters] = useState<DutyRoster[]>([]);
  const [staffOptions, setStaffOptions] = useState<StaffOption[]>([]);
  const [staffSearch, setStaffSearch] = useState("");
  const [staffLoading, setStaffLoading] = useState(false);
  const [selectedStaff, setSelectedStaff] = useState<StaffOption | null>(null);
  const [showStaffOptions, setShowStaffOptions] = useState(false);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [search, setSearch] = useState("");
  const [filterDate, setFilterDate] = useState(today());
  const [filterShift, setFilterShift] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [viewMode, setViewMode] = useState<"day" | "week">("day");
  const [modal, setModal] = useState<ModalMode | null>(null);
  const [activeRoster, setActiveRoster] = useState<DutyRoster | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<DutyRoster | null>(null);

  const [form, setForm] = useState<DutyRosterPayload>({
    staffId: "", dutyDate: today(), shift: "GENERAL",
    startTime: "09:00", endTime: "17:00", status: "SCHEDULED", notes: "",
  });

  const loadRosters = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const result = await dutyRosterApi.list({
        date: filterDate,
        shift: filterShift,
        status: filterStatus,
        search: search.trim(),
        limit: 100,
      });
      setRosters(unwrapRosterList(result));
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [filterDate, filterShift, filterStatus, search]);

  useEffect(() => {
    const timer = window.setTimeout(() => void loadRosters(), 250);
    return () => window.clearTimeout(timer);
  }, [loadRosters]);

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(async () => {
      if (!staffSearch.trim()) {
        setStaffOptions([]);
        return;
      }
      setStaffLoading(true);
      try {
        const result = await getStaff({ page: 1, limit: 10, search: staffSearch.trim(), status: "ACTIVE" });
        if (active) setStaffOptions((result?.staff || []) as StaffOption[]);
      } catch {
        if (active) setStaffOptions([]);
      } finally {
        if (active) setStaffLoading(false);
      }
    }, 300);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [staffSearch]);

  const counts = useMemo(() => ({
    total: rosters.length,
    scheduled: rosters.filter(r => r.status === "SCHEDULED").length,
    completed: rosters.filter(r => r.status === "COMPLETED").length,
    absent: rosters.filter(r => r.status === "ABSENT").length,
  }), [rosters]);

  const openCreate = () => {
    setActiveRoster(null);
    setSelectedStaff(null);
    setStaffSearch("");
    setForm({
      staffId: "", dutyDate: filterDate || today(), shift: "GENERAL",
      startTime: "09:00", endTime: "17:00", status: "SCHEDULED", notes: "",
    });
    setModal("create");
  };

  const openExisting = (roster: DutyRoster, mode: ModalMode) => {
    setActiveRoster(roster);
    const staff = typeof roster.staffId === "object" ? roster.staffId : null;
    setSelectedStaff(staff as StaffOption | null);
    setStaffSearch(staff ? staffName(staff) : "");
    setForm({
      staffId: typeof roster.staffId === "string" ? roster.staffId : roster.staffId?._id || "",
      departmentId: typeof roster.departmentId === "string" ? roster.departmentId : roster.departmentId?._id,
      dutyDate: roster.dutyDate?.slice(0, 10) || today(),
      shift: roster.shift,
      startTime: roster.startTime || shiftTime(roster.shift)[0],
      endTime: roster.endTime || shiftTime(roster.shift)[1],
      status: roster.status,
      notes: roster.notes || "",
    });
    setModal(mode);
  };

  const changeShift = (shift: DutyShift) => {
    const [startTime, endTime] = shiftTime(shift);
    setForm(current => ({ ...current, shift, startTime, endTime }));
  };

  const saveRoster = async () => {
    if (!form.staffId) {
      setError("Please select a staff member.");
      return;
    }
    if (!form.dutyDate || !form.startTime || !form.endTime) {
      setError("Please complete the required fields.");
      return;
    }
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      if (modal === "edit" && activeRoster) {
        await dutyRosterApi.update(activeRoster._id, form);
        setSuccess("Duty roster updated successfully.");
      } else {
        await dutyRosterApi.create(form);
        setSuccess("Duty roster created successfully.");
      }
      setModal(null);
      await loadRosters();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const deleteRoster = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    setError("");
    try {
      await dutyRosterApi.remove(deleteTarget._id);
      setDeleteTarget(null);
      setSuccess("Duty roster deleted successfully.");
      await loadRosters();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const exportCsv = () => {
    const headers = ["Staff", "Employee ID", "Department", "Date", "Shift", "Start", "End", "Status", "Notes"];
    const rows = rosters.map(r => {
      const staff: any = r.staffId;
      return [
        staffName(staff), staff?.employeeCode || staff?.employeeId || "",
        departmentName(r.departmentId), r.dutyDate, r.shift, r.startTime, r.endTime, r.status, r.notes || "",
      ];
    });
    const csv = [headers, ...rows].map(row => row.map(v => `"${String(v ?? "").replace(/"/g, '""')}"`).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `duty-roster-${filterDate}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const shiftLabel = (shift: string) => shift.charAt(0) + shift.slice(1).toLowerCase();

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2 text-sm font-medium text-emerald-700">
            <CalendarDays size={16} /> Workforce Management
          </div>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">Duty Roster</h1>
          <p className="mt-1 text-sm text-slate-500">Schedule and manage hospital staff shifts.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={exportCsv} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50">
            <Download size={16} /> Export
          </button>
          <button onClick={() => void loadRosters()} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50">
            <RefreshCw size={16} /> Refresh
          </button>
          <button onClick={openCreate} className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-800">
            <Plus size={17} /> Add Duty
          </button>
        </div>
      </div>

      {error && !modal && (
        <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
          <AlertCircle size={17} className="mt-0.5 shrink-0" /> <span>{error}</span>
          <button className="ml-auto" onClick={() => setError("")}><X size={16} /></button>
        </div>
      )}
      {success && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">
          <CheckCircle2 size={17} /> {success}
          <button className="ml-auto" onClick={() => setSuccess("")}><X size={16} /></button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard title="Total Assignments" value={counts.total} icon={<ClipboardList size={20} />} tint="emerald" />
        <StatCard title="Scheduled" value={counts.scheduled} icon={<CalendarRange size={20} />} tint="blue" />
        <StatCard title="Completed" value={counts.completed} icon={<CheckCircle2 size={20} />} tint="green" />
        <StatCard title="Absent" value={counts.absent} icon={<AlertCircle size={20} />} tint="amber" />
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex flex-col gap-3 xl:flex-row xl:items-center">
          <div className="relative min-w-0 flex-1">
            <Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search staff or roster..." className="w-full rounded-xl border border-slate-200 py-2.5 pl-10 pr-3 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100" />
          </div>
          <div className="flex flex-wrap gap-2">
            <div className="relative">
              <CalendarDays size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input type="date" value={filterDate} onChange={e => setFilterDate(e.target.value)} className="rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-sm text-slate-700 outline-none focus:border-emerald-500" />
            </div>
            <select value={filterShift} onChange={e => setFilterShift(e.target.value)} className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-emerald-500">
              <option value="">All shifts</option>
              {SHIFT_OPTIONS.map(s => <option key={s} value={s}>{shiftLabel(s)}</option>)}
            </select>
            <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)} className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-emerald-500">
              <option value="">All statuses</option>
              {STATUS_OPTIONS.map(s => <option key={s} value={s}>{shiftLabel(s)}</option>)}
            </select>
          </div>
        </div>
        <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
          <p className="text-sm text-slate-500">Showing roster for <span className="font-semibold text-slate-700">{formatDate(filterDate)}</span></p>
          <div className="inline-flex rounded-lg bg-slate-100 p-1">
            <button onClick={() => setViewMode("day")} className={`rounded-md px-3 py-1.5 text-xs font-semibold ${viewMode === "day" ? "bg-white text-emerald-700 shadow-sm" : "text-slate-500"}`}>Day</button>
            <button onClick={() => setViewMode("week")} className={`rounded-md px-3 py-1.5 text-xs font-semibold ${viewMode === "week" ? "bg-white text-emerald-700 shadow-sm" : "text-slate-500"}`}>List</button>
          </div>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div>
            <h2 className="font-semibold text-slate-900">Staff Schedule</h2>
            <p className="mt-0.5 text-xs text-slate-500">{rosters.length} assignment(s)</p>
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-500"><Users size={15} /> Staff roster</div>
        </div>
        {loading ? (
          <div className="space-y-3 p-5">{[1,2,3,4].map(i => <div key={i} className="h-14 animate-pulse rounded-xl bg-slate-100" />)}</div>
        ) : rosters.length === 0 ? (
          <div className="flex flex-col items-center px-5 py-16 text-center">
            <div className="rounded-2xl bg-emerald-50 p-4 text-emerald-700"><CalendarDays size={28} /></div>
            <h3 className="mt-4 font-semibold text-slate-900">No duty assignments found</h3>
            <p className="mt-1 max-w-sm text-sm text-slate-500">Try changing the filters or create a new duty assignment for this date.</p>
            <button onClick={openCreate} className="mt-4 inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white"><Plus size={16} /> Add Duty</button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3 font-semibold">Staff member</th>
                  <th className="px-5 py-3 font-semibold">Department</th>
                  <th className="px-5 py-3 font-semibold">Duty date</th>
                  <th className="px-5 py-3 font-semibold">Shift</th>
                  <th className="px-5 py-3 font-semibold">Working hours</th>
                  <th className="px-5 py-3 font-semibold">Status</th>
                  <th className="px-5 py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rosters.map(roster => {
                  const staff: any = roster.staffId;
                  return (
                    <tr key={roster._id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-50 text-sm font-bold text-emerald-700">{staffName(staff).slice(0,1).toUpperCase()}</div>
                          <div>
                            <p className="font-semibold text-slate-800">{staffName(staff)}</p>
                            <p className="text-xs text-slate-500">{staff?.employeeCode || staff?.employeeId || "Staff ID unavailable"}{staff?.designation ? ` · ${staff.designation}` : ""}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-4 text-slate-600">{departmentName(roster.departmentId)}</td>
                      <td className="px-5 py-4 text-slate-600">{formatDate(roster.dutyDate)}</td>
                      <td className="px-5 py-4"><span className="rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-semibold text-slate-700">{shiftLabel(roster.shift)}</span></td>
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-1.5 text-slate-600"><Clock3 size={14} /> {roster.startTime || "—"} - {roster.endTime || "—"}</div>
                      </td>
                      <td className="px-5 py-4"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${statusClass(roster.status)}`}>{shiftLabel(roster.status)}</span></td>
                      <td className="px-5 py-4">
                        <div className="flex justify-end gap-1">
                          <ActionButton title="View" onClick={() => openExisting(roster, "view")}><Eye size={16} /></ActionButton>
                          <ActionButton title="Edit" onClick={() => openExisting(roster, "edit")}><Pencil size={16} /></ActionButton>
                          <ActionButton title="Delete" danger onClick={() => setDeleteTarget(roster)}><Trash2 size={16} /></ActionButton>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {modal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-3 sm:p-6" onMouseDown={e => { if (e.target === e.currentTarget) setModal(null); }}>
          <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 sm:px-6">
              <div>
                <h2 className="text-lg font-bold text-slate-900">{modal === "create" ? "Create Duty Assignment" : modal === "edit" ? "Edit Duty Assignment" : "Duty Assignment Details"}</h2>
                <p className="mt-0.5 text-xs text-slate-500">Assign a staff member to a hospital shift.</p>
              </div>
              <button onClick={() => setModal(null)} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"><X size={19} /></button>
            </div>
            <div className="space-y-5 p-5 sm:p-6">
              {error && <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error}</div>}
              <div>
                <label className="mb-1.5 block text-sm font-semibold text-slate-700">Staff member <span className="text-rose-500">*</span></label>
                {modal === "view" ? (
                  <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm text-slate-700">{staffName(activeRoster?.staffId)}</div>
                ) : (
                  <div className="relative">
                    <input value={staffSearch} onChange={e => { setStaffSearch(e.target.value); setSelectedStaff(null); setForm(f => ({ ...f, staffId: "" })); setShowStaffOptions(true); }} onFocus={() => setShowStaffOptions(true)} placeholder="Search by staff name or employee ID..." className="w-full rounded-xl border border-slate-200 px-3 py-3 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100" />
                    {showStaffOptions && staffSearch.trim() && (
                      <div className="absolute z-20 mt-1 max-h-56 w-full overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-xl">
                        {staffLoading ? <p className="p-3 text-sm text-slate-500">Searching staff...</p> : staffOptions.length ? staffOptions.map(staff => (
                          <button key={staff._id} type="button" onClick={() => { setSelectedStaff(staff); setStaffSearch(staffName(staff)); setForm(f => ({ ...f, staffId: staff._id, departmentId: (staff as any).departmentId?._id || (staff as any).departmentId || undefined })); setShowStaffOptions(false); }} className="flex w-full items-center justify-between border-b border-slate-50 px-3 py-3 text-left hover:bg-emerald-50">
                            <span><span className="block text-sm font-semibold text-slate-800">{staffName(staff)}</span><span className="text-xs text-slate-500">{staff.employeeCode || staff.employeeId || "No employee ID"}{staff.designation ? ` · ${staff.designation}` : ""}</span></span>
                            <span className="text-xs font-medium text-emerald-700">Select</span>
                          </button>
                        )) : <p className="p-3 text-sm text-slate-500">No active staff found.</p>}
                      </div>
                    )}
                    {selectedStaff && <p className="mt-1.5 text-xs text-emerald-700">Selected: {staffName(selectedStaff)}</p>}
                  </div>
                )}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Duty date">
                  <input type="date" disabled={modal === "view"} value={form.dutyDate} onChange={e => setForm(f => ({ ...f, dutyDate: e.target.value }))} className="form-control" />
                </Field>
                <Field label="Shift">
                  <select disabled={modal === "view"} value={form.shift} onChange={e => changeShift(e.target.value as DutyShift)} className="form-control">
                    {SHIFT_OPTIONS.map(s => <option key={s} value={s}>{shiftLabel(s)}</option>)}
                  </select>
                </Field>
                <Field label="Start time">
                  <input type="time" disabled={modal === "view"} value={form.startTime || ""} onChange={e => setForm(f => ({ ...f, startTime: e.target.value }))} className="form-control" />
                </Field>
                <Field label="End time">
                  <input type="time" disabled={modal === "view"} value={form.endTime || ""} onChange={e => setForm(f => ({ ...f, endTime: e.target.value }))} className="form-control" />
                </Field>
                <Field label="Status">
                  <select disabled={modal === "view"} value={form.status || "SCHEDULED"} onChange={e => setForm(f => ({ ...f, status: e.target.value as DutyRosterStatus }))} className="form-control">
                    {STATUS_OPTIONS.map(s => <option key={s} value={s}>{shiftLabel(s)}</option>)}
                  </select>
                </Field>
                <Field label="Department">
                  <input disabled value={selectedStaff ? departmentName((selectedStaff as any).departmentId) : activeRoster ? departmentName(activeRoster.departmentId) : "Auto-filled from staff"} className="form-control bg-slate-50" />
                </Field>
              </div>
              <Field label="Notes">
                <textarea disabled={modal === "view"} rows={3} value={form.notes || ""} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} placeholder="Add shift notes..." className="form-control resize-none" />
              </Field>
            </div>
            <div className="flex flex-col-reverse gap-2 border-t border-slate-100 px-5 py-4 sm:flex-row sm:justify-end sm:px-6">
              <button onClick={() => setModal(null)} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50">{modal === "view" ? "Close" : "Cancel"}</button>
              {modal !== "view" && <button disabled={saving} onClick={() => void saveRoster()} className="rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60">{saving ? "Saving..." : modal === "edit" ? "Save Changes" : "Create Assignment"}</button>}
            </div>
          </div>
        </div>
      )}

      {deleteTarget && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-rose-50 text-rose-600"><Trash2 size={21} /></div>
            <h3 className="mt-4 text-lg font-bold text-slate-900">Delete duty assignment?</h3>
            <p className="mt-1 text-sm text-slate-500">This will remove the duty assignment for {staffName(deleteTarget.staffId)} on {formatDate(deleteTarget.dutyDate)}.</p>
            <div className="mt-6 flex justify-end gap-2">
              <button onClick={() => setDeleteTarget(null)} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700">Cancel</button>
              <button disabled={saving} onClick={() => void deleteRoster()} className="rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60">{saving ? "Deleting..." : "Delete"}</button>
            </div>
          </div>
        </div>
      )}

      <style jsx>{`
        .form-control { width: 100%; border: 1px solid #e2e8f0; border-radius: 0.75rem; padding: 0.7rem 0.8rem; color: #334155; font-size: 0.875rem; outline: none; background: white; }
        .form-control:focus { border-color: #059669; box-shadow: 0 0 0 3px rgba(16,185,129,.10); }
        .form-control:disabled { cursor: not-allowed; color: #64748b; }
      `}</style>
    </div>
  );
}

function StatCard({ title, value, icon, tint }: { title: string; value: number; icon: React.ReactNode; tint: string }) {
  const colors: Record<string, string> = {
    emerald: "bg-emerald-50 text-emerald-700",
    blue: "bg-blue-50 text-blue-700",
    green: "bg-green-50 text-green-700",
    amber: "bg-amber-50 text-amber-700",
  };
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-slate-500">{title}</p>
        <div className={`rounded-xl p-2.5 ${colors[tint]}`}>{icon}</div>
      </div>
      <p className="mt-3 text-3xl font-bold tracking-tight text-slate-900">{value}</p>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <div><label className="mb-1.5 block text-sm font-semibold text-slate-700">{label}</label>{children}</div>;
}

function ActionButton({ title, onClick, children, danger = false }: { title: string; onClick: () => void; children: React.ReactNode; danger?: boolean }) {
  return <button title={title} onClick={onClick} className={`rounded-lg p-2 transition ${danger ? "text-rose-500 hover:bg-rose-50" : "text-slate-500 hover:bg-emerald-50 hover:text-emerald-700"}`}>{children}</button>;
}
