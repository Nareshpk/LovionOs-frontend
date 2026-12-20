
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
    Activity,
    CalendarDays,
    CalendarRange,
    ChevronLeft,
    ChevronRight,
    Clock,
    Plus,
    RefreshCw,
    Search,
    Stethoscope,
    Table2,
    CalendarClock,
    Pencil,
    Power,
    X,
} from "lucide-react";

import DoctorScheduleForm from "@/components/hospital/doctorScheduleForm";

import {
    getDoctorSchedules,
    createDoctorSchedule,
    updateDoctorSchedule,
    deleteDoctorSchedule,
    type HospitalDoctorSchedule,
    type SchedulePayload,
    type DayOfWeek,
    type ScheduleStatus,
    createBulkDoctorSchedules,
    BulkSchedulePayload,
} from "@/lib/hospital-doctor-schedule-api";

type ViewMode = "TABLE" | "CALENDAR";
type CalendarMode = "DAY" | "WEEK" | "MONTH";

const DAYS: DayOfWeek[] = [
    "MONDAY",
    "TUESDAY",
    "WEDNESDAY",
    "THURSDAY",
    "FRIDAY",
    "SATURDAY",
    "SUNDAY",
];

const DAY_LABELS: Record<DayOfWeek, string> = {
    MONDAY: "Monday",
    TUESDAY: "Tuesday",
    WEDNESDAY: "Wednesday",
    THURSDAY: "Thursday",
    FRIDAY: "Friday",
    SATURDAY: "Saturday",
    SUNDAY: "Sunday",
};

const SHORT_DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function getDayOfWeek(date: Date): DayOfWeek {
    const jsDay = date.getDay();
    return DAYS[(jsDay + 6) % 7];
}

function startOfWeek(date: Date): Date {
    const result = new Date(date);
    const day = (result.getDay() + 6) % 7;
    result.setDate(result.getDate() - day);
    result.setHours(0, 0, 0, 0);
    return result;
}

function addDays(date: Date, amount: number): Date {
    const result = new Date(date);
    result.setDate(result.getDate() + amount);
    return result;
}

function toLocalDateKey(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
}

function getScheduleDateKey(value: string | Date | undefined): string | null {
    if (!value) return null;
    if (typeof value === "string") {
        return value.match(/^\d{4}-\d{2}-\d{2}/)?.[0] ?? null;
    }
    return toLocalDateKey(value);
}

function getCalendarRange(date: Date, mode: CalendarMode) {
    if (mode === "DAY") {
        const key = toLocalDateKey(date);
        return { from: key, to: key };
    }

    if (mode === "WEEK") {
        const start = startOfWeek(date);
        return {
            from: toLocalDateKey(start),
            to: toLocalDateKey(addDays(start, 6)),
        };
    }

    const firstDay = new Date(date.getFullYear(), date.getMonth(), 1);
    const start = startOfWeek(firstDay);
    return {
        from: toLocalDateKey(start),
        to: toLocalDateKey(addDays(start, 41)),
    };
}

function formatDate(date: Date): string {
    return date.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
    });
}

function formatMonth(date: Date): string {
    return date.toLocaleDateString("en-IN", {
        month: "long",
        year: "numeric",
    });
}

function getDoctorName(schedule: HospitalDoctorSchedule): string {
    const doctor = schedule.doctorId;

    if (typeof doctor === "string") return "Doctor";

    return `Dr. ${doctor.firstName} ${doctor.lastName}`;
}

function getDepartmentName(schedule: HospitalDoctorSchedule): string {
    const department = schedule.departmentId;

    if (!department || typeof department === "string") return "Department";

    return department.departmentName;
}

function getDoctorId(schedule: HospitalDoctorSchedule): string {
    return typeof schedule.doctorId === "string"
        ? schedule.doctorId
        : schedule.doctorId._id;
}

