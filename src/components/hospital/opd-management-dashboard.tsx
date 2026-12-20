"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { ElementType, ReactNode } from "react";
import {
    Activity,
    AlertCircle,
    CalendarDays,
    CheckCircle2,
    Clock3,
    ClipboardList,
    RefreshCw,
    Stethoscope,
    Users,
    UserRound,
    Building2,
    Search,
} from "lucide-react";
import {
    getOPDManagementDashboard,
    OPDManagementDashboard,
    OPDPatient,
    OPDDoctor,
} from "@/lib/opd-management-api";

const todayLocal = () => {
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
};

const patientName = (patient?: OPDPatient | string | null) => {
    if (!patient || typeof patient === "string") return "—";
    return `${patient.firstName || ""} ${patient.lastName || ""}`.trim() || "Unknown patient";
};

const doctorName = (doctor?: OPDDoctor | string | null) => {
    if (!doctor || typeof doctor === "string") return "—";
    return `${doctor.firstName || ""} ${doctor.lastName || ""}`.trim() || "Unknown doctor";
};



const formatDateTime = (value?: string) => {
    if (!value) return "—";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "—";
    return date.toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
    });
};

function StatusBadge({ status }: { status: string }) {
    const styles: Record<string, string> = {
        REGISTERED: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
        WAITING: "bg-amber-50 text-amber-700 ring-amber-600/20",
        IN_CONSULTATION: "bg-blue-50 text-blue-700 ring-blue-600/20",
        COMPLETED: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
        CANCELLED: "bg-rose-50 text-rose-700 ring-rose-600/20",
        SKIPPED: "bg-slate-100 text-slate-600 ring-slate-500/20",
        DRAFT: "bg-slate-100 text-slate-600 ring-slate-500/20",
        IN_PROGRESS: "bg-blue-50 text-blue-700 ring-blue-600/20",
    };

    return (
        <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${styles[status] || "bg-slate-100 text-slate-600 ring-slate-500/20"}`}>
            {status.replaceAll("_", " ")}
        </span>
    );
}

function StatCard({
    title,
    value,
    subtitle,
    icon: Icon,
    tone,
}: {
    title: string;
    value: number;
    subtitle: string;
    icon: ElementType;
    tone: "blue" | "green" | "amber" | "violet" | "rose" | "slate";
}) {
    const tones = {
        blue: "bg-blue-50 text-blue-600",
        green: "bg-emerald-50 text-emerald-600",
        amber: "bg-amber-50 text-amber-600",
        violet: "bg-violet-50 text-violet-600",
        rose: "bg-rose-50 text-rose-600",
        slate: "bg-slate-100 text-slate-600",
    };

    return (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-start justify-between gap-3">
                <div>
                    <p className="text-sm font-medium text-slate-500">{title}</p>
                    <p className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
                        {Number(value || 0).toLocaleString("en-IN")}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">{subtitle}</p>
                </div>
                <div className={`rounded-xl p-3 ${tones[tone]}`}>
                    <Icon size={21} />
                </div>
            </div>
        </div>
    );
}

function Panel({
    title,
    subtitle,
    children,
}: {
    title: string;
    subtitle?: string;
    children: ReactNode;
}) {
    return (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-4">
                <h2 className="font-semibold text-slate-900">{title}</h2>
                {subtitle && <p className="mt-1 text-xs text-slate-500">{subtitle}</p>}
            </div>
            {children}
        </section>
    );
}

export default function OPDManagementDashboard() {
    const [fromDate, setFromDate] = useState(todayLocal);
    const [toDate, setToDate] = useState(todayLocal);
    const [doctorId, setDoctorId] = useState("");
    const [departmentName, setDepartmentName] = useState("");
    const [search, setSearch] = useState("");
    const [dashboard, setDashboard] = useState<OPDManagementDashboard | null>(null);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState("");

    const loadDashboard = useCallback(async (showRefresh = false) => {
        try {
            setError("");
            if (showRefresh) setRefreshing(true);
            else setLoading(true);

            const data = await getOPDManagementDashboard({
                fromDate,
                toDate,
                doctorId: doctorId || undefined,
                departmentName: departmentName || undefined,
            });
            setDashboard(data);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Something went wrong");
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, [fromDate, toDate, doctorId, departmentName]);

    useEffect(() => {
        void loadDashboard();
    }, [loadDashboard]);

    const summary = dashboard?.summary;
    const filteredRegistrations = useMemo(() => {
        const rows = dashboard?.recentRegistrations || [];
        const value = search.trim().toLowerCase();
        if (!value) return rows;
        return rows.filter((row) => {
            const patient = patientName(row.patientId).toLowerCase();
            const doctor = doctorName(row.doctorId).toLowerCase();
            return [
                row.registrationNumber,
                row.departmentName,
                row.status,
                patient,
                doctor,
            ].some((item) => String(item || "").toLowerCase().includes(value));
        });
    }, [dashboard, search]);

    const dailyMax = Math.max(
        1,
        ...(dashboard?.dailyRegistrations || []).map((item) => item.registrations)
    );

    if (loading && !dashboard) {
        return (
            <div className="flex min-h-[420px] items-center justify-center">
                <div className="flex items-center gap-3 text-sm text-slate-500">
                    <RefreshCw className="animate-spin" size={18} />
                    Loading OPD dashboard...
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                <div>
                    <div className="flex items-center gap-2 text-sm font-medium text-emerald-700">
                        <Activity size={16} />
                        Clinical Management
                    </div>
                    <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
                        OPD Management
                    </h1>
                    <p className="mt-1 text-sm text-slate-500">
                        Monitor registrations, patient queues and consultations.
                    </p>
                </div>
                <button
                    type="button"
                    onClick={() => void loadDashboard(true)}
                    disabled={refreshing}
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
                >
                    <RefreshCw size={16} className={refreshing ? "animate-spin" : ""} />
                    Refresh
                </button>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-5">
                    <label className="block">
                        <span className="mb-1.5 block text-xs font-semibold text-slate-600">From date</span>
                        <input
                            type="date"
                            value={fromDate}
                            max={toDate}
                            onChange={(event) => setFromDate(event.target.value)}
                            className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                        />
                    </label>
                    <label className="block">
                        <span className="mb-1.5 block text-xs font-semibold text-slate-600">To date</span>
                        <input
                            type="date"
                            value={toDate}
                            min={fromDate}
                            onChange={(event) => setToDate(event.target.value)}
                            className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                        />
                    </label>
                    <label className="block">
                        <span className="mb-1.5 block text-xs font-semibold text-slate-600">Doctor ID (optional)</span>
                        <input
                            value={doctorId}
                            onChange={(event) => setDoctorId(event.target.value)}
                            placeholder="Enter doctor ObjectId"
                            className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                        />
                    </label>
                    <label className="block">
                        <span className="mb-1.5 block text-xs font-semibold text-slate-600">Department</span>
                        <input
                            value={departmentName}
                            onChange={(event) => setDepartmentName(event.target.value)}
                            placeholder="e.g. Cardiology"
                            className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                        />
                    </label>
                    <div className="flex items-end">
                        <button
                            type="button"
                            onClick={() => void loadDashboard(true)}
                            disabled={refreshing || !fromDate || !toDate}
                            className="w-full rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-60"
                        >
                            Apply filters
                        </button>
                    </div>
                </div>
            </div>

            {error && (
                <div className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
                    <AlertCircle className="mt-0.5 shrink-0" size={18} />
                    <div>
                        <p className="font-semibold">Unable to load OPD dashboard</p>
                        <p className="mt-1">{error}</p>
                        <button
                            type="button"
                            onClick={() => void loadDashboard(true)}
                            className="mt-2 font-semibold underline"
                        >
                            Try again
                        </button>
                    </div>
                </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <StatCard title="Total OPD Patients" value={summary?.totalOPDPatients || 0} subtitle="Unique patients in selected period" icon={Users} tone="blue" />
                <StatCard title="OPD Registrations" value={summary?.totalRegistrations || 0} subtitle={`${summary?.activeRegistrations || 0} active registrations`} icon={ClipboardList} tone="green" />
                <StatCard title="Waiting Patients" value={summary?.waitingPatients || 0} subtitle="Patients waiting for consultation" icon={Clock3} tone="amber" />
                <StatCard title="In Consultation" value={summary?.patientsInConsultation || 0} subtitle="Currently in consultation" icon={Stethoscope} tone="violet" />
                <StatCard title="Completed Queue" value={summary?.queueCompleted || 0} subtitle="Queue entries completed" icon={CheckCircle2} tone="green" />
                <StatCard title="Total Consultations" value={summary?.totalConsultations || 0} subtitle={`${summary?.completedConsultations || 0} completed`} icon={UserRound} tone="blue" />
                <StatCard title="Urgent Patients" value={summary?.urgentQueuePatients || 0} subtitle="Urgent and emergency priority" icon={AlertCircle} tone="rose" />
                <StatCard title="Cancelled" value={(summary?.cancelledRegistrations || 0) + (summary?.cancelledQueueEntries || 0)} subtitle="Registrations and queue entries" icon={CalendarDays} tone="slate" />
            </div>

            <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
                <div className="xl:col-span-2">
                    <Panel title="Daily OPD Registrations" subtitle="Registration volume for the selected date range">
                        {dashboard?.dailyRegistrations?.length ? (
                            <div className="flex h-56 items-end gap-3 overflow-x-auto border-b border-slate-100 pb-2">
                                {dashboard.dailyRegistrations.map((item) => (
                                    <div key={item.date} className="flex h-full min-w-10 flex-1 flex-col items-center justify-end gap-2">
                                        <span className="text-xs font-semibold text-slate-600">{item.registrations}</span>
                                        <div
                                            className="w-full max-w-12 rounded-t-lg bg-emerald-500 transition-all"
                                            style={{ height: `${Math.max(5, (item.registrations / dailyMax) * 150)}px` }}
                                            title={`${item.registrations} registrations`}
                                        />
                                        <span className="text-[10px] text-slate-500">{item.date.slice(5)}</span>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="flex h-56 items-center justify-center text-sm text-slate-400">
                                No registration data for this period.
                            </div>
                        )}
                    </Panel>
                </div>

                <Panel title="Consultation Status" subtitle="Consultation records by status">
                    <div className="space-y-4">
                        {[
                            ["Draft", summary?.draftConsultations || 0, "bg-slate-400"],
                            ["In Progress", summary?.inProgressConsultations || 0, "bg-blue-500"],
                            ["Completed", summary?.completedConsultations || 0, "bg-emerald-500"],
                            ["Cancelled", summary?.cancelledConsultations || 0, "bg-rose-500"],
                        ].map(([label, value, color]) => {
                            const total = Math.max(1, summary?.totalConsultations || 0);
                            const count = Number(value);
                            return (
                                <div key={String(label)}>
                                    <div className="mb-1.5 flex justify-between text-sm">
                                        <span className="text-slate-600">{label}</span>
                                        <span className="font-semibold text-slate-900">{count}</span>
                                    </div>
                                    <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                                        <div className={`h-full rounded-full ${color}`} style={{ width: `${Math.min(100, (count / total) * 100)}%` }} />
                                    </div>
                                </div>
                            );
                        })}
                        <div className="border-t border-slate-100 pt-3 text-sm text-slate-500">
                            Total consultations: <span className="font-bold text-slate-900">{summary?.totalConsultations || 0}</span>
                        </div>
                    </div>
                </Panel>
            </div>

            <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
                <Panel title="Doctor-wise OPD Statistics" subtitle="Top doctors by OPD registrations">
                    {dashboard?.doctorWise?.length ? (
                        <div className="overflow-x-auto">
                            <table className="w-full min-w-[520px] text-left text-sm">
                                <thead className="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-500">
                                    <tr>
                                        <th className="pb-3 font-semibold">Doctor</th>
                                        <th className="pb-3 font-semibold">Specialization</th>
                                        <th className="pb-3 text-right font-semibold">Patients</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {dashboard.doctorWise.map((doctor) => (
                                        <tr key={doctor.doctorId}>
                                            <td className="py-3">
                                                <p className="font-semibold text-slate-800">{doctor.doctorName || "Doctor"}</p>
                                                <p className="text-xs text-slate-400">{doctor.doctorCode || doctor.doctorId}</p>
                                            </td>
                                            <td className="py-3 text-slate-500">{doctor.specialization || "—"}</td>
                                            <td className="py-3 text-right font-bold text-slate-900">{doctor.totalPatients}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    ) : (
                        <p className="py-10 text-center text-sm text-slate-400">No doctor statistics available.</p>
                    )}
                </Panel>

                <Panel title="Department-wise OPD Statistics" subtitle="Registrations grouped by department">
                    {dashboard?.departmentWise?.length ? (
                        <div className="space-y-4">
                            {dashboard.departmentWise.map((department) => {
                                const max = Math.max(1, ...dashboard.departmentWise.map((item) => item.totalPatients));
                                return (
                                    <div key={department.departmentName}>
                                        <div className="mb-1.5 flex items-center justify-between gap-3 text-sm">
                                            <span className="flex items-center gap-2 font-medium text-slate-700">
                                                <Building2 size={15} className="text-slate-400" />
                                                {department.departmentName}
                                            </span>
                                            <span className="font-semibold text-slate-900">{department.totalPatients}</span>
                                        </div>
                                        <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                                            <div className="h-full rounded-full bg-blue-500" style={{ width: `${(department.totalPatients / max) * 100}%` }} />
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    ) : (
                        <p className="py-10 text-center text-sm text-slate-400">No department statistics available.</p>
                    )}
                </Panel>
            </div>

            <Panel title="Patient Queue Overview" subtitle="Latest queue entries in the selected date range">
                {dashboard?.patientQueue?.length ? (
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[760px] text-left text-sm">
                            <thead className="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-500">
                                <tr>
                                    <th className="pb-3 font-semibold">Token</th>
                                    <th className="pb-3 font-semibold">Patient</th>
                                    <th className="pb-3 font-semibold">Doctor</th>
                                    <th className="pb-3 font-semibold">Department</th>
                                    <th className="pb-3 font-semibold">Priority</th>
                                    <th className="pb-3 font-semibold">Status</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {dashboard.patientQueue.map((item) => (
                                    <tr key={item._id}>
                                        <td className="py-3 font-bold text-slate-900">#{item.tokenNumber}</td>
                                        <td className="py-3">
                                            <p className="font-semibold text-slate-800">{patientName(item.patientId)}</p>
                                            {typeof item.patientId === "object" && item.patientId?.uhid && (
                                                <p className="text-xs text-slate-400">{item.patientId.uhid}</p>
                                            )}
                                        </td>
                                        <td className="py-3 text-slate-600">{doctorName(item.doctorId)}</td>
                                        <td className="py-3 text-slate-600">{item.departmentName || "—"}</td>
                                        <td className="py-3">
                                            <span className={`text-xs font-semibold ${item.priority === "EMERGENCY" ? "text-rose-600" : item.priority === "URGENT" ? "text-amber-600" : "text-slate-500"}`}>
                                                {item.priority}
                                            </span>
                                        </td>
                                        <td className="py-3"><StatusBadge status={item.status} /></td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                ) : (
                    <p className="py-10 text-center text-sm text-slate-400">No patient queue entries found.</p>
                )}
            </Panel>

            <Panel title="Recent OPD Registrations" subtitle="Latest 10 patient registrations">
                <div className="mb-4 relative max-w-sm">
                    <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        placeholder="Search patient, doctor or registration..."
                        className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                    />
                </div>
                {filteredRegistrations.length ? (
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[800px] text-left text-sm">
                            <thead className="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-500">
                                <tr>
                                    <th className="pb-3 font-semibold">Registration</th>
                                    <th className="pb-3 font-semibold">Patient</th>
                                    <th className="pb-3 font-semibold">Doctor</th>
                                    <th className="pb-3 font-semibold">Department</th>
                                    <th className="pb-3 font-semibold">Date</th>
                                    <th className="pb-3 font-semibold">Status</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {filteredRegistrations.map((item) => (
                                    <tr key={item._id}>
                                        <td className="py-3 font-semibold text-slate-800">{item.registrationNumber}</td>
                                        <td className="py-3">
                                            <p className="font-semibold text-slate-800">{patientName(item.patientId)}</p>
                                            {typeof item.patientId === "object" && item.patientId?.uhid && (
                                                <p className="text-xs text-slate-400">{item.patientId.uhid}</p>
                                            )}
                                        </td>
                                        <td className="py-3 text-slate-600">{doctorName(item.doctorId)}</td>
                                        <td className="py-3 text-slate-600">{item.departmentName || "—"}</td>
                                        <td className="py-3 text-slate-600">{formatDateTime(item.registrationDate)}</td>
                                        <td className="py-3"><StatusBadge status={item.status} /></td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                ) : (
                    <p className="py-10 text-center text-sm text-slate-400">No OPD registrations found.</p>
                )}
            </Panel>

            <p className="text-center text-xs text-slate-400">
                Dashboard data is based on OPD registrations, patient queue and consultation records.
            </p>
        </div>
    );
}
