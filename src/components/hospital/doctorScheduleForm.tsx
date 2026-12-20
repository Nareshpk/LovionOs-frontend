
"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
    CalendarDays,
    Clock,
    Plus,
    Trash2,
    Copy,
    Check,
    Search,
    UserRound,
} from "lucide-react";

import {
    getDoctors,
    type BulkSchedulePayload,
    type BulkDaySchedule,
    type DayOfWeek,
    type ScheduleBreak,
} from "@/lib/hospital-doctor-schedule-api";

type DoctorOption = {
    _id: string;
    firstName: string;
    lastName: string;
    doctorCode?: string;
    specialization?: string;
};

type TimingMode = "SAME" | "DIFFERENT";

type PeriodMode =
    | "THIS_WEEK"
    | "NEXT_WEEK"
    | "THIS_MONTH"
    | "NEXT_MONTH"
    | "CUSTOM";

type DayConfig = {
    enabled: boolean;
    startTime: string;
    endTime: string;
    slotDurationMinutes: number;
    breaks: ScheduleBreak[];
};

type Props = {
    onSubmit: (payload: BulkSchedulePayload) => Promise<void>;
    onCancel: () => void;
    submitting?: boolean;
};

const DAYS: { value: DayOfWeek; label: string; short: string }[] = [
    { value: "MONDAY", label: "Monday", short: "Mon" },
    { value: "TUESDAY", label: "Tuesday", short: "Tue" },
    { value: "WEDNESDAY", label: "Wednesday", short: "Wed" },
    { value: "THURSDAY", label: "Thursday", short: "Thu" },
    { value: "FRIDAY", label: "Friday", short: "Fri" },
    { value: "SATURDAY", label: "Saturday", short: "Sat" },
    { value: "SUNDAY", label: "Sunday", short: "Sun" },
];

const defaultConfig = (): DayConfig => ({
    enabled: false,
    startTime: "09:00",
    endTime: "18:00",
    slotDurationMinutes: 15,
    breaks: [],
});

const pad = (value: number) => String(value).padStart(2, "0");

const toDateInput = (date: Date) =>
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

// Returns the date that is 6 days after the selected start date (7 days inclusive).
const addDaysToDateInput = (dateValue: string, days: number) => {
    if (!dateValue) return "";
    const [year, month, day] = dateValue.split("-").map(Number);
    const date = new Date(year, month - 1, day);
    date.setDate(date.getDate() + days);
    return toDateInput(date);
};

const mondayOf = (date: Date) => {
    const result = new Date(date);
    const day = (result.getDay() + 6) % 7;
    result.setDate(result.getDate() - day);
    result.setHours(0, 0, 0, 0);
    return result;
};

const getPeriodDates = (period: PeriodMode) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (period === "THIS_WEEK") {
        const from = mondayOf(today);
        const to = new Date(from);
        to.setDate(to.getDate() + 6);
        return { from: toDateInput(from), to: toDateInput(to) };
    }

    if (period === "NEXT_WEEK") {
        const from = mondayOf(today);
        from.setDate(from.getDate() + 7);
        const to = new Date(from);
        to.setDate(to.getDate() + 6);
        return { from: toDateInput(from), to: toDateInput(to) };
    }

    if (period === "THIS_MONTH") {
        const from = new Date(today.getFullYear(), today.getMonth(), 1);
        const to = new Date(today.getFullYear(), today.getMonth() + 1, 0);
        return { from: toDateInput(from), to: toDateInput(to) };
    }

    if (period === "NEXT_MONTH") {
        const from = new Date(today.getFullYear(), today.getMonth() + 1, 1);
        const to = new Date(today.getFullYear(), today.getMonth() + 2, 0);
        return { from: toDateInput(from), to: toDateInput(to) };
    }

    return { from: toDateInput(today), to: toDateInput(today) };
};

