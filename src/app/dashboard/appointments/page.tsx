
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

import AppointmentForm from "@/components/hospital/appointmentForm";

import {
    Appointment,
    AppointmentPayload,
    AppointmentStatus,
    createAppointment,
    getAppointments,
    updateAppointmentStatus,
} from "@/lib/hospital-appointment-api";

type ModalType = "create" | "details" | null;

const statusLabels: Record<AppointmentStatus, string> = {
    BOOKED: "Booked",
    CONFIRMED: "Confirmed",
    CHECKED_IN: "Checked In",
    COMPLETED: "Completed",
    CANCELLED: "Cancelled",
    NO_SHOW: "No Show",
};

const statusStyles: Record<AppointmentStatus, string> = {
    BOOKED: "bg-blue-50 text-blue-700",
    CONFIRMED: "bg-emerald-50 text-emerald-700",
    CHECKED_IN: "bg-violet-50 text-violet-700",
    COMPLETED: "bg-slate-100 text-slate-600",
    CANCELLED: "bg-rose-50 text-rose-700",
    NO_SHOW: "bg-amber-50 text-amber-700",
};

const inputClass =
    "rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-700 outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10";

function getPatientName(appointment: Appointment) {
    const patient = appointment.patientId;

    if (typeof patient === "string") return "Patient";

    return (
        patient.name ||
        `${patient.firstName || ""} ${patient.lastName || ""}`.trim() ||
        "Patient"
    );
}

function getPatientCode(appointment: Appointment) {
    const patient = appointment.patientId;

    return typeof patient === "string" ? "—" : patient.uhid || "—";
}

function getDoctorName(appointment: Appointment) {
    const doctor = appointment.doctorId;

    if (typeof doctor === "string") return "Doctor";

    return (
        `${doctor.firstName || ""} ${doctor.lastName || ""}`.trim() ||
        "Doctor"
    );
}

function getDepartmentName(appointment: Appointment) {
    const department = appointment.departmentId;

    if (typeof department === "string") return "—";

    return department.name || department.departmentName || "—";
}

function formatDate(value: string) {
    return new Date(value).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        timeZone: "UTC",
    });
}

