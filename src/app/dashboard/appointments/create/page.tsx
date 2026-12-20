
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import AppointmentForm from "@/components/hospital/appointmentForm";
import {
    createAppointment,
    AppointmentPayload,
} from "@/lib/hospital-appointment-api";

export default function CreateAppointmentPage() {
    const router = useRouter();
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");

    const handleSubmit = async (payload: AppointmentPayload) => {
        try {
            setSubmitting(true);
            setError("");

            const appointment = await createAppointment(payload);

            router.push(
                `/dashboard/appointments/${appointment._id}`
            );
        } catch (err) {
            const message =
                err instanceof Error ? err.message : "Unable to book appointment";

            setError(message);
            throw err;
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="mx-auto max-w-5xl space-y-6 pb-10">
            <div>
                <button
                    onClick={() => router.back()}
                    className="mb-3 text-sm font-medium text-gray-500 hover:text-gray-900"
                >
                    ← Back to Appointments
                </button>

                <h1 className="text-2xl font-bold tracking-tight text-gray-900">
                    Create Appointment
                </h1>
                <p className="mt-1 text-sm text-gray-500">
                    Schedule a new OPD consultation for a patient.
                </p>
            </div>

            {error && (
                <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                    {error}
                </div>
            )}

            <AppointmentForm
                onSubmit={handleSubmit}
                onCancel={() =>
                    router.push("/dashboard/appointments")
                }
                submitting={submitting}
            />
        </div>
    );
}
