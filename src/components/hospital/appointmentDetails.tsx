
"use client";

import { useState } from "react";

import {
    Appointment,
    AppointmentStatus,
    AvailableSlot,
} from "@/lib/hospital-appointment-api";

interface Props {
    appointment: Appointment;
    onStatusChange: (
        status: AppointmentStatus,
        reason?: string
    ) => Promise<void>;
    onReschedule: (
        date: string,
        startTime: string
    ) => Promise<void>;
    slots: AvailableSlot[];
    loadingSlots: boolean;
    saving: boolean;
}

const getPatientName = (appointment: Appointment) => {
    const patient = appointment.patientId;

    if (typeof patient === "string") return patient;

    return (
        patient.name ||
        `${patient.firstName || ""} ${patient.lastName || ""}`.trim() ||
        "Patient"
    );
};

const getDoctorName = (appointment: Appointment) => {
    const doctor = appointment.doctorId;

    if (typeof doctor === "string") return doctor;

    return (
        `${doctor.firstName || ""} ${doctor.lastName || ""}`.trim() ||
        "Doctor"
    );
};

const getDepartmentName = (appointment: Appointment) => {
    const department = appointment.departmentId;

    if (typeof department === "string") return department;

    return department.name || department.departmentName || "Department";
};

const statusStyles: Record<AppointmentStatus, string> = {
    BOOKED: "bg-blue-100 text-blue-700",
    CONFIRMED: "bg-green-100 text-green-700",
    CHECKED_IN: "bg-purple-100 text-purple-700",
    COMPLETED: "bg-gray-100 text-gray-700",
    CANCELLED: "bg-red-100 text-red-700",
    NO_SHOW: "bg-amber-100 text-amber-700",
};