export default function DoctorSchedulesPage() {
    const [schedules, setSchedules] = useState<HospitalDoctorSchedule[]>([]);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");

    const [viewMode, setViewMode] = useState<ViewMode>("TABLE");
    const [calendarMode, setCalendarMode] = useState<CalendarMode>("MONTH");

    const [selectedDate, setSelectedDate] = useState(new Date());

    const [search, setSearch] = useState("");
    const [dayFilter, setDayFilter] = useState("ALL");
    const [statusFilter, setStatusFilter] = useState("ALL");

    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [totalRecords, setTotalRecords] = useState(0);

    const [modalOpen, setModalOpen] = useState(false);
    const [editingSchedule, setEditingSchedule] =
        useState<HospitalDoctorSchedule | null>(null);

    const loadSchedules = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const calendarRange =
                viewMode === "CALENDAR"
                    ? getCalendarRange(selectedDate, calendarMode)
                    : undefined;

            const response = await getDoctorSchedules({
                page: viewMode === "CALENDAR" ? 1 : page,
                limit: 100,
                dayOfWeek:
                    dayFilter === "ALL"
                        ? undefined
                        : (dayFilter as DayOfWeek),
                status:
                    statusFilter === "ALL"
                        ? undefined
                        : (statusFilter as ScheduleStatus),
                from: calendarRange?.from,
                to: calendarRange?.to,
            });

            setSchedules(response.schedules || []);
            setTotalPages(response.pagination?.totalPages || 1);
            setTotalRecords(
                response.pagination?.totalRecords ??
                response.schedules?.length ??
                0
            );
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Failed to load doctor schedules."
            );
        } finally {
            setLoading(false);
        }
    }, [
        page,
        dayFilter,
        statusFilter,
        viewMode,
        calendarMode,
        selectedDate,
    ]);

    useEffect(() => {
        loadSchedules();
    }, [loadSchedules]);

    const filteredSchedules = useMemo(() => {
        const keyword = search.trim().toLowerCase();

        if (!keyword) return schedules;

        return schedules.filter((schedule) => {
            const doctorName = getDoctorName(schedule).toLowerCase();
            const department = getDepartmentName(schedule).toLowerCase();
            const doctorCode =
                typeof schedule.doctorId === "string"
                    ? ""
                    : schedule.doctorId.doctorCode?.toLowerCase() || "";

            return (
                doctorName.includes(keyword) ||
                department.includes(keyword) ||
                doctorCode.includes(keyword)
            );
        });
    }, [schedules, search]);

    const activeCount = schedules.filter(
        (item) => item.status === "ACTIVE"
    ).length;

    const inactiveCount = schedules.filter(
        (item) => item.status === "INACTIVE"
    ).length;

    const openCreateModal = () => {
        setEditingSchedule(null);
        setModalOpen(true);
    };

    const openEditModal = (schedule: HospitalDoctorSchedule) => {
        setEditingSchedule(schedule);
        setModalOpen(true);
    };

    const handleSubmit = async (payload: SchedulePayload) => {
        try {
            setSubmitting(true);
            setError("");

            if (editingSchedule) {
                await updateDoctorSchedule(editingSchedule._id, payload);
            } else {
                await createDoctorSchedule(payload);
            }

            setModalOpen(false);
            setEditingSchedule(null);
            await loadSchedules();
        } catch (err) {
            const message =
                err instanceof Error ? err.message : "Unable to save schedule.";

            setError(message);
            throw err;
        } finally {
            setSubmitting(false);
        }
    };

    const handleDeactivate = async (schedule: HospitalDoctorSchedule) => {
        const confirmed = window.confirm(
            `Deactivate the schedule for ${getDoctorName(schedule)}?`
        );

        if (!confirmed) return;

        try {
            setError("");
            await deleteDoctorSchedule(schedule._id);
            await loadSchedules();
        } catch (err) {
            setError(
                err instanceof Error ? err.message : "Unable to deactivate schedule."
            );
        }
    };

    // Calendar navigation
    const navigateCalendar = (direction: number) => {
        const next = new Date(selectedDate);

        if (calendarMode === "DAY") {
            next.setDate(next.getDate() + direction);
        } else if (calendarMode === "WEEK") {
            next.setDate(next.getDate() + direction * 7);
        } else {
            next.setDate(1);
            next.setMonth(next.getMonth() + direction);
        }

        setSelectedDate(next);
    };

    const goToToday = () => {
        setSelectedDate(new Date());
    };

    const calendarDates = useMemo(() => {
        if (calendarMode === "DAY") {
            return [new Date(selectedDate)];
        }

        if (calendarMode === "WEEK") {
            const start = startOfWeek(selectedDate);
            return Array.from({ length: 7 }, (_, index) =>
                addDays(start, index)
            );
        }

        const range = getCalendarRange(selectedDate, "MONTH");
        const start = new Date(`${range.from}T00:00:00`);
        return Array.from({ length: 42 }, (_, index) =>
            addDays(start, index)
        );
    }, [selectedDate, calendarMode]);

    const getSchedulesForDate = (date: Date) => {
        const day = getDayOfWeek(date);
        const dateKey = toLocalDateKey(date);

        return filteredSchedules.filter((schedule) => {
            const effectiveFrom = getScheduleDateKey(schedule.effectiveFrom);
            const effectiveTo = getScheduleDateKey(schedule.effectiveTo);

            if (!effectiveFrom || !effectiveTo) return false;

            return (
                schedule.status === "ACTIVE" &&
                schedule.dayOfWeek === day &&
                dateKey >= effectiveFrom &&
                dateKey <= effectiveTo
            );
        });
    };

    const calendarTitle = useMemo(() => {
        if (calendarMode === "DAY") {
            return selectedDate.toLocaleDateString("en-IN", {
                weekday: "long",
                day: "numeric",
                month: "long",
                year: "numeric",
            });
        }

        if (calendarMode === "WEEK") {
            const start = startOfWeek(selectedDate);
            const end = addDays(start, 6);

            return `${formatDate(start)} - ${formatDate(end)}`;
        }

        return formatMonth(selectedDate);
    }, [selectedDate, calendarMode]);

    const isToday = (date: Date) => {
        const today = new Date();

        return (
            date.getDate() === today.getDate() &&
            date.getMonth() === today.getMonth() &&
            date.getFullYear() === today.getFullYear()
        );
    };

    const isCurrentMonth = (date: Date) =>
        date.getMonth() === selectedDate.getMonth() &&
        date.getFullYear() === selectedDate.getFullYear();


    const handleScheduleSubmit = async (
        payload: BulkSchedulePayload
    ) => {
        try {
            setSubmitting(true);
            setError("");

            await createBulkDoctorSchedules(payload);

            setModalOpen(false);
            await loadSchedules();
        } catch (error) {
            setError(
                error instanceof Error
                    ? error.message
                    : "Unable to create doctor schedules."
            );
            throw error;
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="space-y-6 pb-8">
            {/* Page Header */}
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                    <div className="flex items-center gap-2 text-sm text-slate-500">
                        <Stethoscope size={16} />
                        Hospital Management
                        <span>/</span>
                        <span className="font-medium text-slate-700">
                            Doctor Schedules
                        </span>
                    </div>

                    <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
                        Doctor Schedule Management
                    </h1>

                    <p className="mt-1 text-sm text-slate-500">
                        Manage doctor working hours, weekly availability and breaks.
                    </p>
                </div>

                <button
                    type="button"
                    onClick={openCreateModal}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-700 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-teal-900/10 transition hover:bg-teal-800"
                >
                    <Plus size={18} />
                    Add Schedule
                </button>
            </div>

            {/* Error */}
            {error && (
                <div className="flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                    <span>{error}</span>
                    <button
                        type="button"
                        onClick={() => setError("")}
                        aria-label="Dismiss error"
                    >
                        <X size={17} />
                    </button>
                </div>
            )}

            {/* Statistics */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <StatCard
                    title="Total Schedules"
                    value={totalRecords}
                    icon={<CalendarClock size={21} />}
                    color="teal"
                />
                <StatCard
                    title="Active Schedules"
                    value={activeCount}
                    icon={<Activity size={21} />}
                    color="emerald"
                />
                <StatCard
                    title="Inactive Schedules"
                    value={inactiveCount}
                    icon={<Clock size={21} />}
                    color="amber"
                />
            </div>

            {/* Main Card */}
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                {/* Toolbar */}
                <div className="flex flex-col gap-4 border-b border-slate-100 p-4 lg:flex-row lg:items-center lg:justify-between">
                    <div>
                        <h2 className="font-bold text-slate-900">
                            Doctor Schedules
                        </h2>
                        <p className="mt-1 text-xs text-slate-500">
                            View and manage doctor availability
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        {/* Search */}
                        <div className="relative min-w-[200px] flex-1 sm:flex-none">
                            <Search
                                size={16}
                                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                            />
                            <input
                                type="text"
                                value={search}
                                onChange={(event) => setSearch(event.target.value)}
                                placeholder="Search doctor..."
                                className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-sm outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-100 sm:w-52"
                            />
                        </div>

                        {/* Day Filter */}
                        <select
                            value={dayFilter}
                            onChange={(event) => {
                                setDayFilter(event.target.value);
                                setPage(1);
                            }}
                            className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-teal-500"
                        >
                            <option value="ALL">All Days</option>
                            {DAYS.map((day) => (
                                <option key={day} value={day}>
                                    {DAY_LABELS[day]}
                                </option>
                            ))}
                        </select>

                        {/* Status Filter */}
                        <select
                            value={statusFilter}
                            onChange={(event) => {
                                setStatusFilter(event.target.value);
                                setPage(1);
                            }}
                            className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-teal-500"
                        >
                            <option value="ALL">All Status</option>
                            <option value="ACTIVE">Active</option>
                            <option value="INACTIVE">Inactive</option>
                        </select>

                        <button
                            type="button"
                            onClick={loadSchedules}
                            title="Refresh"
                            className="grid h-10 w-10 place-items-center rounded-xl border border-slate-200 text-slate-600 transition hover:bg-slate-50"
                        >
                            <RefreshCw size={16} />
                        </button>

                        {/* View Switcher */}
                        <div className="flex rounded-xl border border-slate-200 bg-slate-50 p-1">
                            <button
                                type="button"
                                onClick={() => setViewMode("TABLE")}
                                className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold transition ${viewMode === "TABLE"
                                    ? "bg-white text-teal-700 shadow-sm"
                                    : "text-slate-500 hover:text-slate-800"
                                    }`}
                            >
                                <Table2 size={16} />
                                <span className="hidden sm:inline">Table</span>
                            </button>

                            <button
                                type="button"
                                onClick={() => setViewMode("CALENDAR")}
                                className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold transition ${viewMode === "CALENDAR"
                                    ? "bg-white text-teal-700 shadow-sm"
                                    : "text-slate-500 hover:text-slate-800"
                                    }`}
                            >
                                <CalendarDays size={16} />
                                <span className="hidden sm:inline">Calendar</span>
                            </button>
                        </div>
                    </div>
                </div>

                {/* Loading */}
                {loading ? (
                    <div className="flex min-h-[300px] flex-col items-center justify-center gap-3">
                        <div className="h-9 w-9 animate-spin rounded-full border-4 border-teal-100 border-t-teal-700" />
                        <p className="text-sm text-slate-500">
                            Loading doctor schedules...
                        </p>
                    </div>
                ) : viewMode === "TABLE" ? (
                    /* ================= TABLE VIEW ================= */
                    <div>
                        <div className="overflow-x-auto">
                            <table className="w-full min-w-[850px] text-left">
                                <thead className="bg-slate-50">
                                    <tr className="text-xs font-bold uppercase tracking-wider text-slate-500">
                                        <th className="px-5 py-4">Doctor</th>
                                        <th className="px-5 py-4">Department</th>
                                        <th className="px-5 py-4">Day</th>
                                        <th className="px-5 py-4">Working Hours</th>
                                        <th className="px-5 py-4">Slot</th>
                                        <th className="px-5 py-4">Breaks</th>
                                        <th className="px-5 py-4">Status</th>
                                        <th className="px-5 py-4 text-right">Actions</th>
                                    </tr>
                                </thead>

                                <tbody className="divide-y divide-slate-100">
                                    {filteredSchedules.map((schedule) => (
                                        <tr
                                            key={schedule._id}
                                            className="transition hover:bg-slate-50/70"
                                        >
                                            <td className="px-5 py-4">
                                                <div className="flex items-center gap-3">
                                                    <div className="grid h-10 w-10 place-items-center rounded-xl bg-teal-50 text-teal-700">
                                                        <Stethoscope size={19} />
                                                    </div>
                                                    <div>
                                                        <p className="text-sm font-bold text-slate-800">
                                                            {getDoctorName(schedule)}
                                                        </p>
                                                        <p className="text-xs text-slate-400">
                                                            {typeof schedule.doctorId === "string"
                                                                ? ""
                                                                : schedule.doctorId.doctorCode || ""}
                                                        </p>
                                                    </div>
                                                </div>
                                            </td>

                                            <td className="px-5 py-4 text-sm text-slate-600">
                                                {getDepartmentName(schedule)}
                                            </td>

                                            <td className="px-5 py-4">
                                                <span className="rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700">
                                                    {DAY_LABELS[schedule.dayOfWeek]}
                                                </span>
                                            </td>

                                            <td className="px-5 py-4">
                                                <p className="text-sm font-semibold text-slate-700">
                                                    {schedule.startTime} - {schedule.endTime}
                                                </p>
                                            </td>

                                            <td className="px-5 py-4 text-sm text-slate-600">
                                                {schedule.slotDurationMinutes} min
                                            </td>

                                            <td className="px-5 py-4 text-sm text-slate-600">
                                                {schedule.breaks?.length || 0} breaks
                                            </td>

                                            <td className="px-5 py-4">
                                                <StatusBadge status={schedule.status} />
                                            </td>

                                            <td className="px-5 py-4">
                                                <div className="flex justify-end gap-2">
                                                    <button
                                                        type="button"
                                                        onClick={() => openEditModal(schedule)}
                                                        title="Edit schedule"
                                                        className="grid h-9 w-9 place-items-center rounded-lg border border-slate-200 text-slate-600 transition hover:border-teal-200 hover:bg-teal-50 hover:text-teal-700"
                                                    >
                                                        <Pencil size={15} />
                                                    </button>

                                                    {schedule.status === "ACTIVE" && (
                                                        <button
                                                            type="button"
                                                            onClick={() => handleDeactivate(schedule)}
                                                            title="Deactivate schedule"
                                                            className="grid h-9 w-9 place-items-center rounded-lg border border-slate-200 text-slate-500 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                                                        >
                                                            <Power size={15} />
                                                        </button>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    ))}

                                    {filteredSchedules.length === 0 && (
                                        <tr>
                                            <td colSpan={8} className="px-5 py-16 text-center">
                                                <CalendarClock
                                                    size={35}
                                                    className="mx-auto text-slate-300"
                                                />
                                                <p className="mt-3 font-semibold text-slate-700">
                                                    No schedules found
                                                </p>
                                                <p className="mt-1 text-sm text-slate-400">
                                                    Create a doctor schedule to get started.
                                                </p>
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>

                        {/* Pagination */}
                        <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-100 px-5 py-4 sm:flex-row">
                            <p className="text-xs text-slate-500">
                                Showing {filteredSchedules.length} schedules on this page
                                {totalRecords > 0 ? ` · ${totalRecords} total records` : ""}
                            </p>

                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    disabled={page <= 1}
                                    onClick={() => setPage((current) => current - 1)}
                                    className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                                >
                                    Previous
                                </button>

                                <span className="px-2 text-xs font-semibold text-slate-600">
                                    Page {page} of {totalPages}
                                </span>

                                <button
                                    type="button"
                                    disabled={page >= totalPages}
                                    onClick={() => setPage((current) => current + 1)}
                                    className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                                >
                                    Next
                                </button>
                            </div>
                        </div>
                    </div>
                ) : (
                    /* ================= CALENDAR VIEW ================= */
                    <div className="p-4 sm:p-6">
                        {/* Calendar Toolbar */}
                        <div className="mb-5 flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                            <div className="flex flex-wrap items-center gap-3">
                                <div className="flex items-center gap-1">
                                    <button
                                        type="button"
                                        onClick={() => navigateCalendar(-1)}
                                        aria-label="Previous"
                                        className="grid h-9 w-9 place-items-center rounded-lg border border-slate-200 text-slate-600 transition hover:bg-slate-50"
                                    >
                                        <ChevronLeft size={18} />
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => navigateCalendar(1)}
                                        aria-label="Next"
                                        className="grid h-9 w-9 place-items-center rounded-lg border border-slate-200 text-slate-600 transition hover:bg-slate-50"
                                    >
                                        <ChevronRight size={18} />
                                    </button>
                                </div>

                                <button
                                    type="button"
                                    onClick={goToToday}
                                    className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-50"
                                >
                                    Today
                                </button>

                                <h3 className="text-base font-bold text-slate-900 sm:text-lg">
                                    {calendarTitle}
                                </h3>
                            </div>

                            {/* Day / Week / Month */}
                            <div className="flex rounded-xl border border-slate-200 bg-slate-50 p-1">
                                {(["DAY", "WEEK", "MONTH"] as CalendarMode[]).map((mode) => (
                                    <button
                                        key={mode}
                                        type="button"
                                        onClick={() => setCalendarMode(mode)}
                                        className={`rounded-lg px-4 py-2 text-xs font-bold transition ${calendarMode === mode
                                            ? "bg-white text-teal-700 shadow-sm"
                                            : "text-slate-500 hover:text-slate-800"
                                            }`}
                                    >
                                        {mode.charAt(0) + mode.slice(1).toLowerCase()}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Calendar Legend */}
                        <div className="mb-4 flex flex-wrap items-center gap-4 text-xs text-slate-500">
                            <span className="flex items-center gap-2">
                                <span className="h-2.5 w-2.5 rounded-full bg-teal-600" />
                                Active schedule
                            </span>
                            <span className="text-slate-400">
                                Select a schedule to edit
                            </span>
                        </div>

                        {/* Calendar Grid */}
                        <div
                            className={`overflow-hidden rounded-xl border border-slate-200 ${calendarMode === "DAY"
                                ? "max-w-3xl"
                                : "w-full"
                                }`}
                        >
                            {/* Weekday Header */}
                            <div
                                className={`grid ${calendarMode === "DAY" ? "grid-cols-1" : "grid-cols-7"
                                    } border-b border-slate-200 bg-slate-50`}
                            >
                                {(calendarMode === "DAY"
                                    ? [selectedDate.toLocaleDateString("en-IN", { weekday: "long" })]
                                    : SHORT_DAYS
                                ).map((day) => (
                                    <div
                                        key={day}
                                        className="px-1 py-3 text-center text-xs font-bold text-slate-500 sm:px-3"
                                    >
                                        {day}
                                    </div>
                                ))}
                            </div>

                            {/* Calendar Dates */}
                            <div
                                className={`grid ${calendarMode === "DAY" ? "grid-cols-1" : "grid-cols-7"
                                    } ${calendarMode === "MONTH"
                                        ? "auto-rows-[minmax(105px,1fr)]"
                                        : "auto-rows-[minmax(230px,1fr)]"
                                    }`}
                            >
                                {calendarDates.map((date) => {
                                    const daySchedules = getSchedulesForDate(date);
                                    const outsideMonth =
                                        calendarMode === "MONTH" && !isCurrentMonth(date);

                                    return (
                                        <div
                                            key={date.toISOString()}
                                            className={`min-w-0 border-b border-r border-slate-100 p-1.5 sm:p-2 ${outsideMonth ? "bg-slate-50/70" : "bg-white"
                                                } ${isToday(date) ? "bg-teal-50/40" : ""
                                                }`}
                                        >
                                            <div className="mb-2 flex items-center justify-between">
                                                <span
                                                    className={`grid h-7 w-7 place-items-center rounded-full text-xs font-bold ${isToday(date)
                                                        ? "bg-teal-700 text-white"
                                                        : outsideMonth
                                                            ? "text-slate-300"
                                                            : "text-slate-700"
                                                        }`}
                                                >
                                                    {date.getDate()}
                                                </span>

                                                {daySchedules.length > 0 && (
                                                    <span className="rounded-md bg-teal-50 px-1.5 py-0.5 text-[10px] font-bold text-teal-700">
                                                        {daySchedules.length}
                                                    </span>
                                                )}
                                            </div>

                                            <div className="space-y-1.5">
                                                {daySchedules
                                                    .slice(0, calendarMode === "MONTH" ? 3 : 20)
                                                    .map((schedule) => (
                                                        <button
                                                            type="button"
                                                            key={schedule._id}
                                                            onClick={() => openEditModal(schedule)}
                                                            title={`${getDoctorName(schedule)} · ${schedule.startTime} - ${schedule.endTime}`}
                                                            className="block w-full rounded-md border border-teal-100 bg-teal-50 px-1.5 py-1 text-left transition hover:border-teal-300 hover:bg-teal-100 sm:px-2"
                                                        >
                                                            <span className="block truncate text-[10px] font-bold text-teal-800 sm:text-xs">
                                                                {getDoctorName(schedule)}
                                                            </span>
                                                            <span className="block truncate text-[9px] text-teal-700 sm:text-[10px]">
                                                                {schedule.startTime} - {schedule.endTime}
                                                            </span>
                                                        </button>
                                                    ))}

                                                {calendarMode === "MONTH" &&
                                                    daySchedules.length > 3 && (
                                                        <p className="px-1 text-[10px] font-semibold text-slate-500">
                                                            +{daySchedules.length - 3} more
                                                        </p>
                                                    )}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>

                        {/* Selected Date Details */}
                        {calendarMode === "DAY" && (
                            <div className="mt-5 max-w-3xl rounded-xl border border-slate-200 p-4">
                                <h4 className="mb-3 font-bold text-slate-800">
                                    Schedule Details
                                </h4>

                                {getSchedulesForDate(selectedDate).length === 0 ? (
                                    <p className="py-5 text-center text-sm text-slate-400">
                                        No active schedules for this day.
                                    </p>
                                ) : (
                                    <div className="space-y-3">
                                        {getSchedulesForDate(selectedDate).map((schedule) => (
                                            <button
                                                key={schedule._id}
                                                type="button"
                                                onClick={() => openEditModal(schedule)}
                                                className="flex w-full items-center justify-between gap-3 rounded-xl border border-slate-100 p-3 text-left transition hover:border-teal-200 hover:bg-teal-50/50"
                                            >
                                                <div>
                                                    <p className="text-sm font-bold text-slate-800">
                                                        {getDoctorName(schedule)}
                                                    </p>
                                                    <p className="mt-1 text-xs text-slate-500">
                                                        {getDepartmentName(schedule)}
                                                    </p>
                                                </div>
                                                <div className="text-right">
                                                    <p className="text-sm font-semibold text-teal-700">
                                                        {schedule.startTime} - {schedule.endTime}
                                                    </p>
                                                    <p className="mt-1 text-xs text-slate-400">
                                                        {schedule.slotDurationMinutes} min slots
                                                    </p>
                                                </div>
                                            </button>
                                        ))}
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                )}
            </div>

            {/* Create / Edit Modal */}
            {modalOpen && (
                <div
                    className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-slate-950/50 p-3 backdrop-blur-sm sm:p-6"
                    onMouseDown={(event) => {
                        if (event.target === event.currentTarget && !submitting) {
                            setModalOpen(false);
                        }
                    }}
                >
                    <div className="flex w-full max-w-6xl max-h-[92vh] flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">

                        {/* Header */}
                        <div className="flex shrink-0 items-center justify-between border-b border-slate-200 px-6 py-4">
                            <div>
                                <h2 className="text-lg font-bold text-slate-900">
                                    Add Doctor Schedule
                                </h2>
                                <p className="mt-1 text-xs text-slate-500">
                                    Configure doctor availability and working hours.
                                </p>
                            </div>

                            <button
                                type="button"
                                onClick={() => setModalOpen(false)}
                                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                            >
                                ✕
                            </button>
                        </div>

                        {/* Body */}
                        <div className="min-h-0 flex-1 overflow-y-auto p-5 sm:p-6">
                            <DoctorScheduleForm
                                onSubmit={handleScheduleSubmit}
                                onCancel={() => setModalOpen(false)}
                                submitting={submitting}
                            />
                        </div>

                    </div>
                </div>
            )}
        </div>
    );
}

/* ================= REUSABLE COMPONENTS ================= */

function StatCard({
    title,
    value,
    icon,
    color,
}: {
    title: string;
    value: number;
    icon: React.ReactNode;
    color: "teal" | "emerald" | "amber";
}) {
    const colorClasses = {
        teal: "bg-teal-50 text-teal-700",
        emerald: "bg-emerald-50 text-emerald-700",
        amber: "bg-amber-50 text-amber-700",
    };

    return (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
                <div>
                    <p className="text-sm font-medium text-slate-500">{title}</p>
                    <p className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
                        {value}
                    </p>
                </div>

                <div
                    className={`grid h-12 w-12 place-items-center rounded-2xl ${colorClasses[color]}`}
                >
                    {icon}
                </div>
            </div>
        </div>
    );
}

function StatusBadge({ status }: { status: ScheduleStatus }) {
    const active = status === "ACTIVE";

    return (
        <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold ${active
                ? "bg-emerald-50 text-emerald-700"
                : "bg-slate-100 text-slate-500"
                }`}
        >
            <span
                className={`h-1.5 w-1.5 rounded-full ${active ? "bg-emerald-500" : "bg-slate-400"
                    }`}
            />
            {active ? "Active" : "Inactive"}
        </span>
    );
}