export default function DoctorScheduleForm({
    onSubmit,
    onCancel,
    submitting = false,
}: Props) {
    const [doctors, setDoctors] = useState<DoctorOption[]>([]);
    const [doctorId, setDoctorId] = useState("");
    const [doctorLoading, setDoctorLoading] = useState(true);
    const [doctorSearch, setDoctorSearch] = useState("");
    const [showDoctorOptions, setShowDoctorOptions] = useState(false);

    const [period, setPeriod] = useState<PeriodMode>("NEXT_WEEK");
    const initialDates = getPeriodDates("NEXT_WEEK");

    const [effectiveFrom, setEffectiveFrom] = useState(initialDates.from);
    const [effectiveTo, setEffectiveTo] = useState(initialDates.to);

    const [timingMode, setTimingMode] = useState<TimingMode>("SAME");

    const [sameConfig, setSameConfig] = useState<DayConfig>({
        ...defaultConfig(),
        enabled: true,
    });

    const [dayConfigs, setDayConfigs] = useState<
        Record<DayOfWeek, DayConfig>
    >({
        MONDAY: { ...defaultConfig(), enabled: true },
        TUESDAY: { ...defaultConfig(), enabled: true },
        WEDNESDAY: { ...defaultConfig(), enabled: true },
        THURSDAY: { ...defaultConfig(), enabled: true },
        FRIDAY: { ...defaultConfig(), enabled: true },
        SATURDAY: { ...defaultConfig(), enabled: true },
        SUNDAY: defaultConfig(),
    });

    const [error, setError] = useState("");

    useEffect(() => {
        const loadDoctors = async () => {
            try {
                const result = await getDoctors({
                    page: 1,
                    limit: 100,
                    status: "ACTIVE",
                });

                setDoctors((result.doctors || []) as DoctorOption[]);
            } catch (err) {
                setError(
                    err instanceof Error ? err.message : "Unable to load doctors."
                );
            } finally {
                setDoctorLoading(false);
            }
        };

        loadDoctors();
    }, []);

    const selectedDays = useMemo(
        () => DAYS.filter((day) => dayConfigs[day.value].enabled),
        [dayConfigs]
    );

    const filteredDoctors = useMemo(() => {
        const search = doctorSearch.trim().toLowerCase();
        if (!search) return doctors;

        return doctors.filter((doctor) => {
            const fullName = `Dr. ${doctor.firstName} ${doctor.lastName}`.toLowerCase();
            const code = (doctor.doctorCode || "").toLowerCase();
            const specialization = (doctor.specialization || "").toLowerCase();
            return (
                fullName.includes(search) ||
                code.includes(search) ||
                specialization.includes(search)
            );
        });
    }, [doctors, doctorSearch]);

    const selectedDoctor = doctors.find((doctor) => doctor._id === doctorId);

    const changePeriod = (value: PeriodMode) => {
        setPeriod(value);

        if (value !== "CUSTOM") {
            const dates = getPeriodDates(value);
            setEffectiveFrom(dates.from);
            setEffectiveTo(dates.to);
        }
    };

    const toggleDay = (day: DayOfWeek) => {
        setDayConfigs((current) => ({
            ...current,
            [day]: {
                ...current[day],
                enabled: !current[day].enabled,
            },
        }));
    };

    const updateSameConfig = (changes: Partial<DayConfig>) => {
        setSameConfig((current) => ({ ...current, ...changes }));
    };

    const updateDayConfig = (
        day: DayOfWeek,
        changes: Partial<DayConfig>
    ) => {
        setDayConfigs((current) => ({
            ...current,
            [day]: {
                ...current[day],
                ...changes,
            },
        }));
    };

    const addBreak = (day?: DayOfWeek) => {
        const newBreak: ScheduleBreak = {
            label: "Lunch Break",
            startTime: "13:00",
            endTime: "14:00",
        };

        if (timingMode === "SAME") {
            updateSameConfig({
                breaks: [...sameConfig.breaks, newBreak],
            });
        } else if (day) {
            const config = dayConfigs[day];
            updateDayConfig(day, {
                breaks: [...config.breaks, newBreak],
            });
        }
    };

    const updateBreak = (
        index: number,
        changes: Partial<ScheduleBreak>,
        day?: DayOfWeek
    ) => {
        if (timingMode === "SAME") {
            updateSameConfig({
                breaks: sameConfig.breaks.map((item, i) =>
                    i === index ? { ...item, ...changes } : item
                ),
            });
        } else if (day) {
            const config = dayConfigs[day];
            updateDayConfig(day, {
                breaks: config.breaks.map((item, i) =>
                    i === index ? { ...item, ...changes } : item
                ),
            });
        }
    };

    const removeBreak = (index: number, day?: DayOfWeek) => {
        if (timingMode === "SAME") {
            updateSameConfig({
                breaks: sameConfig.breaks.filter((_, i) => i !== index),
            });
        } else if (day) {
            updateDayConfig(day, {
                breaks: dayConfigs[day].breaks.filter((_, i) => i !== index),
            });
        }
    };

    const copyMondayToWeekdays = () => {
        const monday = dayConfigs.MONDAY;

        setDayConfigs((current) => {
            const updated = { ...current };

            DAYS.slice(1, 6).forEach(({ value }) => {
                updated[value] = {
                    ...monday,
                    enabled: true,
                    breaks: monday.breaks.map((item) => ({ ...item })),
                };
            });

            return updated;
        });
    };

    const validateConfig = (
        config: DayConfig,
        label: string
    ): string | null => {
        if (!config.startTime || !config.endTime) {
            return `${label}: Please enter working hours.`;
        }

        if (config.startTime >= config.endTime) {
            return `${label}: End time must be after start time.`;
        }

        if (
            !Number.isInteger(config.slotDurationMinutes) ||
            config.slotDurationMinutes < 5 ||
            config.slotDurationMinutes > 120
        ) {
            return `${label}: Slot duration must be between 5 and 120 minutes.`;
        }

        const start = config.startTime;
        const end = config.endTime;

        const sortedBreaks = [...config.breaks].sort((a, b) =>
            a.startTime.localeCompare(b.startTime)
        );

        let previousEnd = start;

        for (const item of sortedBreaks) {
            if (
                !item.startTime ||
                !item.endTime ||
                item.startTime >= item.endTime ||
                item.startTime < start ||
                item.endTime > end ||
                item.startTime < previousEnd
            ) {
                return `${label}: Please check break timings. Breaks must be inside working hours and cannot overlap.`;
            }

            previousEnd = item.endTime;
        }

        return null;
    };

    const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setError("");

        if (!doctorId) {
            setError("Please select a doctor.");
            return;
        }

        if (!effectiveFrom || !effectiveTo || effectiveFrom > effectiveTo) {
            setError("Please select a valid schedule date range.");
            return;
        }

        if (selectedDays.length === 0) {
            setError("Please select at least one working day.");
            return;
        }

        const days: BulkDaySchedule[] = [];

        for (const day of selectedDays) {
            const config =
                timingMode === "SAME" ? sameConfig : dayConfigs[day.value];

            const validation = validateConfig(config, day.label);

            if (validation) {
                setError(validation);
                return;
            }

            days.push({
                dayOfWeek: day.value,
                startTime: config.startTime,
                endTime: config.endTime,
                slotDurationMinutes: config.slotDurationMinutes,
                breaks: config.breaks,
            });
        }

        const payload: BulkSchedulePayload = {
            doctorId,
            effectiveFrom,
            effectiveTo,
            days,
        };

        try {
            await onSubmit(payload);
        } catch (err) {
            setError(
                err instanceof Error ? err.message : "Unable to save schedules."
            );
        }
    };

    const renderBreaks = (config: DayConfig, day?: DayOfWeek) => (
        <div className="space-y-2">
            {config.breaks.map((item, index) => (
                <div
                    key={index}
                    className="grid grid-cols-1 gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 sm:grid-cols-[1fr_1fr_1fr_auto]"
                >
                    <input
                        value={item.label}
                        onChange={(event) =>
                            updateBreak(index, { label: event.target.value }, day)
                        }
                        placeholder="Break name"
                        className="min-w-0 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-teal-500"
                    />

                    <input
                        type="time"
                        value={item.startTime}
                        onChange={(event) =>
                            updateBreak(index, { startTime: event.target.value }, day)
                        }
                        className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-teal-500"
                    />

                    <input
                        type="time"
                        value={item.endTime}
                        onChange={(event) =>
                            updateBreak(index, { endTime: event.target.value }, day)
                        }
                        className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-teal-500"
                    />

                    <button
                        type="button"
                        onClick={() => removeBreak(index, day)}
                        className="grid h-9 w-9 place-items-center rounded-lg text-red-500 hover:bg-red-50"
                        aria-label="Remove break"
                    >
                        <Trash2 size={16} />
                    </button>
                </div>
            ))}

            <button
                type="button"
                onClick={() => addBreak(day)}
                className="inline-flex items-center gap-2 text-xs font-bold text-teal-700 hover:text-teal-900"
            >
                <Plus size={15} />
                Add Break
            </button>
        </div>
    );

    const renderTimingFields = (config: DayConfig, day?: DayOfWeek) => {
        const update = (changes: Partial<DayConfig>) => {
            if (timingMode === "SAME") {
                updateSameConfig(changes);
            } else if (day) {
                updateDayConfig(day, changes);
            }
        };

        return (
            <div className="space-y-4">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div>
                        <label className="mb-1.5 block text-xs font-semibold text-slate-600">
                            Start Time
                        </label>
                        <input
                            type="time"
                            value={config.startTime}
                            onChange={(event) =>
                                update({ startTime: event.target.value })
                            }
                            className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
                        />
                    </div>

                    <div>
                        <label className="mb-1.5 block text-xs font-semibold text-slate-600">
                            End Time
                        </label>
                        <input
                            type="time"
                            value={config.endTime}
                            onChange={(event) =>
                                update({ endTime: event.target.value })
                            }
                            className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
                        />
                    </div>

                    <div>
                        <label className="mb-1.5 block text-xs font-semibold text-slate-600">
                            Slot Duration
                        </label>
                        <select
                            value={config.slotDurationMinutes}
                            onChange={(event) =>
                                update({
                                    slotDurationMinutes: Number(event.target.value),
                                })
                            }
                            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-teal-500"
                        >
                            {[5, 10, 15, 20, 30, 45, 60, 90, 120].map((value) => (
                                <option key={value} value={value}>
                                    {value} minutes
                                </option>
                            ))}
                        </select>
                    </div>
                </div>

                <div>
                    <div className="mb-2 flex items-center gap-2 text-sm font-bold text-slate-700">
                        <Clock size={16} />
                        Breaks
                    </div>
                    {renderBreaks(config, day)}
                </div>
            </div>
        );
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-[0.9fr_1.1fr]">
                {/* LEFT COLUMN: Doctor, period and working days */}
                <div className="space-y-5">
                    <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
                        <div className="mb-4 flex items-center gap-2">
                            <span className="grid h-9 w-9 place-items-center rounded-xl bg-teal-50 text-teal-700">
                                <UserRound size={18} />
                            </span>
                            <div>
                                <h3 className="text-sm font-bold text-slate-800">Doctor Information</h3>
                                <p className="text-xs text-slate-500">Search and select a doctor</p>
                            </div>
                        </div>

                        <label className="mb-2 block text-xs font-semibold text-slate-600">
                            Select Doctor <span className="text-red-500">*</span>
                        </label>
                        <div className="relative">
                            <Search size={17} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                            <input
                                type="text"
                                value={showDoctorOptions ? doctorSearch : selectedDoctor ? `Dr. ${selectedDoctor.firstName} ${selectedDoctor.lastName}` : doctorSearch}
                                onChange={(event) => {
                                    setDoctorSearch(event.target.value);
                                    setDoctorId("");
                                    setShowDoctorOptions(true);
                                }}
                                onFocus={() => {
                                    setDoctorSearch("");
                                    setShowDoctorOptions(true);
                                }}
                                onBlur={() => {
                                    window.setTimeout(() => setShowDoctorOptions(false), 150);
                                }}
                                disabled={doctorLoading}
                                placeholder={doctorLoading ? "Loading doctors..." : "Search doctor name, code or specialization..."}
                                autoComplete="off"
                                className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-10 pr-4 text-sm outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-100 disabled:bg-slate-50"
                            />

                            {showDoctorOptions && (
                                <div className="absolute z-50 mt-2 max-h-64 w-full overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-xl">
                                    {filteredDoctors.length > 0 ? (
                                        filteredDoctors.map((doctor) => (
                                            <button
                                                key={doctor._id}
                                                type="button"
                                                onMouseDown={(event) => event.preventDefault()}
                                                onClick={() => {
                                                    setDoctorId(doctor._id);
                                                    setDoctorSearch("");
                                                    setShowDoctorOptions(false);
                                                }}
                                                className="flex w-full flex-col border-b border-slate-100 px-4 py-3 text-left transition last:border-0 hover:bg-teal-50"
                                            >
                                                <span className="text-sm font-semibold text-slate-800">
                                                    Dr. {doctor.firstName} {doctor.lastName}
                                                </span>
                                                <span className="mt-1 text-xs text-slate-500">
                                                    {doctor.doctorCode || "No Code"}
                                                    {doctor.specialization ? ` • ${doctor.specialization}` : ""}
                                                </span>
                                            </button>
                                        ))
                                    ) : (
                                        <p className="px-4 py-5 text-center text-sm text-slate-500">
                                            {doctorLoading ? "Loading doctors..." : "No doctors found"}
                                        </p>
                                    )}
                                </div>
                            )}
                        </div>

                        {selectedDoctor && (
                            <div className="mt-3 rounded-xl border border-teal-100 bg-teal-50/70 p-3">
                                <p className="text-xs font-semibold text-teal-800">Selected Doctor</p>
                                <p className="mt-1 text-sm font-bold text-slate-800">
                                    Dr. {selectedDoctor.firstName} {selectedDoctor.lastName}
                                </p>
                                <p className="mt-1 text-xs text-slate-600">
                                    {selectedDoctor.doctorCode || "No doctor code"}
                                    {selectedDoctor.specialization ? ` • ${selectedDoctor.specialization}` : ""}
                                </p>
                            </div>
                        )}
                    </section>

                    {/* Schedule Period */}
                    <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
                        <div className="mb-4 flex items-center gap-2">
                            <span className="grid h-9 w-9 place-items-center rounded-xl bg-teal-50 text-teal-700">
                                <CalendarDays size={18} />
                            </span>
                            <div>
                                <h3 className="text-sm font-bold text-slate-800">Schedule Period</h3>
                                <p className="text-xs text-slate-500">Choose when this schedule is active</p>
                            </div>
                        </div>

                        <label className="mb-2 block text-xs font-semibold text-slate-600">Select Period</label>
                        <select
                            value={period}
                            onChange={(event) => changePeriod(event.target.value as PeriodMode)}
                            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
                        >
                            <option value="THIS_WEEK">This Week</option>
                            <option value="NEXT_WEEK">Next Week</option>
                            <option value="THIS_MONTH">This Month</option>
                            <option value="NEXT_MONTH">Next Month</option>
                            <option value="CUSTOM">Custom Date Range</option>
                        </select>

                        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <div>
                                <label className="mb-1.5 block text-xs font-semibold text-slate-600">Effective From</label>
                                <input
                                    type="date"
                                    value={effectiveFrom}
                                    onChange={(event) => {
                                        const nextEffectiveFrom = event.target.value;
                                        setPeriod("CUSTOM");
                                        setEffectiveFrom(nextEffectiveFrom);

                                        // Automatically set a 7-day inclusive range.
                                        // Effective To remains editable by the user afterward.
                                        setEffectiveTo(addDaysToDateInput(nextEffectiveFrom, 6));
                                    }}
                                    className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-teal-500"
                                />
                            </div>
                            <div>
                                <label className="mb-1.5 block text-xs font-semibold text-slate-600">Effective To</label>
                                <input
                                    type="date"
                                    value={effectiveTo}
                                    min={effectiveFrom}
                                    onChange={(event) => {
                                        setPeriod("CUSTOM");
                                        setEffectiveTo(event.target.value);
                                    }}
                                    className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-teal-500"
                                />
                            </div>
                        </div>
                        <p className="mt-3 text-xs leading-5 text-slate-500">
                            Selected weekday schedules will repeat only within this date range.
                        </p>
                    </section>

                    {/* Working Days */}
                    <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
                        <div className="mb-4 flex items-center justify-between gap-3">
                            <div>
                                <h3 className="text-sm font-bold text-slate-800">Working Days</h3>
                                <p className="mt-1 text-xs text-slate-500">Choose the doctor&apos;s available days</p>
                            </div>
                            <span className="shrink-0 rounded-lg bg-teal-50 px-3 py-1.5 text-xs font-bold text-teal-700">
                                {selectedDays.length} selected
                            </span>
                        </div>

                        <div className="grid grid-cols-4 gap-2 sm:grid-cols-7">
                            {DAYS.map((day) => {
                                const selected = dayConfigs[day.value].enabled;
                                return (
                                    <button
                                        key={day.value}
                                        type="button"
                                        aria-pressed={selected}
                                        onClick={() => toggleDay(day.value)}
                                        className={`flex flex-col items-center gap-2 rounded-xl border px-2 py-3 transition ${selected
                                            ? "border-teal-600 bg-teal-50 text-teal-800"
                                            : "border-slate-200 bg-white text-slate-500 hover:bg-slate-50"
                                            }`}
                                    >
                                        <span className={`grid h-6 w-6 place-items-center rounded-full ${selected ? "bg-teal-700 text-white" : "bg-slate-100 text-slate-400"}`}>
                                            {selected && <Check size={14} />}
                                        </span>
                                        <span className="text-xs font-bold">{day.short}</span>
                                    </button>
                                );
                            })}
                        </div>
                    </section>
                </div>

                {/* RIGHT COLUMN: timing and breaks */}
                <div className="space-y-5">
                    <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
                        <div className="mb-4 flex items-center gap-2">
                            <span className="grid h-9 w-9 place-items-center rounded-xl bg-teal-50 text-teal-700">
                                <Clock size={18} />
                            </span>
                            <div>
                                <h3 className="text-sm font-bold text-slate-800">Working Hours</h3>
                                <p className="text-xs text-slate-500">Configure consultation timings and breaks</p>
                            </div>
                        </div>

                        <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <button
                                type="button"
                                onClick={() => setTimingMode("SAME")}
                                className={`rounded-xl border p-4 text-left transition ${timingMode === "SAME" ? "border-teal-600 bg-teal-50 ring-1 ring-teal-600" : "border-slate-200 hover:bg-slate-50"}`}
                            >
                                <p className="text-sm font-bold text-slate-800">Same Timing</p>
                                <p className="mt-1 text-xs leading-5 text-slate-500">Apply identical hours and breaks to all selected days.</p>
                            </button>
                            <button
                                type="button"
                                onClick={() => setTimingMode("DIFFERENT")}
                                className={`rounded-xl border p-4 text-left transition ${timingMode === "DIFFERENT" ? "border-teal-600 bg-teal-50 ring-1 ring-teal-600" : "border-slate-200 hover:bg-slate-50"}`}
                            >
                                <p className="text-sm font-bold text-slate-800">Different Timing</p>
                                <p className="mt-1 text-xs leading-5 text-slate-500">Set separate hours and breaks for each selected day.</p>
                            </button>
                        </div>

                        {timingMode === "SAME" ? (
                            <div className="rounded-2xl border border-teal-100 bg-teal-50/30 p-4">
                                <div className="mb-4 flex items-center justify-between gap-2">
                                    <h4 className="text-sm font-bold text-slate-800">Common Working Hours</h4>
                                    <span className="rounded-lg bg-white px-2.5 py-1 text-xs font-semibold text-teal-700">All selected days</span>
                                </div>
                                {renderTimingFields(sameConfig)}
                                <p className="mt-3 text-xs text-slate-500">
                                    Applies to: {selectedDays.map((day) => day.short).join(", ") || "No days selected"}
                                </p>
                            </div>
                        ) : (
                            <div className="space-y-3">
                                {selectedDays.map((day) => (
                                    <div key={day.value} className="rounded-2xl border border-slate-200 p-4">
                                        <div className="mb-4 flex items-center justify-between">
                                            <h4 className="text-sm font-bold text-slate-800">{day.label}</h4>
                                            <span className="rounded-md bg-teal-50 px-2 py-1 text-[10px] font-bold text-teal-700">ENABLED</span>
                                        </div>
                                        {renderTimingFields(dayConfigs[day.value], day.value)}
                                    </div>
                                ))}

                                {selectedDays.length === 0 && (
                                    <p className="rounded-xl bg-amber-50 p-4 text-sm text-amber-700">
                                        Please select at least one working day from the left side.
                                    </p>
                                )}

                                {selectedDays.some((day) => day.value === "MONDAY") && (
                                    <button
                                        type="button"
                                        onClick={copyMondayToWeekdays}
                                        className="inline-flex items-center gap-2 text-xs font-bold text-teal-700 hover:text-teal-900"
                                    >
                                        <Copy size={15} />
                                        Copy Monday timing to Tuesday–Saturday
                                    </button>
                                )}
                            </div>
                        )}
                    </section>

                    <div className="rounded-xl border border-blue-100 bg-blue-50/70 p-4">
                        <p className="text-sm font-semibold text-blue-900">Schedule summary</p>
                        <p className="mt-1 text-xs leading-5 text-blue-800">
                            {selectedDays.length} working day(s) will be created for the selected doctor between {effectiveFrom || "--"} and {effectiveTo || "--"}.
                        </p>
                    </div>
                </div>
            </div>

            {/* Error */}
            {error && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
                    {error}
                </div>
            )}

            {/* Actions */}
            <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">
                <button
                    type="button"
                    onClick={onCancel}
                    disabled={submitting}
                    className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
                >
                    Cancel
                </button>
                <button
                    type="submit"
                    disabled={submitting || doctorLoading || selectedDays.length === 0}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-700 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-teal-900/10 transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-50"
                >
                    {submitting ? (
                        <>
                            <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                            Saving Schedules...
                        </>
                    ) : (
                        <>
                            <Plus size={17} />
                            Create {selectedDays.length} Schedules
                        </>
                    )}
                </button>
            </div>
        </form>
    );
}
