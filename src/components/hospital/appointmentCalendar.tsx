
"use client";

import { Appointment } from "@/lib/hospital-appointment-api";
import { useMemo, useState } from "react";


interface Props {
    appointments: Appointment[];
    onSelect: (appointment: Appointment) => void;
}

const getDateKey = (date: Date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
};

const getStatusClass = (status: string) => {
    const styles: Record<string, string> = {
        BOOKED: "bg-blue-100 text-blue-700",
        CONFIRMED: "bg-green-100 text-green-700",
        CHECKED_IN: "bg-purple-100 text-purple-700",
        COMPLETED: "bg-gray-100 text-gray-700",
        CANCELLED: "bg-red-100 text-red-700",
        NO_SHOW: "bg-amber-100 text-amber-700",
    };

    return styles[status] || "bg-gray-100 text-gray-700";
};

export default function AppointmentCalendar({
    appointments,
    onSelect,
}: Props) {
    const [currentMonth, setCurrentMonth] = useState(() => {
        const now = new Date();
        return new Date(now.getFullYear(), now.getMonth(), 1);
    });

    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();

    const days = useMemo(() => {
        const firstDay = new Date(year, month, 1).getDay();
        const totalDays = new Date(year, month + 1, 0).getDate();

        return [
            ...Array(firstDay).fill(null),
            ...Array.from({ length: totalDays }, (_, index) => index + 1),
        ];
    }, [year, month]);

    const appointmentsByDate = useMemo(() => {
        const map = new Map<string, Appointment[]>();

        appointments.forEach((appointment) => {
            const key = appointment.appointmentDate.slice(0, 10);
            const existing = map.get(key) || [];
            existing.push(appointment);
            map.set(key, existing);
        });

        return map;
    }, [appointments]);

    const monthLabel = currentMonth.toLocaleDateString("en-IN", {
        month: "long",
        year: "numeric",
    });

    const changeMonth = (direction: number) => {
        setCurrentMonth(
            new Date(year, month + direction, 1)
        );
    };

    return (
        <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm sm:p-6">
            <div className="mb-6 flex items-center justify-between">
                <div>
                    <h2 className="text-lg font-semibold text-gray-900">
                        Appointment Calendar
                    </h2>
                    <p className="text-sm text-gray-500">{monthLabel}</p>
                </div>

                <div className="flex gap-2">
                    <button
                        onClick={() => changeMonth(-1)}
                        className="rounded-lg border border-gray-200 px-3 py-2 text-gray-600 hover:bg-gray-50"
                        aria-label="Previous month"
                    >
                        ←
                    </button>

                    <button
                        onClick={() => changeMonth(1)}
                        className="rounded-lg border border-gray-200 px-3 py-2 text-gray-600 hover:bg-gray-50"
                        aria-label="Next month"
                    >
                        →
                    </button>
                </div>
            </div>

            <div className="grid grid-cols-7 gap-1 text-center">
                {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(
                    (day) => (
                        <div
                            key={day}
                            className="py-2 text-xs font-semibold text-gray-500"
                        >
                            {day}
                        </div>
                    )
                )}

                {days.map((day, index) => {
                    if (!day) {
                        return <div key={`empty-${index}`} />;
                    }

                    const date = new Date(year, month, day);
                    const key = getDateKey(date);
                    const dayAppointments = appointmentsByDate.get(key) || [];
                    const isToday = key === getDateKey(new Date());

                    return (
                        <div
                            key={key}
                            className={`min-h-24 rounded-lg border p-1 text-left sm:min-h-32 sm:p-2 ${isToday
                                ? "border-blue-400 bg-blue-50/50"
                                : "border-gray-100"
                                }`}
                        >
                            <span
                                className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-medium ${isToday
                                    ? "bg-blue-600 text-white"
                                    : "text-gray-700"
                                    }`}
                            >
                                {day}
                            </span>

                            <div className="mt-1 space-y-1">
                                {dayAppointments.slice(0, 3).map((appointment) => (
                                    <button
                                        key={appointment._id}
                                        onClick={() => onSelect(appointment)}
                                        className={`block w-full truncate rounded px-1 py-1 text-left text-[10px] font-medium sm:text-xs ${getStatusClass(
                                            appointment.status
                                        )}`}
                                        title={`${appointment.startTime} - ${appointment.appointmentNumber}`}
                                    >
                                        {appointment.startTime} · #{appointment.tokenNumber}
                                    </button>
                                ))}

                                {dayAppointments.length > 3 && (
                                    <p className="px-1 text-[10px] text-gray-500">
                                        +{dayAppointments.length - 3} more
                                    </p>
                                )}
                            </div>
                        </div>
                    );
                })}
            </div>

            <div className="mt-4 flex flex-wrap gap-3">
                {[
                    ["Booked", "bg-blue-100"],
                    ["Confirmed", "bg-green-100"],
                    ["Checked-in", "bg-purple-100"],
                    ["Completed", "bg-gray-200"],
                    ["Cancelled", "bg-red-100"],
                ].map(([label, color]) => (
                    <div key={label} className="flex items-center gap-2 text-xs text-gray-600">
                        <span className={`h-2.5 w-2.5 rounded-full ${color}`} />
                        {label}
                    </div>
                ))}
            </div>
        </div>
    );
}
