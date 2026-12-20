"use client";

import { FormEvent, ReactNode, useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Download,
  Filter,
  Eye,
  Pencil,
  Trash2,
  Loader2,
  LogOut,
  Plus,
  RefreshCw,
  Search,
  Users,
  X,
} from "lucide-react";
import { getStaff, type Staff } from "@/lib/hospital-staff-api";
import {
  AttendanceRecord,
  AttendanceShift,
  AttendanceStatus,
  AttendanceSummary,
  ManualAttendancePayload,
  attendanceApi,
} from "@/lib/attendance-api";

const todayLocal = () => {
  const date = new Date();
  const offset = date.getTimezoneOffset();
  return new Date(date.getTime() - offset * 60000).toISOString().slice(0, 10);
};

const emptySummary: AttendanceSummary = {
  total: 0,
  present: 0,
  late: 0,
  halfDay: 0,
  absent: 0,
  onLeave: 0,
  weekOff: 0,
  totalWorkedMinutes: 0,
};

const statusStyles: Record<AttendanceStatus, string> = {
  PRESENT: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  LATE: "bg-amber-50 text-amber-700 ring-amber-600/20",
  HALF_DAY: "bg-sky-50 text-sky-700 ring-sky-600/20",
  ABSENT: "bg-rose-50 text-rose-700 ring-rose-600/20",
  ON_LEAVE: "bg-violet-50 text-violet-700 ring-violet-600/20",
  WEEK_OFF: "bg-slate-100 text-slate-600 ring-slate-500/20",
};

const statusLabels: Record<AttendanceStatus, string> = {
  PRESENT: "Present",
  LATE: "Late",
  HALF_DAY: "Half day",
  ABSENT: "Absent",
  ON_LEAVE: "On leave",
  WEEK_OFF: "Week off",
};

const shifts: AttendanceShift[] = ["GENERAL", "MORNING", "EVENING", "NIGHT"];
const statuses: AttendanceStatus[] = [
  "PRESENT",
  "LATE",
  "HALF_DAY",
  "ABSENT",
  "ON_LEAVE",
  "WEEK_OFF",
];

function toDateTimeLocal(value?: string) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 16);
}