export default function HospitalAppointmentsPage() {
    const [appointments, setAppointments] = useState<Appointment[]>([]);
    const [loading, setLoading] = useState(true);

    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");

    const [search, setSearch] = useState("");
    const [status, setStatus] = useState<AppointmentStatus | "">("");
    const [from, setFrom] = useState("");
    const [to, setTo] = useState("");

    const [page, setPage] = useState(1);
    const [total, setTotal] = useState(0);
    const [totalPages, setTotalPages] = useState(1);

    const [modal, setModal] = useState<ModalType>(null);
    const [selected, setSelected] = useState<Appointment | null>(null);
    const [submitting, setSubmitting] = useState(false);

    const load = useCallback(async () => {
        setLoading(true);
        setError("");

        try {
            const result = await getAppointments({
                page,
                limit: 10,
                search,
                status,
                from,
                to,
            });

            setAppointments(result.appointments || []);
            setTotal(result.pagination?.totalRecords ?? 0);
            setTotalPages(result.pagination?.totalPages ?? 1);
        } catch (e) {
            setError(
                e instanceof Error ? e.message : "Unable to load appointments."
            );
        } finally {
            setLoading(false);
        }
    }, [page, search, status, from, to]);

    useEffect(() => {
        const timer = setTimeout(() => {
            void load();
        }, 250);

        return () => clearTimeout(timer);
    }, [load]);

    const stats = useMemo(
        () => ({
            booked: appointments.filter((item) => item.status === "BOOKED").length,
            confirmed: appointments.filter((item) => item.status === "CONFIRMED").length,
            checkedIn: appointments.filter((item) => item.status === "CHECKED_IN").length,
            completed: appointments.filter((item) => item.status === "COMPLETED").length,
        }),
        [appointments]
    );

    function openModal(kind: ModalType, appointment?: Appointment) {
        setSelected(appointment || null);
        setModal(kind);
        setError("");
    }

    async function saveAppointment(payload: AppointmentPayload) {
        setSubmitting(true);
        setError("");

        try {
            const created = await createAppointment(payload);

            setModal(null);
            setSelected(null);
            setNotice(
                `Appointment ${created.appointmentNumber} booked successfully.`
            );

            setPage(1);

            // Refresh after the new booking is created.
            const result = await getAppointments({
                page: 1,
                limit: 10,
                search,
                status,
                from,
                to,
            });

            setAppointments(result.appointments || []);
            setTotal(result.pagination?.totalRecords ?? 0);
            setTotalPages(result.pagination?.totalPages ?? 1);
        } catch (e) {
            setError(
                e instanceof Error ? e.message : "Unable to create appointment."
            );
            throw e;
        } finally {
            setSubmitting(false);
        }
    }

    async function changeStatus(
        appointment: Appointment,
        nextStatus: AppointmentStatus
    ) {
        let cancellationReason: string | undefined;

        if (nextStatus === "CANCELLED") {
            cancellationReason = window.prompt(
                "Enter cancellation reason:"
            )?.trim();

            if (!cancellationReason) return;
        }

        try {
            setSubmitting(true);
            setError("");

            const updated = await updateAppointmentStatus(
                appointment._id,
                nextStatus,
                cancellationReason
            );

            setSelected(updated);
            setNotice(
                `Appointment status updated to ${statusLabels[nextStatus]}.`
            );

            await load();
        } catch (e) {
            setError(
                e instanceof Error ? e.message : "Unable to update appointment."
            );
        } finally {
            setSubmitting(false);
        }
    }

    function clearFilters() {
        setSearch("");
        setStatus("");
        setFrom("");
        setTo("");
        setPage(1);
    }

    return (
        <div className="min-h-screen space-y-6 bg-slate-50/70 p-4 sm:p-6 lg:p-8">
            {/* Header */}
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                    <div className="mb-1 flex items-center gap-2 text-sm font-medium text-emerald-700">
                        <span className="h-2 w-2 rounded-full bg-emerald-500" />
                        Hospital Management
                    </div>

                    <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                        OPD Appointments
                    </h1>

                    <p className="mt-1 text-sm text-slate-500">
                        Manage patient consultations, bookings and appointment status.
                    </p>
                </div>

                <button
                    onClick={() => openModal("create")}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700"
                >
                    <span className="text-lg leading-none">＋</span>
                    New Appointment
                </button>
            </div>

            {/* Alerts */}
            {notice && (
                <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
                    <span>{notice}</span>
                    <button
                        onClick={() => setNotice("")}
                        aria-label="Dismiss"
                        className="text-lg"
                    >
                        ×
                    </button>
                </div>
            )}

            {error && (
                <div className="flex items-center justify-between rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                    <span>{error}</span>
                    <button
                        onClick={() => setError("")}
                        aria-label="Dismiss"
                        className="text-lg"
                    >
                        ×
                    </button>
                </div>
            )}

            {/* Statistics */}
            <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
                {[
                    {
                        label: "Booked",
                        value: stats.booked,
                        icon: "◷",
                        tone: "text-blue-700 bg-blue-50",
                    },
                    {
                        label: "Confirmed",
                        value: stats.confirmed,
                        icon: "✓",
                        tone: "text-emerald-700 bg-emerald-50",
                    },
                    {
                        label: "Checked In",
                        value: stats.checkedIn,
                        icon: "●",
                        tone: "text-violet-700 bg-violet-50",
                    },
                    {
                        label: "Completed",
                        value: stats.completed,
                        icon: "✓",
                        tone: "text-slate-600 bg-slate-100",
                    },
                ].map((item) => (
                    <div
                        key={item.label}
                        className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:p-5"
                    >
                        <div className="flex items-start justify-between">
                            <p className="text-sm font-medium text-slate-500">
                                {item.label}
                            </p>
                            <span
                                className={`flex h-9 w-9 items-center justify-center rounded-xl text-lg ${item.tone}`}
                            >
                                {item.icon}
                            </span>
                        </div>

                        <p className="mt-3 text-2xl font-bold tabular-nums text-slate-900">
                            {item.value}
                        </p>
                        <p className="mt-1 text-xs text-slate-400">On this page</p>
                    </div>
                ))}
            </div>

            {/* Directory */}
            <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
                <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:p-5">
                    <div className="flex items-center justify-between">
                        <div>
                            <h2 className="font-semibold text-slate-900">
                                Appointment Directory
                            </h2>
                            <p className="mt-1 text-xs text-slate-500">
                                {total} records found
                            </p>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-5">
                        <input
                            className={inputClass}
                            placeholder="Search appointment or patient..."
                            value={search}
                            onChange={(e) => {
                                setSearch(e.target.value);
                                setPage(1);
                            }}
                        />

                        <select
                            className={inputClass}
                            value={status}
                            onChange={(e) => {
                                setStatus(e.target.value as AppointmentStatus | "");
                                setPage(1);
                            }}
                        >
                            <option value="">All statuses</option>
                            {Object.entries(statusLabels).map(([value, label]) => (
                                <option key={value} value={value}>
                                    {label}
                                </option>
                            ))}
                        </select>

                        <input
                            type="date"
                            className={inputClass}
                            value={from}
                            aria-label="From date"
                            onChange={(e) => {
                                setFrom(e.target.value);
                                setPage(1);
                            }}
                        />

                        <input
                            type="date"
                            className={inputClass}
                            value={to}
                            aria-label="To date"
                            min={from || undefined}
                            onChange={(e) => {
                                setTo(e.target.value);
                                setPage(1);
                            }}
                        />

                        <button
                            onClick={clearFilters}
                            className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
                        >
                            Clear Filters
                        </button>
                    </div>
                </div>

                {/* Table */}
                <div className="overflow-x-auto">
                    <table className="w-full min-w-[1050px] text-left text-sm">
                        <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                            <tr>
                                <th className="px-5 py-3.5 font-semibold">Appointment</th>
                                <th className="px-5 py-3.5 font-semibold">Patient</th>
                                <th className="px-5 py-3.5 font-semibold">Doctor</th>
                                <th className="px-5 py-3.5 font-semibold">Department</th>
                                <th className="px-5 py-3.5 font-semibold">Date / Time</th>
                                <th className="px-5 py-3.5 font-semibold">Status</th>
                                <th className="px-5 py-3.5 text-right font-semibold">
                                    Actions
                                </th>
                            </tr>
                        </thead>

                        <tbody className="divide-y divide-slate-100">
                            {loading ? (
                                <tr>
                                    <td
                                        colSpan={7}
                                        className="px-5 py-14 text-center text-slate-500"
                                    >
                                        Loading appointments...
                                    </td>
                                </tr>
                            ) : appointments.length === 0 ? (
                                <tr>
                                    <td colSpan={7} className="px-5 py-14 text-center">
                                        <div className="text-3xl">▤</div>
                                        <p className="mt-2 font-medium text-slate-700">
                                            No appointments found
                                        </p>
                                        <p className="mt-1 text-xs text-slate-400">
                                            Create an appointment or change your filters.
                                        </p>
                                    </td>
                                </tr>
                            ) : (
                                appointments.map((appointment) => (
                                    <tr
                                        key={appointment._id}
                                        className="transition hover:bg-slate-50/70"
                                    >
                                        <td className="px-5 py-4">
                                            <div className="font-semibold text-slate-800">
                                                {appointment.appointmentNumber}
                                            </div>
                                            <div className="mt-1 text-xs text-slate-400">
                                                Token #{appointment.tokenNumber}
                                            </div>
                                        </td>

                                        <td className="px-5 py-4">
                                            <div className="font-semibold text-slate-800">
                                                {getPatientName(appointment)}
                                            </div>
                                            <div className="mt-1 text-xs text-slate-400">
                                                {getPatientCode(appointment)}
                                            </div>
                                        </td>

                                        <td className="px-5 py-4 text-slate-600">
                                            {getDoctorName(appointment)}
                                        </td>

                                        <td className="px-5 py-4 text-slate-600">
                                            {getDepartmentName(appointment)}
                                        </td>

                                        <td className="px-5 py-4">
                                            <div className="text-slate-700">
                                                {formatDate(appointment.appointmentDate)}
                                            </div>
                                            <div className="mt-1 text-xs text-slate-400">
                                                {appointment.startTime} – {appointment.endTime}
                                            </div>
                                        </td>

                                        <td className="px-5 py-4">
                                            <span
                                                className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${statusStyles[appointment.status]}`}
                                            >
                                                {statusLabels[appointment.status]}
                                            </span>
                                        </td>

                                        <td className="px-5 py-4">
                                            <div className="flex justify-end gap-2">
                                                <button
                                                    onClick={() => openModal("details", appointment)}
                                                    className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                                                >
                                                    View
                                                </button>

                                                <button
                                                    onClick={() =>
                                                        window.location.assign(
                                                            `/dashboard/appointments/${appointment._id}`
                                                        )
                                                    }
                                                    className="rounded-lg border border-emerald-200 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-50"
                                                >
                                                    Manage
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>

                {/* Pagination */}
                <div className="flex flex-col gap-3 border-t border-slate-100 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                    <p className="text-xs text-slate-500">
                        Page {page} of {Math.max(1, totalPages)} · {total} total appointments
                    </p>

                    <div className="flex gap-2">
                        <button
                            disabled={page <= 1 || loading}
                            onClick={() => setPage((current) => current - 1)}
                            className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 disabled:opacity-40"
                        >
                            Previous
                        </button>

                        <button
                            disabled={page >= totalPages || loading}
                            onClick={() => setPage((current) => current + 1)}
                            className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 disabled:opacity-40"
                        >
                            Next
                        </button>
                    </div>
                </div>
            </section>

            {/* Modal */}
            {modal && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-3 backdrop-blur-[2px]"
                    onMouseDown={(e) => {
                        if (e.target === e.currentTarget) {
                            setModal(null);
                            setSelected(null);
                        }
                    }}
                >
                    <div className="max-h-[94vh] w-full max-w-6xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
                        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white px-5 py-4 sm:px-6">
                            <div>
                                <h3 className="font-semibold text-slate-900">
                                    {modal === "create"
                                        ? "Create New Appointment"
                                        : "Appointment Details"}
                                </h3>
                                <p className="mt-1 text-xs text-slate-500">
                                    {modal === "create"
                                        ? "Enter the patient and consultation information below."
                                        : selected?.appointmentNumber || "Appointment information"}
                                </p>
                            </div>

                            <button
                                onClick={() => {
                                    setModal(null);
                                    setSelected(null);
                                }}
                                className="rounded-lg p-2 text-xl text-slate-400 hover:bg-slate-100"
                                aria-label="Close"
                            >
                                ×
                            </button>
                        </div>

                        <div className="p-5 sm:p-6">
                            {modal === "create" ? (
                                <AppointmentForm
                                    onSubmit={saveAppointment}
                                    onCancel={() => setModal(null)}
                                    submitting={submitting}
                                />
                            ) : selected ? (
                                <div className="space-y-5">
                                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                        {[
                                            ["Appointment Number", selected.appointmentNumber],
                                            ["Token Number", `#${selected.tokenNumber}`],
                                            ["Patient", getPatientName(selected)],
                                            ["Patient UHID", getPatientCode(selected)],
                                            ["Doctor", getDoctorName(selected)],
                                            ["Department", getDepartmentName(selected)],
                                            ["Date", formatDate(selected.appointmentDate)],
                                            [
                                                "Time",
                                                `${selected.startTime} – ${selected.endTime}`,
                                            ],
                                            [
                                                "Appointment Type",
                                                selected.appointmentType === "NEW"
                                                    ? "New Consultation"
                                                    : "Follow-up",
                                            ],
                                            ["Reason", selected.reason || "—"],
                                        ].map(([label, value]) => (
                                            <div
                                                key={label}
                                                className="rounded-xl bg-slate-50 p-4"
                                            >
                                                <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                                                    {label}
                                                </p>
                                                <p className="mt-1 break-words text-sm font-semibold text-slate-800">
                                                    {value}
                                                </p>
                                            </div>
                                        ))}

                                        <div className="rounded-xl bg-slate-50 p-4">
                                            <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                                                Status
                                            </p>
                                            <span
                                                className={`mt-2 inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${statusStyles[selected.status]}`}
                                            >
                                                {statusLabels[selected.status]}
                                            </span>
                                        </div>

                                        <div className="rounded-xl bg-slate-50 p-4 sm:col-span-2">
                                            <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                                                Notes
                                            </p>
                                            <p className="mt-1 whitespace-pre-wrap text-sm font-medium text-slate-800">
                                                {selected.notes || "—"}
                                            </p>
                                        </div>
                                    </div>

                                    {![
                                        "COMPLETED",
                                        "CANCELLED",
                                        "NO_SHOW",
                                    ].includes(selected.status) && (
                                            <div className="border-t border-slate-100 pt-4">
                                                <h4 className="mb-3 text-sm font-semibold text-slate-800">
                                                    Appointment Actions
                                                </h4>

                                                <div className="flex flex-wrap gap-2">
                                                    {selected.status === "BOOKED" && (
                                                        <button
                                                            disabled={submitting}
                                                            onClick={() =>
                                                                void changeStatus(selected, "CONFIRMED")
                                                            }
                                                            className="rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                                                        >
                                                            Confirm
                                                        </button>
                                                    )}

                                                    {["BOOKED", "CONFIRMED"].includes(selected.status) && (
                                                        <button
                                                            disabled={submitting}
                                                            onClick={() =>
                                                                void changeStatus(selected, "CHECKED_IN")
                                                            }
                                                            className="rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-violet-700 disabled:opacity-50"
                                                        >
                                                            Check In
                                                        </button>
                                                    )}

                                                    {selected.status === "CHECKED_IN" && (
                                                        <button
                                                            disabled={submitting}
                                                            onClick={() =>
                                                                void changeStatus(selected, "COMPLETED")
                                                            }
                                                            className="rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                                                        >
                                                            Complete
                                                        </button>
                                                    )}

                                                    <button
                                                        disabled={submitting}
                                                        onClick={() =>
                                                            void changeStatus(selected, "CANCELLED")
                                                        }
                                                        className="rounded-xl border border-rose-200 px-4 py-2.5 text-sm font-semibold text-rose-600 hover:bg-rose-50 disabled:opacity-50"
                                                    >
                                                        Cancel Appointment
                                                    </button>
                                                </div>
                                            </div>
                                        )}

                                    <div className="flex justify-end border-t border-slate-100 pt-4">
                                        <button
                                            onClick={() => setModal(null)}
                                            className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
                                        >
                                            Close
                                        </button>
                                    </div>
                                </div>
                            ) : null}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