export default function AppointmentDetails({
    appointment,
    onStatusChange,
    onReschedule,
    slots,
    loadingSlots,
    saving,
}: Props) {
    const [showReschedule, setShowReschedule] = useState(false);
    const [newDate, setNewDate] = useState("");
    const [newTime, setNewTime] = useState("");
    const [cancellationReason, setCancellationReason] = useState("");
    const [showCancel, setShowCancel] = useState(false);

    const isFinal = [
        "COMPLETED",
        "CANCELLED",
        "NO_SHOW",
    ].includes(appointment.status);

    const handleReschedule = async (event: React.FormEvent) => {
        event.preventDefault();

        if (!newDate || !newTime) return;

        await onReschedule(newDate, newTime);

        setShowReschedule(false);
        setNewDate("");
        setNewTime("");
    };

    const handleCancel = async () => {
        if (!cancellationReason.trim()) return;

        await onStatusChange("CANCELLED", cancellationReason);
        setShowCancel(false);
        setCancellationReason("");
    };

    return (
        <div className="space-y-6">
            <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                    <div>
                        <p className="text-sm text-gray-500">Appointment Number</p>
                        <h2 className="mt-1 text-2xl font-bold text-gray-900">
                            {appointment.appointmentNumber}
                        </h2>
                        <p className="mt-1 text-sm text-gray-500">
                            Token Number: #{appointment.tokenNumber}
                        </p>
                    </div>

                    <span
                        className={`w-fit rounded-full px-4 py-2 text-xs font-semibold ${statusStyles[appointment.status]
                            }`}
                    >
                        {appointment.status.replace("_", " ")}
                    </span>
                </div>

                <div className="mt-6 grid gap-5 border-t border-gray-100 pt-6 sm:grid-cols-2 lg:grid-cols-3">
                    <div>
                        <p className="text-xs font-medium uppercase text-gray-400">
                            Patient
                        </p>
                        <p className="mt-2 font-semibold text-gray-900">
                            {getPatientName(appointment)}
                        </p>
                    </div>

                    <div>
                        <p className="text-xs font-medium uppercase text-gray-400">
                            Doctor
                        </p>
                        <p className="mt-2 font-semibold text-gray-900">
                            {getDoctorName(appointment)}
                        </p>
                    </div>

                    <div>
                        <p className="text-xs font-medium uppercase text-gray-400">
                            Department
                        </p>
                        <p className="mt-2 font-semibold text-gray-900">
                            {getDepartmentName(appointment)}
                        </p>
                    </div>

                    <div>
                        <p className="text-xs font-medium uppercase text-gray-400">
                            Appointment Date
                        </p>
                        <p className="mt-2 font-semibold text-gray-900">
                            {new Date(appointment.appointmentDate).toLocaleDateString(
                                "en-IN",
                                {
                                    day: "2-digit",
                                    month: "long",
                                    year: "numeric",
                                    timeZone: "UTC",
                                }
                            )}
                        </p>
                    </div>

                    <div>
                        <p className="text-xs font-medium uppercase text-gray-400">
                            Consultation Time
                        </p>
                        <p className="mt-2 font-semibold text-gray-900">
                            {appointment.startTime} – {appointment.endTime}
                        </p>
                    </div>

                    <div>
                        <p className="text-xs font-medium uppercase text-gray-400">
                            Appointment Type
                        </p>
                        <p className="mt-2 font-semibold text-gray-900">
                            {appointment.appointmentType === "NEW"
                                ? "New Consultation"
                                : "Follow-up"}
                        </p>
                    </div>
                </div>
            </section>

            <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6">
                <h3 className="font-semibold text-gray-900">
                    Consultation Information
                </h3>

                <div className="mt-4 space-y-4">
                    <div>
                        <p className="text-xs font-medium uppercase text-gray-400">
                            Reason for Visit
                        </p>
                        <p className="mt-1 text-sm text-gray-700">
                            {appointment.reason || "Not provided"}
                        </p>
                    </div>

                    <div>
                        <p className="text-xs font-medium uppercase text-gray-400">
                            Additional Notes
                        </p>
                        <p className="mt-1 whitespace-pre-wrap text-sm text-gray-700">
                            {appointment.notes || "No additional notes"}
                        </p>
                    </div>

                    {appointment.cancellationReason && (
                        <div>
                            <p className="text-xs font-medium uppercase text-red-500">
                                Cancellation Reason
                            </p>
                            <p className="mt-1 text-sm text-red-700">
                                {appointment.cancellationReason}
                            </p>
                        </div>
                    )}
                </div>
            </section>

            {!isFinal && (
                <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6">
                    <h3 className="font-semibold text-gray-900">
                        Appointment Actions
                    </h3>

                    <div className="mt-4 flex flex-wrap gap-3">
                        {appointment.status === "BOOKED" && (
                            <button
                                disabled={saving}
                                onClick={() => onStatusChange("CONFIRMED")}
                                className="rounded-xl bg-green-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-green-700 disabled:opacity-50"
                            >
                                Confirm
                            </button>
                        )}

                        {["BOOKED", "CONFIRMED"].includes(appointment.status) && (
                            <button
                                disabled={saving}
                                onClick={() => onStatusChange("CHECKED_IN")}
                                className="rounded-xl bg-purple-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-purple-700 disabled:opacity-50"
                            >
                                Check In
                            </button>
                        )}

                        {appointment.status === "CHECKED_IN" && (
                            <button
                                disabled={saving}
                                onClick={() => onStatusChange("COMPLETED")}
                                className="rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                            >
                                Complete
                            </button>
                        )}

                        <button
                            disabled={saving}
                            onClick={() => setShowReschedule(!showReschedule)}
                            className="rounded-xl border border-gray-300 px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                        >
                            Reschedule
                        </button>

                        <button
                            disabled={saving}
                            onClick={() => setShowCancel(!showCancel)}
                            className="rounded-xl border border-red-200 px-4 py-2.5 text-sm font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
                        >
                            Cancel Appointment
                        </button>
                    </div>

                    {showCancel && (
                        <div className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4">
                            <label className="mb-2 block text-sm font-medium text-red-800">
                                Cancellation Reason
                            </label>

                            <textarea
                                value={cancellationReason}
                                onChange={(e) => setCancellationReason(e.target.value)}
                                rows={3}
                                maxLength={500}
                                placeholder="Enter reason for cancellation"
                                className="w-full rounded-lg border border-red-200 bg-white p-3 text-sm outline-none focus:border-red-500"
                            />

                            <div className="mt-3 flex gap-2">
                                <button
                                    disabled={saving || !cancellationReason.trim()}
                                    onClick={handleCancel}
                                    className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
                                >
                                    Confirm Cancellation
                                </button>

                                <button
                                    onClick={() => setShowCancel(false)}
                                    className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm"
                                >
                                    Close
                                </button>
                            </div>
                        </div>
                    )}

                    {showReschedule && (
                        <form
                            onSubmit={handleReschedule}
                            className="mt-5 rounded-xl border border-blue-200 bg-blue-50 p-4"
                        >
                            <h4 className="mb-4 text-sm font-semibold text-blue-900">
                                Reschedule Appointment
                            </h4>

                            <div className="grid gap-4 sm:grid-cols-2">
                                <div>
                                    <label className="mb-2 block text-sm font-medium text-gray-700">
                                        New Date
                                    </label>
                                    <input
                                        type="date"
                                        required
                                        min={new Date().toLocaleDateString("en-CA")}
                                        value={newDate}
                                        onChange={(e) => {
                                            setNewDate(e.target.value);
                                            setNewTime("");
                                        }}
                                        className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm"
                                    />
                                </div>

                                <div>
                                    <label className="mb-2 block text-sm font-medium text-gray-700">
                                        Available Time
                                    </label>
                                    <select
                                        required
                                        value={newTime}
                                        disabled={!newDate || loadingSlots}
                                        onChange={(e) => setNewTime(e.target.value)}
                                        className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm"
                                    >
                                        <option value="">
                                            {loadingSlots ? "Loading..." : "Select time"}
                                        </option>

                                        {slots
                                            .filter((slot) => slot.available)
                                            .map((slot) => (
                                                <option
                                                    key={slot.startTime}
                                                    value={slot.startTime}
                                                >
                                                    {slot.startTime} – {slot.endTime}
                                                </option>
                                            ))}
                                    </select>
                                </div>
                            </div>

                            {newDate && !loadingSlots && slots.length === 0 && (
                                <p className="mt-3 text-sm text-amber-700">
                                    No available slots for this date.
                                </p>
                            )}

                            <div className="mt-4 flex gap-2">
                                <button
                                    type="submit"
                                    disabled={saving || loadingSlots || !newTime}
                                    className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
                                >
                                    Save New Schedule
                                </button>

                                <button
                                    type="button"
                                    onClick={() => setShowReschedule(false)}
                                    className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm"
                                >
                                    Close
                                </button>
                            </div>
                        </form>
                    )}
                </section>
            )}
        </div>
    );
}