function formatTime(value?: string) {
  if (!value) return "—";
  return new Date(value).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatMinutes(value = 0) {
  const hours = Math.floor(value / 60);
  const minutes = value % 60;
  return `${hours}h ${minutes}m`;
}

function shortId(value: string) {
  return value ? `${value.slice(0, 6)}…${value.slice(-4)}` : "—";
}

function StatCard({
  label,
  value,
  helper,
  icon: Icon,
  tone,
}: {
  label: string;
  value: number | string;
  helper: string;
  icon: typeof Users;
  tone: string;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-slate-500">{label}</p>
          <p className="mt-2 text-3xl font-semibold tracking-tight text-slate-900">
            {value}
          </p>
          <p className="mt-1 text-xs text-slate-500">{helper}</p>
        </div>
        <div className={`rounded-xl p-3 ${tone}`}>
          <Icon className="h-5 w-5" />
        </div>
      </div>
    </div>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">
        {label}
      </span>
      {children}
    </label>
  );
}

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10";

export default function AttendanceView() {
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [summary, setSummary] = useState<AttendanceSummary>(emptySummary);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [date, setDate] = useState(todayLocal());
  const [statusFilter, setStatusFilter] = useState<AttendanceStatus | "">("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalRecords, setTotalRecords] = useState(0);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<AttendanceRecord | null>(null);
  const [viewingRecord, setViewingRecord] = useState<AttendanceRecord | null>(null);
  const [form, setForm] = useState<ManualAttendancePayload>({
    staffId: "",
    attendanceDate: todayLocal(),
    shift: "GENERAL",
    status: "PRESENT",
    notes: "",
  });
  const [staffSearch, setStaffSearch] = useState("");
  const [staffOptions, setStaffOptions] = useState<Staff[]>([]);
  const [staffLoading, setStaffLoading] = useState(false);
  const [staffDropdownOpen, setStaffDropdownOpen] = useState(false);
  const [selectedStaff, setSelectedStaff] = useState<Staff | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [listResponse, summaryResponse] = await Promise.all([
        attendanceApi.list({
          date,
          status: statusFilter,
          page,
          limit: 10,
        }),
        attendanceApi.summary({ date }),
      ]);
      setRecords(listResponse.items || []);
      setTotalPages(listResponse.pagination?.totalPages || 1);
      setTotalRecords(listResponse.pagination?.total || 0);
      setSummary(summaryResponse.summary || emptySummary);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load attendance.");
    } finally {
      setLoading(false);
    }
  }, [date, statusFilter, page]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  // Search active staff from the existing Staff API as the user types.
  useEffect(() => {
    if (!modalOpen || !staffDropdownOpen || staffSearch.trim().length < 1) {
      setStaffOptions([]);
      setStaffLoading(false);
      return;
    }

    let active = true;
    const timer = window.setTimeout(async () => {
      setStaffLoading(true);
      try {
        const response = await getStaff({
          page: 1,
          limit: 10,
          search: staffSearch.trim(),
          status: "ACTIVE",
        });
        if (active) setStaffOptions(response.staff || []);
      } catch (err) {
        if (active) {
          setStaffOptions([]);
          setError(err instanceof Error ? err.message : "Unable to search staff.");
        }
      } finally {
        if (active) setStaffLoading(false);
      }
    }, 300);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [modalOpen, staffDropdownOpen, staffSearch]);

  const getStaffName = (staff: Staff) =>
    `${staff.firstName || ""} ${staff.lastName || ""}`.trim();

  const getDepartmentName = (staff: Staff) =>
    typeof staff.departmentId === "object" && staff.departmentId
      ? staff.departmentId.departmentName
      : "";

  const selectStaff = (staff: Staff) => {
    setSelectedStaff(staff);
    setStaffSearch(
      `${getStaffName(staff)} · ${staff.employeeCode || staff.employeeId}`,
    );
    setForm((current) => ({ ...current, staffId: staff._id }));
    setStaffDropdownOpen(false);
    setStaffOptions([]);
  };

  const filteredRecords = useMemo(() => {
    const value = search.trim().toLowerCase();
    if (!value) return records;
    return records.filter((item) =>
      [item.staffId, item._id, item.departmentId || ""]
        .join(" ")
        .toLowerCase()
        .includes(value),
    );
  }, [records, search]);

  const showMessage = (message: string) => {
    setSuccess(message);
    window.setTimeout(() => setSuccess(""), 3500);
  };

  const handleManualSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      const payload: ManualAttendancePayload = {
        ...form,
        staffId: form.staffId.trim(),
        notes: form.notes?.trim() || "",
      };

      if (editingRecord) {
        await attendanceApi.update(editingRecord._id, payload);
        showMessage("Attendance updated successfully.");
      } else {
        await attendanceApi.createManual(payload);
        showMessage("Attendance created successfully.");
      }

      setModalOpen(false);
      setEditingRecord(null);
      setSelectedStaff(null);
      setStaffSearch("");
      setStaffOptions([]);
      setForm({
        staffId: "",
        attendanceDate: date,
        shift: "GENERAL",
        status: "PRESENT",
        notes: "",
      });
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : editingRecord ? "Unable to update attendance." : "Unable to save attendance.");
    } finally {
      setSaving(false);
    }
  };

  const openEditModal = (record: AttendanceRecord) => {
    setEditingRecord(record);
    setSelectedStaff(null);
    setStaffOptions([]);
    setStaffSearch("");
    setStaffDropdownOpen(false);
    setForm({
      staffId: record.staffId,
      attendanceDate: record.attendanceDate,
      shift: record.shift,
      status: record.status,
      checkInAt: record.checkInAt,
      checkOutAt: record.checkOutAt,
      notes: record.notes || "",
    });
    setModalOpen(true);
  };

  const handleDelete = async (record: AttendanceRecord) => {
    const confirmed = window.confirm("Are you sure you want to delete this attendance record? This action cannot be undone.");
    if (!confirmed) return;

    setSaving(true);
    setError("");
    try {
      await attendanceApi.remove(record._id);
      showMessage("Attendance deleted successfully.");
      if (records.length === 1 && page > 1) setPage((current) => current - 1);
      else await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to delete attendance.");
    } finally {
      setSaving(false);
    }
  };


  const handleCheckOut = async (record: AttendanceRecord) => {
    setSaving(true);
    setError("");
    try {
      await attendanceApi.checkOut(record._id, {});
      showMessage("Check-out recorded successfully.");
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to check out.");
    } finally {
      setSaving(false);
    }
  };

  const exportCsv = () => {
    const header = [
      "Staff ID",
      "Date",
      "Shift",
      "Status",
      "Check In",
      "Check Out",
      "Worked Minutes",
      "Notes",
    ];
    const rows = filteredRecords.map((item) => [
      item.staffId,
      item.attendanceDate,
      item.shift,
      item.status,
      item.checkInAt || "",
      item.checkOutAt || "",
      String(item.workedMinutes || 0),
      (item.notes || "").replace(/"/g, '""'),
    ]);
    const csv = [header, ...rows]
      .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `attendance-${date}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-slate-50/80 px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2 text-sm font-medium text-emerald-700">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              Workforce management
            </div>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Attendance Management
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Monitor staff attendance, working hours and daily status.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => void loadData()}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50"
            >
              <RefreshCw className="h-4 w-4" /> Refresh
            </button>
            <button
              onClick={exportCsv}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50"
            >
              <Download className="h-4 w-4" /> Export CSV
            </button>
            <button
              onClick={() => {
                setEditingRecord(null);
                setForm({
                  staffId: "",
                  attendanceDate: date,
                  shift: "GENERAL",
                  status: "PRESENT",
                  notes: "",
                });
                setSelectedStaff(null);
                setStaffSearch("");
                setStaffOptions([]);
                setModalOpen(true);
              }}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-emerald-600/20 hover:bg-emerald-700"
            >
              <Plus className="h-4 w-4" /> Add Attendance
            </button>
          </div>
        </div>

        {error && (
          <div className="flex items-start justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            <span>{error}</span>
            <button onClick={() => setError("")} aria-label="Dismiss error">
              <X className="h-4 w-4" />
            </button>
          </div>
        )}
        {success && (
          <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
            <CheckCircle2 className="h-4 w-4" /> {success}
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Total records"
            value={summary.total}
            helper="Attendance entries for selected date"
            icon={Users}
            tone="bg-slate-100 text-slate-700"
          />
          <StatCard
            label="Present"
            value={summary.present}
            helper={`${summary.late} late arrivals`}
            icon={CheckCircle2}
            tone="bg-emerald-50 text-emerald-700"
          />
          <StatCard
            label="Absent"
            value={summary.absent}
            helper={`${summary.onLeave} on approved leave`}
            icon={Activity}
            tone="bg-rose-50 text-rose-700"
          />
          <StatCard
            label="Hours worked"
            value={(summary.totalWorkedMinutes / 60).toFixed(1)}
            helper={`${formatMinutes(summary.totalWorkedMinutes)} total`}
            icon={Clock3}
            tone="bg-sky-50 text-sky-700"
          />
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
            <div className="grid flex-1 gap-3 sm:grid-cols-2 lg:max-w-2xl">
              <Field label="Attendance date">
                <div className="relative">
                  <CalendarDays className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="date"
                    value={date}
                    onChange={(event) => {
                      setDate(event.target.value);
                      setPage(1);
                    }}
                    className={`${inputClass} pl-10`}
                  />
                </div>
              </Field>
              <Field label="Status">
                <div className="relative">
                  <Filter className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <select
                    value={statusFilter}
                    onChange={(event) => {
                      setStatusFilter(event.target.value as AttendanceStatus | "");
                      setPage(1);
                    }}
                    className={`${inputClass} pl-10`}
                  >
                    <option value="">All statuses</option>
                    {statuses.map((status) => (
                      <option key={status} value={status}>
                        {statusLabels[status]}
                      </option>
                    ))}
                  </select>
                </div>
              </Field>
            </div>
            <div className="relative w-full lg:max-w-xs">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search staff ID..."
                className={`${inputClass} pl-10`}
              />
            </div>
          </div>
        </div>

        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col gap-1 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-semibold text-slate-900">Attendance records</h2>
              <p className="text-xs text-slate-500">
                {totalRecords} records · {date}
              </p>
            </div>
            <span className="text-xs text-slate-500">
              Page {page} of {totalPages}
            </span>
          </div>

          {loading ? (
            <div className="flex min-h-64 items-center justify-center gap-3 text-sm text-slate-500">
              <Loader2 className="h-5 w-5 animate-spin text-emerald-600" />
              Loading attendance...
            </div>
          ) : filteredRecords.length === 0 ? (
            <div className="flex min-h-64 flex-col items-center justify-center px-5 text-center">
              <div className="rounded-2xl bg-slate-100 p-4 text-slate-400">
                <CalendarDays className="h-7 w-7" />
              </div>
              <h3 className="mt-3 font-semibold text-slate-800">No attendance records</h3>
              <p className="mt-1 max-w-sm text-sm text-slate-500">
                There are no records for this date and filter. Add an attendance entry to get started.
              </p>
              <button
                onClick={() => {
                  setEditingRecord(null);
                  setForm({
                    staffId: "",
                    attendanceDate: date,
                    shift: "GENERAL",
                    status: "PRESENT",
                    notes: "",
                  });
                  setSelectedStaff(null);
                  setStaffSearch("");
                  setStaffOptions([]);
                  setModalOpen(true);
                }}
                className="mt-4 inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
              >
                <Plus className="h-4 w-4" /> Add attendance
              </button>
            </div>
          ) : (
            <>
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full min-w-[900px] text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                    <tr>
                      <th className="px-5 py-3 font-semibold">Staff</th>
                      <th className="px-5 py-3 font-semibold">Shift</th>
                      <th className="px-5 py-3 font-semibold">Status</th>
                      <th className="px-5 py-3 font-semibold">Check in</th>
                      <th className="px-5 py-3 font-semibold">Check out</th>
                      <th className="px-5 py-3 font-semibold">Worked</th>
                      <th className="px-5 py-3 text-right font-semibold">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredRecords.map((record) => (
                      <tr key={record._id} className="transition hover:bg-slate-50/70">
                        <td className="px-5 py-4">
                          <p className="font-semibold text-slate-800">{shortId(record.staffId)}</p>
                          <p className="mt-0.5 text-xs text-slate-400">ID: {shortId(record._id)}</p>
                        </td>
                        <td className="px-5 py-4 text-slate-600">{record.shift}</td>
                        <td className="px-5 py-4">
                          <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${statusStyles[record.status]}`}>
                            {statusLabels[record.status]}
                          </span>
                        </td>
                        <td className="px-5 py-4 text-slate-600">{formatTime(record.checkInAt)}</td>
                        <td className="px-5 py-4 text-slate-600">{formatTime(record.checkOutAt)}</td>
                        <td className="px-5 py-4 font-medium text-slate-700">{formatMinutes(record.workedMinutes)}</td>
                        <td className="px-5 py-4 text-right">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            {record.checkInAt && !record.checkOutAt && (
                              <button
                                onClick={() => void handleCheckOut(record)}
                                disabled={saving}
                                title="Check out"
                                className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-50 disabled:opacity-50"
                              >
                                <LogOut className="h-3.5 w-3.5" /> Check out
                              </button>
                            )}
                            <button onClick={() => setViewingRecord(record)} title="View attendance" aria-label="View attendance" className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-100"><Eye className="h-4 w-4" /></button>
                            <button onClick={() => openEditModal(record)} title="Edit attendance" aria-label="Edit attendance" className="rounded-lg border border-slate-200 p-2 text-blue-600 hover:bg-blue-50"><Pencil className="h-4 w-4" /></button>
                            <button onClick={() => void handleDelete(record)} disabled={saving} title="Delete attendance" aria-label="Delete attendance" className="rounded-lg border border-rose-200 p-2 text-rose-600 hover:bg-rose-50 disabled:opacity-50"><Trash2 className="h-4 w-4" /></button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="divide-y divide-slate-100 md:hidden">
                {filteredRecords.map((record) => (
                  <div key={record._id} className="space-y-3 p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-semibold text-slate-900">{shortId(record.staffId)}</p>
                        <p className="text-xs text-slate-400">{record.shift} shift</p>
                      </div>
                      <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${statusStyles[record.status]}`}>
                        {statusLabels[record.status]}
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-2 text-xs">
                      <div><p className="text-slate-400">Check in</p><p className="mt-1 font-medium text-slate-700">{formatTime(record.checkInAt)}</p></div>
                      <div><p className="text-slate-400">Check out</p><p className="mt-1 font-medium text-slate-700">{formatTime(record.checkOutAt)}</p></div>
                      <div><p className="text-slate-400">Worked</p><p className="mt-1 font-medium text-slate-700">{formatMinutes(record.workedMinutes)}</p></div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {record.checkInAt && !record.checkOutAt && (
                        <button onClick={() => void handleCheckOut(record)} disabled={saving} className="inline-flex items-center gap-2 rounded-lg border border-emerald-200 px-3 py-2 text-xs font-semibold text-emerald-700">
                          <LogOut className="h-3.5 w-3.5" /> Check out
                        </button>
                      )}
                      <button onClick={() => setViewingRecord(record)} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600"><Eye className="h-3.5 w-3.5" /> View</button>
                      <button onClick={() => openEditModal(record)} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-blue-600"><Pencil className="h-3.5 w-3.5" /> Edit</button>
                      <button onClick={() => void handleDelete(record)} disabled={saving} className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-600 disabled:opacity-50"><Trash2 className="h-3.5 w-3.5" /> Delete</button>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}

          <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3">
            <p className="text-xs text-slate-500">
              Showing {filteredRecords.length} of {totalRecords} records
            </p>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setPage((current) => Math.max(1, current - 1))}
                disabled={page <= 1 || loading}
                className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 disabled:opacity-40"
                aria-label="Previous page"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
                disabled={page >= totalPages || loading}
                className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 disabled:opacity-40"
                aria-label="Next page"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {viewingRecord && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4 backdrop-blur-sm">
          <div className="my-8 w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Attendance details</h2>
                <p className="mt-0.5 text-xs text-slate-500">Complete record information</p>
              </div>
              <button onClick={() => setViewingRecord(null)} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100" aria-label="Close details"><X className="h-5 w-5" /></button>
            </div>
            <div className="grid gap-4 p-6 sm:grid-cols-2">
              <div className="rounded-xl bg-slate-50 p-3"><p className="text-xs text-slate-500">Staff ID</p><p className="mt-1 break-all text-sm font-semibold text-slate-800">{viewingRecord.staffId}</p></div>
              <div className="rounded-xl bg-slate-50 p-3"><p className="text-xs text-slate-500">Attendance date</p><p className="mt-1 text-sm font-semibold text-slate-800">{viewingRecord.attendanceDate}</p></div>
              <div className="rounded-xl bg-slate-50 p-3"><p className="text-xs text-slate-500">Shift</p><p className="mt-1 text-sm font-semibold text-slate-800">{viewingRecord.shift}</p></div>
              <div className="rounded-xl bg-slate-50 p-3"><p className="text-xs text-slate-500">Status</p><p className="mt-1 text-sm font-semibold text-slate-800">{statusLabels[viewingRecord.status]}</p></div>
              <div className="rounded-xl bg-slate-50 p-3"><p className="text-xs text-slate-500">Check in</p><p className="mt-1 text-sm font-semibold text-slate-800">{viewingRecord.checkInAt ? new Date(viewingRecord.checkInAt).toLocaleString() : "—"}</p></div>
              <div className="rounded-xl bg-slate-50 p-3"><p className="text-xs text-slate-500">Check out</p><p className="mt-1 text-sm font-semibold text-slate-800">{viewingRecord.checkOutAt ? new Date(viewingRecord.checkOutAt).toLocaleString() : "—"}</p></div>
              <div className="rounded-xl bg-slate-50 p-3"><p className="text-xs text-slate-500">Worked duration</p><p className="mt-1 text-sm font-semibold text-slate-800">{formatMinutes(viewingRecord.workedMinutes)}</p></div>
              <div className="rounded-xl bg-slate-50 p-3"><p className="text-xs text-slate-500">Source</p><p className="mt-1 text-sm font-semibold text-slate-800">{viewingRecord.source}</p></div>
              <div className="rounded-xl bg-slate-50 p-3 sm:col-span-2"><p className="text-xs text-slate-500">Notes</p><p className="mt-1 whitespace-pre-wrap text-sm text-slate-800">{viewingRecord.notes || "No notes"}</p></div>
            </div>
            <div className="flex justify-end border-t border-slate-100 px-6 py-4">
              <button onClick={() => setViewingRecord(null)} className="rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800">Close</button>
            </div>
          </div>
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4 backdrop-blur-sm">
          <div className="my-8 w-full max-w-xl overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900">{editingRecord ? "Edit attendance" : "Add attendance"}</h2>
                <p className="mt-0.5 text-xs text-slate-500">{editingRecord ? "Update the selected attendance record" : "Create a staff attendance record"}</p>
              </div>
              <button
                onClick={() => { setModalOpen(false); setEditingRecord(null); }}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                aria-label="Close"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleManualSubmit} className="space-y-4 p-6">
              {editingRecord ? (
                <Field label="Staff member">
                  <div className={`${inputClass} flex items-center justify-between bg-slate-50 text-slate-500`}>
                    <span>Staff ID: {shortId(editingRecord.staffId)}</span>
                    <span className="text-xs">Staff cannot be changed while editing</span>
                  </div>
                </Field>
              ) : (
                <Field label="Select staff member">
                  <div className="relative">
                    <div className="relative">
                      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        required
                        autoComplete="off"
                        value={staffSearch}
                        onFocus={() => setStaffDropdownOpen(true)}
                        onChange={(event) => {
                          const value = event.target.value;
                          setStaffSearch(value);
                          setSelectedStaff(null);
                          setStaffOptions([]);
                          setForm((current) => ({ ...current, staffId: "" }));
                          setStaffDropdownOpen(true);
                        }}
                        placeholder="Search name, employee ID or phone..."
                        className={`${inputClass} pl-10`}
                      />
                      {staffLoading && (
                        <Loader2 className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-emerald-600" />
                      )}
                    </div>

                    {staffDropdownOpen && staffSearch.trim().length > 0 && (
                      <div className="absolute z-30 mt-2 max-h-64 w-full overflow-y-auto rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl">
                        {staffLoading ? (
                          <div className="flex items-center justify-center gap-2 px-3 py-5 text-sm text-slate-500">
                            <Loader2 className="h-4 w-4 animate-spin text-emerald-600" />
                            Searching staff...
                          </div>
                        ) : staffOptions.length > 0 ? (
                          staffOptions.map((staff) => {
                            const department = getDepartmentName(staff);
                            return (
                              <button
                                key={staff._id}
                                type="button"
                                onClick={() => selectStaff(staff)}
                                className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left transition hover:bg-emerald-50"
                              >
                                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-sm font-bold text-emerald-700">
                                  {(staff.firstName?.[0] || "S").toUpperCase()}
                                  {(staff.lastName?.[0] || "").toUpperCase()}
                                </span>
                                <span className="min-w-0 flex-1">
                                  <span className="block truncate text-sm font-semibold text-slate-800">
                                    {getStaffName(staff)}
                                  </span>
                                  <span className="mt-0.5 block truncate text-xs text-slate-500">
                                    {staff.employeeCode || staff.employeeId}
                                    {staff.designation ? ` · ${staff.designation}` : ""}
                                    {department ? ` · ${department}` : ""}
                                  </span>
                                </span>
                                <span className="shrink-0 rounded-full bg-emerald-50 px-2 py-1 text-[10px] font-semibold text-emerald-700">
                                  ACTIVE
                                </span>
                              </button>
                            );
                          })
                        ) : (
                          <div className="px-3 py-5 text-center text-sm text-slate-500">
                            No active staff found.
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                  {selectedStaff && (
                    <div className="mt-2 flex items-center justify-between rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2">
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-emerald-800">
                          Selected: {getStaffName(selectedStaff)}
                        </p>
                        <p className="text-[11px] text-emerald-700">
                          {selectedStaff.employeeCode || selectedStaff.employeeId}
                          {selectedStaff.phone ? ` · ${selectedStaff.phone}` : ""}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedStaff(null);
                          setStaffSearch("");
                          setForm((current) => ({ ...current, staffId: "" }));
                          setStaffDropdownOpen(true);
                        }}
                        className="ml-2 rounded-md p-1 text-emerald-700 hover:bg-emerald-100"
                        aria-label="Clear selected staff"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  )}
                  <p className="mt-1.5 text-[11px] text-slate-400">
                    Search active staff by name, employee code, employee ID or phone number.
                  </p>
                </Field>
              )}
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Attendance date">
                  <input
                    required
                    type="date"
                    value={form.attendanceDate}
                    onChange={(event) => setForm((current) => ({ ...current, attendanceDate: event.target.value }))}
                    className={inputClass}
                  />
                </Field>
                <Field label="Shift">
                  <select
                    value={form.shift}
                    onChange={(event) => setForm((current) => ({ ...current, shift: event.target.value as AttendanceShift }))}
                    className={inputClass}
                  >
                    {shifts.map((shift) => <option key={shift} value={shift}>{shift}</option>)}
                  </select>
                </Field>
                <Field label="Attendance status">
                  <select
                    value={form.status}
                    onChange={(event) => setForm((current) => ({ ...current, status: event.target.value as AttendanceStatus }))}
                    className={inputClass}
                  >
                    {statuses.map((status) => <option key={status} value={status}>{statusLabels[status]}</option>)}
                  </select>
                </Field>
                <Field label="Check-in time (optional)">
                  <input
                    type="datetime-local"
                    value={toDateTimeLocal(form.checkInAt)}
                    onChange={(event) => setForm((current) => ({
                      ...current,
                      checkInAt: event.target.value ? new Date(event.target.value).toISOString() : undefined,
                    }))}
                    className={inputClass}
                  />
                </Field>
                <Field label="Check-out time (optional)">
                  <input
                    type="datetime-local"
                    value={toDateTimeLocal(form.checkOutAt)}
                    onChange={(event) => setForm((current) => ({
                      ...current,
                      checkOutAt: event.target.value ? new Date(event.target.value).toISOString() : undefined,
                    }))}
                    className={inputClass}
                  />
                </Field>
              </div>
              <Field label="Notes">
                <textarea
                  rows={3}
                  value={form.notes || ""}
                  onChange={(event) => setForm((current) => ({ ...current, notes: event.target.value }))}
                  placeholder="Add notes (optional)"
                  className={inputClass}
                />
              </Field>
              <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => { setModalOpen(false); setEditingRecord(null); }}
                  className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                >
                  {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
                  {editingRecord ? "Update attendance" : "Save attendance"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
