
"use client";

import { useCallback, useEffect, useState } from "react";
import {
    Activity,
    AlertCircle,
    Ambulance,
    CalendarDays,
    CheckCircle2,
    Clock3,
    Eye,
    Pencil,
    Trash2,
    Plus,
    RefreshCw,
    Search,
    ShieldAlert,
    Users,
    X,
    Send,
} from "lucide-react";

import EmergencyForm from "@/components/hospital/emergencyForm";

import {
    getEmergencyDashboard,
    getEmergencies,
    getDisplayName,
    deleteEmergency,
    createEmergencyIPDRequest,
    getEmergencyIPDRequests,
    type EmergencyRecord,
    type EmergencyStatus,
    type TriageLevel,
    type EmergencyIPDRequest,
} from "@/lib/emergency-api";

// =====================================================
// STYLES
// =====================================================

const triageStyles: Record<TriageLevel, string> = {
    CRITICAL: "bg-rose-50 text-rose-700 ring-rose-200",
    HIGH: "bg-orange-50 text-orange-700 ring-orange-200",
    MEDIUM: "bg-amber-50 text-amber-700 ring-amber-200",
    LOW: "bg-emerald-50 text-emerald-700 ring-emerald-200",
};

const statusStyles: Record<EmergencyStatus, string> = {
    WAITING: "bg-amber-50 text-amber-700 ring-amber-200",
    UNDER_TREATMENT: "bg-blue-50 text-blue-700 ring-blue-200",
    ADMITTED: "bg-violet-50 text-violet-700 ring-violet-200",
    DISCHARGED: "bg-emerald-50 text-emerald-700 ring-emerald-200",
    REFERRED: "bg-slate-100 text-slate-700 ring-slate-200",
};

const requestStatusStyles: Record<string, string> = {
    PENDING: "bg-amber-50 text-amber-700 ring-amber-200",
    ACCEPTED: "bg-blue-50 text-blue-700 ring-blue-200",
    REJECTED: "bg-rose-50 text-rose-700 ring-rose-200",
    COMPLETED: "bg-emerald-50 text-emerald-700 ring-emerald-200",
};

// =====================================================
// HELPERS
// =====================================================

const formatDate = (date?: string) => {
    if (!date) return "—";

    const value = new Date(date);

    if (Number.isNaN(value.getTime())) return "—";

    return value.toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });
};

function getPatientUHID(record: EmergencyRecord) {
    return typeof record.patientId === "string"
        ? "—"
        : record.patientId?.uhid || "—";
}

function getRequestEmergencyId(request: EmergencyIPDRequest) {
    return typeof request.emergencyId === "string"
        ? request.emergencyId
        : request.emergencyId?._id;
}

// =====================================================
// MAIN COMPONENT
// =====================================================

