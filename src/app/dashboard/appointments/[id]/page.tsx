
"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";

import AppointmentDetails from "@/components/hospital/appointmentDetails";

import {
    Appointment,
    AppointmentStatus,
    AvailableSlot,
    getAppointmentById,
    getAvailableSlots,
    rescheduleAppointment,
    updateAppointmentStatus,
} from "@/lib/hospital-appointment-api";

export default function AppointmentDetailsPage() {
    const params = useParams();
    const router = useRouter();

    const id = params.id as string;

    const [appointment, setAppointment] = useState<Appointment | null>(null);
    const [slots, setSlots] = useState<AvailableSlot[]>([]);
    const [loadingSlots, setLoadingSlots] = useState(false);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");

    const loadAppointment = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const result = await getAppointmentById(id);
            setAppointment(result);
        } catch (err) {
            setError(
                err instanceof Error ? err.message : "Unable to load appointment"
            );
        } finally {
            setLoading(false);
        }
    }, [id]);

    useEffect(() => {
        if (id) loadAppointment();
    }, [id, loadAppointment]);

    const handleStatusChange = async (
        status: AppointmentStatus,
        reason?: string
    ) => {
        if (!appointment) return;

        try {
            setSaving(true);
            setError("");

            const updated = await updateAppointmentStatus(
                appointment._id,
                status,
                reason
            );

            setAppointment(updated);
        } catch (err) {
            setError(
                err instanceof Error ? err.message : "Unable to update status"
            );
            throw err;
        } finally {
            setSaving(false);
        }
    };

    const handleReschedule = async (
        date: string,
        startTime: string
    ) => {
        if (!appointment) return;

        try {
            setSaving(true);
            setError("");

            const updated = await rescheduleAppointment(
                appointment._id,
                date,
                startTime
            );

            setAppointment(updated);
        } catch (err) {
            setError(
                err instanceof Error ? err.message : "Unable to reschedule"
            );
            throw err;
        } finally {
            setSaving(false);
        }
    };

    const handleLoadSlots = useCallback(async () => {
        if (!appointment || !appointment.doctorId) return;

        // Slot loading is triggered when the user selects a new date.
        // The child component's date input is connected through this helper below.
    }, [appointment]);

    // Keep this callback ready for date selection.
    const loadSlotsForDate = async (date: string) => {
        if (!appointment) return;

        const doctorId =
            typeof appointment.doctorId === "string"
                ? appointment.doctorId
                : appointment.doctorId._id;

        try {
            setLoadingSlots(true);
            setSlots(await getAvailableSlots(doctorId, date));
        } catch (err) {
            setSlots([]);
            setError(
                err instanceof Error ? err.message : "Unable to load available slots"
            );
        } finally {
            setLoadingSlots(false);
        }
    };

    if (loading) {
        return (
            <div className="p-10 text-center text-sm text-gray-500">
                Loading appointment...
            </div>
        );
    }

    if (!appointment) {
        return (
            <div className="rounded-2xl border border-gray-200 bg-white p-10 text-center">
                <h2 className="font-semibold text-gray-900">
                    Appointment not found
                </h2>
                {error && (
                    <p className="mt-2 text-sm text-red-600">{error}</p>
                )}
                <button
                    onClick={() => router.push("/dashboard/appointments")}
                    className="mt-5 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white"
                >
                    Back to Appointments
                </button>
            </div>
        );
    }

    return (
        <div className="mx-auto max-w-5xl space-y-6 pb-10">
            <div>
                <button
                    onClick={() => router.push("/dashboard/appointments")}
                    className="mb-3 text-sm font-medium text-gray-500 hover:text-gray-900"
                >
                    ← Back to Appointments
                </button>

                <h1 className="text-2xl font-bold tracking-tight text-gray-900">
                    Appointment Details
                </h1>

                <p className="mt-1 text-sm text-gray-500">
                    View and manage appointment information.
                </p>
            </div>

            {error && (
                <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                    {error}
                </div>
            )}

            <AppointmentDetails
                appointment={appointment}
                onStatusChange={handleStatusChange}
                onReschedule={handleReschedule}
                slots={slots}
                loadingSlots={loadingSlots}
                saving={saving}
            />
        </div>
    );
}