export default function EmergencyDashboardPage() {
    // -------------------------------------------------
    // DASHBOARD STATES
    // -------------------------------------------------

    const [records, setRecords] = useState<EmergencyRecord[]>([]);

    const [summary, setSummary] = useState({
        total: 0,
        waiting: 0,
        underTreatment: 0,
        critical: 0,
        discharged: 0,
    });

    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState("");

    // -------------------------------------------------
    // FILTER STATES
    // -------------------------------------------------

    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("");
    const [triageFilter, setTriageFilter] = useState("");

    const [appliedFilters, setAppliedFilters] = useState({
        search: "",
        status: "",
        triageLevel: "",
    });

    // -------------------------------------------------
    // MODAL STATES
    // -------------------------------------------------

    const [showForm, setShowForm] = useState(false);

    const [editingRecord, setEditingRecord] =
        useState<EmergencyRecord | null>(null);

    const [viewingRecord, setViewingRecord] =
        useState<EmergencyRecord | null>(null);

    const [deletingId, setDeletingId] = useState<string | null>(null);

    // -------------------------------------------------
    // EMERGENCY → IPD REQUEST STATES
    // -------------------------------------------------

    const [ipdRequests, setIpdRequests] = useState<
        Record<string, EmergencyIPDRequest>
    >({});

    const [requestingId, setRequestingId] = useState<string | null>(null);

    // =====================================================
    // LOAD IPD REQUESTS
    // =====================================================

    const loadIPDRequests = useCallback(async () => {
        try {
            const response = await getEmergencyIPDRequests();

            const requests = Array.isArray(response.data)
                ? response.data
                : [];

            const requestMap: Record<string, EmergencyIPDRequest> = {};

            requests.forEach((item) => {
                const emergencyId = getRequestEmergencyId(item);

                if (emergencyId) {
                    requestMap[emergencyId] = item;
                }
            });

            setIpdRequests(requestMap);
        } catch (err) {
            console.error("Unable to load IPD requests:", err);
        }
    }, []);

    // =====================================================
    // LOAD DASHBOARD
    // =====================================================

    const loadDashboard = useCallback(
        async (showLoader = true) => {
            try {
                if (showLoader) {
                    setLoading(true);
                } else {
                    setRefreshing(true);
                }

                setError("");

                const [dashboardResult, listResult] = await Promise.all([
                    getEmergencyDashboard(),

                    getEmergencies({
                        page: 1,
                        limit: 50,
                        search: appliedFilters.search || undefined,
                        status: appliedFilters.status || undefined,
                        triageLevel:
                            appliedFilters.triageLevel || undefined,
                    }),
                ]);

                setSummary(
                    dashboardResult.data?.summary || {
                        total: 0,
                        waiting: 0,
                        underTreatment: 0,
                        critical: 0,
                        discharged: 0,
                    }
                );

                setRecords(listResult.data || []);

                // Load IPD request statuses separately.
                await loadIPDRequests();
            } catch (err) {
                setError(
                    err instanceof Error
                        ? err.message
                        : "Unable to load emergency dashboard."
                );
            } finally {
                setLoading(false);
                setRefreshing(false);
            }
        },
        [appliedFilters, loadIPDRequests]
    );

    // =====================================================
    // INITIAL LOAD
    // =====================================================

    useEffect(() => {
        void loadDashboard();
    }, [loadDashboard]);

    // =====================================================
    // SEND EMERGENCY TO IPD
    // =====================================================

    const handleSendIPDRequest = async (record: EmergencyRecord) => {
        if (requestingId) return;

        const existingRequest = ipdRequests[record._id];

        if (existingRequest) {
            window.alert(
                `An IPD request already exists. Status: ${existingRequest.status}`
            );
            return;
        }

        if (
            record.status !== "WAITING" &&
            record.status !== "UNDER_TREATMENT"
        ) {
            window.alert(
                "IPD request cannot be sent for this emergency status."
            );
            return;
        }

        const confirmed = window.confirm(
            `Send IPD admission request for ${record.emergencyNumber}?`
        );

        if (!confirmed) return;

        try {
            setRequestingId(record._id);

            const response = await createEmergencyIPDRequest(
                record._id,
                record.chiefComplaint
            );

            if (!response.data) {
                throw new Error(
                    response.message || "Invalid response from server."
                );
            }

            const createdRequest = response.data;

            setIpdRequests((current) => ({
                ...current,
                [record._id]: createdRequest,
            }));

            window.alert(
                response.message ||
                "IPD admission request sent successfully."
            );

            // Refresh server-side request status.
            await loadIPDRequests();
        } catch (err) {
            window.alert(
                err instanceof Error
                    ? err.message
                    : "Unable to send IPD admission request."
            );
        } finally {
            setRequestingId(null);
        }
    };

    // =====================================================
    // DASHBOARD STATISTICS
    // =====================================================

    const stats = [
        {
            label: "Total Emergencies",
            value: summary.total,
            icon: Activity,
            iconStyle: "bg-emerald-50 text-emerald-600",
            description: "All registered cases",
        },
        {
            label: "Waiting Patients",
            value: summary.waiting,
            icon: Clock3,
            iconStyle: "bg-amber-50 text-amber-600",
            description: "Awaiting medical attention",
        },
        {
            label: "Under Treatment",
            value: summary.underTreatment,
            icon: Ambulance,
            iconStyle: "bg-blue-50 text-blue-600",
            description: "Currently receiving care",
        },
        {
            label: "Critical Cases",
            value: summary.critical,
            icon: ShieldAlert,
            iconStyle: "bg-rose-50 text-rose-600",
            description: "Require urgent assessment",
        },
    ];

    // =====================================================
    // RENDER
    // =====================================================

    return (
        <div className="min-h-screen space-y-6 bg-slate-50/70 p-4 sm:p-6 lg:p-8">

            {/* ================================================= */}
            {/* HEADER */}
            {/* ================================================= */}

            <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                <div>
                    <div className="mb-2 flex items-center gap-2">
                        <span className="rounded-lg bg-emerald-100 p-2 text-emerald-700">
                            <Activity size={19} />
                        </span>

                        <span className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-700">
                            Clinical Management
                        </span>
                    </div>

                    <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                        Emergency Management
                    </h1>

                    <p className="mt-1 text-sm text-slate-500">
                        Manage emergency registrations, triage and patient care.
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                    <button
                        type="button"
                        onClick={() => loadDashboard(false)}
                        disabled={refreshing || loading}
                        className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:opacity-50"
                    >
                        <RefreshCw
                            size={16}
                            className={refreshing ? "animate-spin" : ""}
                        />
                        Refresh
                    </button>

                    <button
                        type="button"
                        onClick={() => {
                            setEditingRecord(null);
                            setShowForm(true);
                        }}
                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700"
                    >
                        <Plus size={18} />
                        New Emergency
                    </button>
                </div>
            </div>

            {/* ================================================= */}
            {/* ERROR MESSAGE */}
            {/* ================================================= */}

            {error && (
                <div className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
                    <AlertCircle size={19} className="mt-0.5 shrink-0" />

                    <div className="flex-1">{error}</div>

                    <button
                        type="button"
                        onClick={() => loadDashboard()}
                        className="font-semibold underline"
                    >
                        Retry
                    </button>
                </div>
            )}

            {/* ================================================= */}
            {/* STATISTICS */}
            {/* ================================================= */}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {stats.map((stat) => {
                    const Icon = stat.icon;

                    return (
                        <div
                            key={stat.label}
                            className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
                        >
                            <div className="flex items-start justify-between">
                                <div>
                                    <p className="text-sm font-medium text-slate-500">
                                        {stat.label}
                                    </p>

                                    <p className="mt-3 text-3xl font-bold tabular-nums text-slate-900">
                                        {loading ? "—" : stat.value}
                                    </p>
                                </div>

                                <div className={`rounded-xl p-3 ${stat.iconStyle}`}>
                                    <Icon size={21} />
                                </div>
                            </div>

                            <p className="mt-3 text-xs text-slate-400">
                                {stat.description}
                            </p>
                        </div>
                    );
                })}
            </div>

            {/* ================================================= */}
            {/* ADDITIONAL OVERVIEW */}
            {/* ================================================= */}

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                    <div>
                        <p className="text-sm font-medium text-slate-500">
                            Discharged Patients
                        </p>

                        <p className="mt-2 text-2xl font-bold text-slate-900">
                            {loading ? "—" : summary.discharged}
                        </p>

                        <p className="mt-1 text-xs text-slate-400">
                            Successfully discharged emergency cases
                        </p>
                    </div>

                    <div className="rounded-xl bg-emerald-50 p-3 text-emerald-600">
                        <CheckCircle2 size={23} />
                    </div>
                </div>

                <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                    <div>
                        <p className="text-sm font-medium text-slate-500">
                            Active Emergency Cases
                        </p>

                        <p className="mt-2 text-2xl font-bold text-slate-900">
                            {loading
                                ? "—"
                                : summary.waiting + summary.underTreatment}
                        </p>

                        <p className="mt-1 text-xs text-slate-400">
                            Waiting and under-treatment patients
                        </p>
                    </div>

                    <div className="rounded-xl bg-blue-50 p-3 text-blue-600">
                        <Users size={23} />
                    </div>
                </div>
            </div>

            {/* ================================================= */}
            {/* EMERGENCY RECORDS */}
            {/* ================================================= */}

            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

                {/* TABLE HEADER */}

                <div className="border-b border-slate-100 p-5">
                    <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
                        <div>
                            <h2 className="text-lg font-bold text-slate-900">
                                Emergency Records
                            </h2>

                            <p className="mt-1 text-sm text-slate-500">
                                View and manage registered emergency patients.
                            </p>
                        </div>

                        <span className="w-fit rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                            {records.length} Records
                        </span>
                    </div>

                    {/* FILTERS */}

                    <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-3">
                        <div className="relative">
                            <Search
                                size={17}
                                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                            />

                            <input
                                type="text"
                                placeholder="Search emergency number or complaint..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                onKeyDown={(e) => {
                                    if (e.key === "Enter") {
                                        setAppliedFilters({
                                            search: search.trim(),
                                            status: statusFilter,
                                            triageLevel: triageFilter,
                                        });
                                    }
                                }}
                                className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-3 text-sm outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10"
                            />
                        </div>

                        <select
                            value={statusFilter}
                            onChange={(e) => setStatusFilter(e.target.value)}
                            className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10"
                        >
                            <option value="">All Statuses</option>
                            <option value="WAITING">Waiting</option>
                            <option value="UNDER_TREATMENT">Under Treatment</option>
                            <option value="ADMITTED">Admitted</option>
                            <option value="DISCHARGED">Discharged</option>
                            <option value="REFERRED">Referred</option>
                        </select>

                        <select
                            value={triageFilter}
                            onChange={(e) => setTriageFilter(e.target.value)}
                            className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10"
                        >
                            <option value="">All Triage Levels</option>
                            <option value="CRITICAL">Critical</option>
                            <option value="HIGH">High</option>
                            <option value="MEDIUM">Medium</option>
                            <option value="LOW">Low</option>
                        </select>
                    </div>

                    <div className="mt-3 flex justify-end">
                        <div className="flex items-center gap-3">
                            <button
                                type="button"
                                onClick={() => {
                                    setSearch("");
                                    setStatusFilter("");
                                    setTriageFilter("");

                                    setAppliedFilters({
                                        search: "",
                                        status: "",
                                        triageLevel: "",
                                    });
                                }}
                                disabled={loading}
                                className="text-xs font-semibold text-slate-500 hover:text-slate-700 disabled:opacity-50"
                            >
                                Clear
                            </button>

                            <button
                                type="button"
                                onClick={() =>
                                    setAppliedFilters({
                                        search: search.trim(),
                                        status: statusFilter,
                                        triageLevel: triageFilter,
                                    })
                                }
                                disabled={loading}
                                className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 disabled:opacity-50"
                            >
                                Apply Filters
                            </button>
                        </div>
                    </div>
                </div>

                {/* ================================================= */}
                {/* TABLE */}
                {/* ================================================= */}

                <div className="overflow-x-auto">
                    <table className="w-full min-w-[1100px] text-left">
                        <thead>
                            <tr className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                                <th className="px-5 py-4 font-semibold">
                                    Emergency ID
                                </th>

                                <th className="px-5 py-4 font-semibold">
                                    Patient
                                </th>

                                <th className="px-5 py-4 font-semibold">
                                    Chief Complaint
                                </th>

                                <th className="px-5 py-4 font-semibold">
                                    Triage
                                </th>

                                <th className="px-5 py-4 font-semibold">
                                    Doctor
                                </th>

                                <th className="px-5 py-4 font-semibold">
                                    Arrival
                                </th>

                                <th className="px-5 py-4 font-semibold">
                                    Status
                                </th>

                                <th className="px-5 py-4 font-semibold">
                                    IPD Request
                                </th>

                                <th className="px-5 py-4 text-right font-semibold">
                                    Actions
                                </th>
                            </tr>
                        </thead>


                        <tbody className="divide-y divide-slate-100">
                            {loading ? (
                                Array.from({ length: 5 }, (_, index) => (
                                    <tr key={index}>
                                        {Array.from({ length: 9 }, (_, cell) => (
                                            <td key={cell} className="px-5 py-5">
                                                <div className="h-4 w-24 animate-pulse rounded bg-slate-100" />
                                            </td>
                                        ))}
                                    </tr>
                                ))
                            ) : records.length === 0 ? (
                                <tr>
                                    <td colSpan={9} className="px-5 py-16 text-center">
                                        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400">
                                            <Ambulance size={23} />
                                        </div>

                                        <p className="mt-3 text-sm font-semibold text-slate-700">
                                            No emergency records found
                                        </p>

                                        <p className="mt-1 text-xs text-slate-400">
                                            Register a new emergency patient to get started.
                                        </p>

                                        <button
                                            type="button"
                                            onClick={() => {
                                                setEditingRecord(null);
                                                setShowForm(true);
                                            }}
                                            className="mt-4 text-sm font-semibold text-emerald-700 hover:underline"
                                        >
                                            Register Emergency
                                        </button>
                                    </td>
                                </tr>
                            ) : (
                                records.map((record) => {
                                    const ipdRequest = ipdRequests[record._id];

                                    const canRequestIPD =
                                        record.status === "WAITING" ||
                                        record.status === "UNDER_TREATMENT";

                                    return (
                                        <tr key={record._id} className="transition hover:bg-slate-50/80">
                                            <td className="px-5 py-4">
                                                <span className="text-sm font-semibold text-emerald-700">
                                                    {record.emergencyNumber}
                                                </span>
                                            </td>

                                            <td className="px-5 py-4">
                                                <p className="text-sm font-semibold text-slate-800">
                                                    {getDisplayName(record.patientId)}
                                                </p>
                                                <p className="mt-1 text-xs text-slate-400">
                                                    {getPatientUHID(record)}
                                                </p>
                                            </td>

                                            <td className="max-w-[220px] px-5 py-4">
                                                <p className="truncate text-sm text-slate-700">
                                                    {record.chiefComplaint}
                                                </p>
                                            </td>

                                            <td className="px-5 py-4">
                                                <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${triageStyles[record.triageLevel] || "bg-slate-100 text-slate-700 ring-slate-200"}`}>
                                                    {record.triageLevel}
                                                </span>
                                            </td>

                                            <td className="px-5 py-4 text-sm text-slate-600">
                                                {getDisplayName(record.doctorId)}
                                            </td>

                                            <td className="px-5 py-4">
                                                <div className="flex items-center gap-2 text-xs text-slate-500">
                                                    <CalendarDays size={14} />
                                                    {formatDate(record.arrivalDate)}
                                                </div>
                                            </td>

                                            <td className="px-5 py-4">
                                                <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${statusStyles[record.status] || "bg-slate-100 text-slate-700 ring-slate-200"}`}>
                                                    {record.status.replaceAll("_", " ")}
                                                </span>
                                            </td>

                                            <td className="px-5 py-4">
                                                {ipdRequest ? (
                                                    <div className="flex flex-col items-start gap-1.5">
                                                        <span className={`inline-flex whitespace-nowrap rounded-lg px-2.5 py-1.5 text-xs font-semibold ring-1 ring-inset ${requestStatusStyles[ipdRequest.status] || "bg-slate-100 text-slate-700 ring-slate-200"}`}>
                                                            {ipdRequest.status}
                                                        </span>

                                                        {ipdRequest.status === "REJECTED" && ipdRequest.rejectionReason && (
                                                            <span
                                                                className="max-w-[180px] truncate text-xs text-rose-600"
                                                                title={ipdRequest.rejectionReason}
                                                            >
                                                                {ipdRequest.rejectionReason}
                                                            </span>
                                                        )}
                                                    </div>
                                                ) : canRequestIPD ? (
                                                    <button
                                                        type="button"
                                                        onClick={() => handleSendIPDRequest(record)}
                                                        disabled={requestingId !== null}
                                                        className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
                                                    >
                                                        {requestingId === record._id ? (
                                                            <>
                                                                <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                                                                Sending...
                                                            </>
                                                        ) : (
                                                            <>
                                                                <Send size={13} />
                                                                Request IPD
                                                            </>
                                                        )}
                                                    </button>
                                                ) : (
                                                    <span className="text-xs text-slate-400">
                                                        Not available
                                                    </span>
                                                )}
                                            </td>

                                            <td className="px-5 py-4">
                                                <div className="flex items-center justify-end gap-1.5">
                                                    <button
                                                        type="button"
                                                        title="View details"
                                                        aria-label={`View ${record.emergencyNumber}`}
                                                        onClick={() => setViewingRecord(record)}
                                                        className="rounded-lg p-2 text-sky-600 transition hover:bg-sky-50"
                                                    >
                                                        <Eye size={17} />
                                                    </button>

                                                    <button
                                                        type="button"
                                                        title="Edit emergency"
                                                        aria-label={`Edit ${record.emergencyNumber}`}
                                                        disabled={
                                                            record.status === "DISCHARGED" ||
                                                            record.status === "REFERRED" ||
                                                            record.status === "ADMITTED"
                                                        }
                                                        onClick={() => {
                                                            setEditingRecord(record);
                                                            setShowForm(true);
                                                        }}
                                                        className="rounded-lg p-2 text-amber-600 transition hover:bg-amber-50 disabled:cursor-not-allowed disabled:opacity-40"
                                                    >
                                                        <Pencil size={17} />
                                                    </button>

                                                    <button
                                                        type="button"
                                                        title="Delete emergency"
                                                        aria-label={`Delete ${record.emergencyNumber}`}
                                                        disabled={
                                                            deletingId === record._id ||
                                                            record.status === "ADMITTED" ||
                                                            record.status === "DISCHARGED" ||
                                                            record.status === "REFERRED" ||
                                                            Boolean(ipdRequest)
                                                        }
                                                        onClick={async () => {
                                                            const confirmed = window.confirm(
                                                                `Delete emergency ${record.emergencyNumber}? This action cannot be undone.`
                                                            );

                                                            if (!confirmed) return;

                                                            try {
                                                                setDeletingId(record._id);
                                                                await deleteEmergency(record._id);
                                                                await loadDashboard(false);
                                                            } catch (err) {
                                                                window.alert(
                                                                    err instanceof Error
                                                                        ? err.message
                                                                        : "Unable to delete emergency."
                                                                );
                                                            } finally {
                                                                setDeletingId(null);
                                                            }
                                                        }}
                                                        className="rounded-lg p-2 text-rose-600 transition hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-40"
                                                    >
                                                        {deletingId === record._id ? (
                                                            <span className="block h-4 w-4 animate-spin rounded-full border-2 border-rose-200 border-t-rose-600" />
                                                        ) : (
                                                            <Trash2 size={17} />
                                                        )}
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>

                    </table>
                </div>

                {/* TABLE FOOTER */}

                <div className="flex flex-col justify-between gap-2 border-t border-slate-100 px-5 py-4 text-xs text-slate-500 sm:flex-row sm:items-center">
                    <span>Showing {records.length} emergency records</span>
                    <span>PharmaOS Emergency Management</span>
                </div>
            </section>

            {/* ================================================= */}
            {/* EMERGENCY DETAILS MODAL */}
            {/* ================================================= */}

            {viewingRecord && (
                <div
                    className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/50 p-3 backdrop-blur-sm sm:p-6"
                    onMouseDown={(event) => {
                        if (event.target === event.currentTarget) {
                            setViewingRecord(null);
                        }
                    }}
                >
                    <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">

                        {/* MODAL HEADER */}

                        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 sm:px-7">
                            <div>
                                <h2 className="text-lg font-bold text-slate-900">
                                    Emergency Details
                                </h2>

                                <p className="mt-1 text-xs text-slate-500">
                                    {viewingRecord.emergencyNumber}
                                </p>
                            </div>

                            <button
                                type="button"
                                onClick={() => setViewingRecord(null)}
                                className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                                aria-label="Close details"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        {/* MODAL CONTENT */}

                        <div className="overflow-y-auto p-5 sm:p-7">
                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                                {[
                                    [
                                        "Patient",
                                        getDisplayName(viewingRecord.patientId),
                                    ],
                                    [
                                        "UHID",
                                        getPatientUHID(viewingRecord),
                                    ],
                                    [
                                        "Doctor",
                                        getDisplayName(viewingRecord.doctorId),
                                    ],
                                    ["Triage", viewingRecord.triageLevel],
                                    [
                                        "Status",
                                        viewingRecord.status.replaceAll("_", " "),
                                    ],
                                    [
                                        "Arrival Mode",
                                        viewingRecord.arrivalMode || "—",
                                    ],
                                    [
                                        "Arrival Date",
                                        formatDate(viewingRecord.arrivalDate),
                                    ],
                                    [
                                        "Ward",
                                        typeof viewingRecord.wardId === "object"
                                            ? viewingRecord.wardId?.wardName || "—"
                                            : "—",
                                    ],
                                    [
                                        "Bed",
                                        typeof viewingRecord.bedId === "object"
                                            ? viewingRecord.bedId?.bedNumber || "—"
                                            : "—",
                                    ],
                                ].map(([label, value]) => (
                                    <div
                                        key={label}
                                        className="rounded-xl border border-slate-200 bg-slate-50/70 p-4"
                                    >
                                        <p className="text-xs font-medium text-slate-500">
                                            {label}
                                        </p>

                                        <p className="mt-1 text-sm font-semibold text-slate-800">
                                            {value}
                                        </p>
                                    </div>
                                ))}
                            </div>

                            {/* CHIEF COMPLAINT */}

                            <div className="mt-5 rounded-xl border border-slate-200 p-4">
                                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                                    Chief Complaint
                                </p>

                                <p className="mt-2 whitespace-pre-wrap text-sm text-slate-800">
                                    {viewingRecord.chiefComplaint || "—"}
                                </p>
                            </div>

                            {/* NOTES */}

                            <div className="mt-4 rounded-xl border border-slate-200 p-4">
                                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                                    Additional Notes
                                </p>

                                <p className="mt-2 whitespace-pre-wrap text-sm text-slate-800">
                                    {viewingRecord.notes || "—"}
                                </p>
                            </div>

                            {/* IPD REQUEST INFORMATION */}

                            {ipdRequests[viewingRecord._id] && (
                                <div className="mt-4 rounded-xl border border-indigo-200 bg-indigo-50/50 p-4">
                                    <h3 className="text-sm font-bold text-indigo-900">
                                        IPD Admission Request
                                    </h3>

                                    <p className="mt-2 text-sm text-indigo-800">
                                        Status:{" "}
                                        <strong>
                                            {
                                                ipdRequests[viewingRecord._id]
                                                    .status
                                            }
                                        </strong>
                                    </p>

                                    {ipdRequests[viewingRecord._id]
                                        .rejectionReason && (
                                            <p className="mt-2 text-sm text-rose-700">
                                                Rejection Reason:{" "}
                                                {
                                                    ipdRequests[
                                                        viewingRecord._id
                                                    ].rejectionReason
                                                }
                                            </p>
                                        )}
                                </div>
                            )}

                            {/* VITALS HISTORY */}

                            <div className="mt-5">
                                <h3 className="text-sm font-bold text-slate-900">
                                    Vitals History
                                </h3>

                                {viewingRecord.vitals?.length ? (
                                    <div className="mt-2 overflow-x-auto rounded-xl border border-slate-200">
                                        <table className="w-full min-w-[600px] text-left text-xs">
                                            <thead className="bg-slate-50 text-slate-500">
                                                <tr>
                                                    <th className="px-3 py-2">
                                                        Recorded
                                                    </th>
                                                    <th className="px-3 py-2">
                                                        BP
                                                    </th>
                                                    <th className="px-3 py-2">
                                                        Pulse
                                                    </th>
                                                    <th className="px-3 py-2">
                                                        Temp
                                                    </th>
                                                    <th className="px-3 py-2">
                                                        Resp. Rate
                                                    </th>
                                                    <th className="px-3 py-2">
                                                        SpO₂
                                                    </th>
                                                </tr>
                                            </thead>

                                            <tbody className="divide-y divide-slate-100">
                                                {viewingRecord.vitals.map(
                                                    (vital, index) => (
                                                        <tr
                                                            key={
                                                                vital._id ||
                                                                index
                                                            }
                                                        >
                                                            <td className="px-3 py-2">
                                                                {formatDate(
                                                                    vital.recordedAt
                                                                )}
                                                            </td>

                                                            <td className="px-3 py-2">
                                                                {vital.bloodPressure ||
                                                                    "—"}
                                                            </td>

                                                            <td className="px-3 py-2">
                                                                {vital.pulse ?? "—"}
                                                            </td>

                                                            <td className="px-3 py-2">
                                                                {vital.temperature ??
                                                                    "—"}
                                                            </td>

                                                            <td className="px-3 py-2">
                                                                {vital.respiratoryRate ??
                                                                    "—"}
                                                            </td>

                                                            <td className="px-3 py-2">
                                                                {vital.spo2 ?? "—"}
                                                            </td>
                                                        </tr>
                                                    )
                                                )}
                                            </tbody>
                                        </table>
                                    </div>
                                ) : (
                                    <p className="mt-2 rounded-xl bg-slate-50 p-4 text-sm text-slate-500">
                                        No vitals recorded.
                                    </p>
                                )}
                            </div>

                            {/* TREATMENT HISTORY */}

                            <div className="mt-5">
                                <h3 className="text-sm font-bold text-slate-900">
                                    Treatment History
                                </h3>

                                {viewingRecord.treatments?.length ? (
                                    <div className="mt-2 space-y-2">
                                        {viewingRecord.treatments.map(
                                            (item, index) => (
                                                <div
                                                    key={item._id || index}
                                                    className="rounded-xl border border-slate-200 p-4"
                                                >
                                                    <p className="text-sm font-semibold text-slate-800">
                                                        {item.treatment}
                                                    </p>

                                                    {item.notes && (
                                                        <p className="mt-1 text-xs text-slate-500">
                                                            {item.notes}
                                                        </p>
                                                    )}

                                                    <p className="mt-1 text-xs text-slate-400">
                                                        {formatDate(
                                                            item.treatedAt
                                                        )}
                                                    </p>
                                                </div>
                                            )
                                        )}
                                    </div>
                                ) : (
                                    <p className="mt-2 rounded-xl bg-slate-50 p-4 text-sm text-slate-500">
                                        No treatments recorded.
                                    </p>
                                )}
                            </div>

                            {/* DISCHARGE INFORMATION */}

                            {(viewingRecord.dischargeDate ||
                                viewingRecord.dischargeSummary) && (
                                    <div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50/60 p-4">
                                        <h3 className="text-sm font-bold text-emerald-900">
                                            Discharge Information
                                        </h3>

                                        <p className="mt-2 text-xs text-emerald-800">
                                            Date:{" "}
                                            {formatDate(
                                                viewingRecord.dischargeDate
                                            )}
                                        </p>

                                        <p className="mt-2 whitespace-pre-wrap text-sm text-emerald-900">
                                            {viewingRecord.dischargeSummary || "—"}
                                        </p>
                                    </div>
                                )}
                        </div>

                        {/* MODAL FOOTER */}

                        <div className="flex justify-end gap-3 border-t border-slate-100 px-5 py-4">
                            <button
                                type="button"
                                onClick={() => {
                                    const record = viewingRecord;

                                    setViewingRecord(null);

                                    if (
                                        record.status !== "DISCHARGED" &&
                                        record.status !== "REFERRED" &&
                                        record.status !== "ADMITTED"
                                    ) {
                                        setEditingRecord(record);
                                        setShowForm(true);
                                    }
                                }}
                                disabled={
                                    viewingRecord.status === "DISCHARGED" ||
                                    viewingRecord.status === "REFERRED" ||
                                    viewingRecord.status === "ADMITTED"
                                }
                                className="rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-40"
                            >
                                Edit Emergency
                            </button>

                            <button
                                type="button"
                                onClick={() => setViewingRecord(null)}
                                className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* ================================================= */}
            {/* REGISTRATION / EDIT MODAL */}
            {/* ================================================= */}

            {showForm && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-3 backdrop-blur-sm sm:p-6"
                    onMouseDown={(e) => {
                        if (e.target === e.currentTarget) {
                            setShowForm(false);
                        }
                    }}
                >
                    <div className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">

                        {/* FORM MODAL HEADER */}

                        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 sm:px-7">
                            <div>
                                <div className="flex items-center gap-2">
                                    <span className="rounded-lg bg-emerald-50 p-2 text-emerald-600">
                                        <Plus size={18} />
                                    </span>

                                    <h2 className="text-lg font-bold text-slate-900">
                                        {editingRecord
                                            ? "Edit Emergency Registration"
                                            : "New Emergency Registration"}
                                    </h2>
                                </div>

                                <p className="mt-1 text-xs text-slate-500">
                                    {editingRecord
                                        ? "Update the emergency patient record."
                                        : "Create a new emergency patient record."}
                                </p>
                            </div>

                            <button
                                type="button"
                                onClick={() => {
                                    setShowForm(false);
                                    setEditingRecord(null);
                                }}
                                className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                                aria-label="Close modal"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        {/* FORM CONTENT */}

                        <div className="overflow-y-auto p-5 sm:p-7">
                            <EmergencyForm
                                initialData={editingRecord}
                                onCancel={() => {
                                    setShowForm(false);
                                    setEditingRecord(null);
                                }}
                                onSuccess={() => {
                                    setShowForm(false);
                                    setEditingRecord(null);
                                    void loadDashboard();
                                }}
                            />
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
