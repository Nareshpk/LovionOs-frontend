
"use client";

import {
    useEffect,
    useMemo,
    useState,
    type FormEvent,
} from "react";

import {
    AppointmentPayload,
    AppointmentType,
    AvailableSlot,
    SelectOption,
    getAppointmentPatients,
    getAppointmentDoctors,
    getAppointmentDepartments,
    getAvailableSlots,
} from "@/lib/hospital-appointment-api";

/* =========================================================
   PROPS
========================================================= */

interface Props {
    onSubmit: (data: AppointmentPayload) => Promise<void>;
    onCancel: () => void;
    submitting?: boolean;
}

/* =========================================================
   STYLES
========================================================= */

const fieldClass =
    "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10";

const labelClass =
    "mb-1.5 block text-sm font-medium text-slate-700";

/* =========================================================
   HELPERS
========================================================= */

function getName(item: SelectOption): string {
    return (
        item.name ||
        `${item.firstName || ""} ${item.lastName || ""}`.trim()
    );
}

function normalizePhone(value: string): string {
    return value.replace(/\D/g, "");
}

function normalizeText(value: string): string {
    return value.trim().toLowerCase().replace(/\s+/g, " ");
}

function getPatientPhones(patient: SelectOption): string[] {
    const values = [
        patient.phone,
        ...(Array.isArray(patient.phones) ? patient.phones : []),
    ];

    return [
        ...new Set(
            values
                .filter(
                    (value): value is string =>
                        typeof value === "string" && value.trim().length > 0
                )
                .map((value) => value.trim())
        ),
    ];
}

function getDepartmentId(
    departmentId?: string | { _id: string }
): string {
    if (!departmentId) return "";

    return typeof departmentId === "string"
        ? departmentId
        : departmentId._id || "";
}

/* =========================================================
   COMPONENT
========================================================= */

export default function AppointmentForm({
    onSubmit,
    onCancel,
    submitting = false,
}: Props) {
    const [patients, setPatients] = useState<SelectOption[]>([]);
    const [doctors, setDoctors] = useState<SelectOption[]>([]);
    const [departments, setDepartments] = useState<SelectOption[]>([]);

    const [loadingMaster, setLoadingMaster] = useState(true);
    const [loadingSlots, setLoadingSlots] = useState(false);

    const [masterError, setMasterError] = useState("");
    const [error, setError] = useState("");

    const [patientSearch, setPatientSearch] = useState("");
    const [doctorSearch, setDoctorSearch] = useState("");

    const [patientDropdownOpen, setPatientDropdownOpen] = useState(false);
    const [doctorDropdownOpen, setDoctorDropdownOpen] = useState(false);

    const [slots, setSlots] = useState<AvailableSlot[]>([]);

    const [form, setForm] = useState<AppointmentPayload>({
        patientId: "",
        doctorId: "",
        departmentId: "",
        appointmentDate: "",
        startTime: "",
        appointmentType: "NEW",
        reason: "",
        notes: "",
    });

    /* =====================================================
       LOAD MASTER DATA
    ===================================================== */

    useEffect(() => {
        let active = true;

        async function loadMasterData() {
            setLoadingMaster(true);
            setMasterError("");

            try {
                const [
                    patientData,
                    doctorData,
                    departmentData,
                ] = await Promise.all([
                    getAppointmentPatients(),
                    getAppointmentDoctors(),
                    getAppointmentDepartments(),
                ]);

                if (!active) return;

                setPatients(
                    patientData.filter((item) => item && item._id)
                );

                setDoctors(
                    doctorData.filter((item) => item && item._id)
                );

                setDepartments(
                    departmentData.filter((item) => item && item._id)
                );
            } catch (err) {
                if (!active) return;

                setMasterError(
                    err instanceof Error
                        ? err.message
                        : "Unable to load appointment data."
                );
            } finally {
                if (active) {
                    setLoadingMaster(false);
                }
            }
        }

        void loadMasterData();

        return () => {
            active = false;
        };
    }, []);

    /* =====================================================
       LOAD AVAILABLE SLOTS
    ===================================================== */

    useEffect(() => {
        let active = true;

        async function loadSlots() {
            if (!form.doctorId || !form.appointmentDate) {
                setSlots([]);
                setLoadingSlots(false);
                return;
            }

            try {
                setLoadingSlots(true);
                setError("");

                const result = await getAvailableSlots(
                    form.doctorId,
                    form.appointmentDate
                );

                if (active) {
                    setSlots(result);
                }
            } catch (err) {
                if (active) {
                    setSlots([]);
                    setError(
                        err instanceof Error
                            ? err.message
                            : "Unable to load available slots."
                    );
                }
            } finally {
                if (active) {
                    setLoadingSlots(false);
                }
            }
        }

        void loadSlots();

        return () => {
            active = false;
        };
    }, [form.doctorId, form.appointmentDate]);

    /* =====================================================
       FORM CHANGE
    ===================================================== */

    function change<K extends keyof AppointmentPayload>(
        key: K,
        value: AppointmentPayload[K]
    ) {
        setForm((current) => ({
            ...current,
            [key]: value,
        }));
    }

    /* =====================================================
       PATIENT AUTOCOMPLETE FILTER
    ===================================================== */

    const filteredPatients = useMemo(() => {
        const rawSearch = patientSearch.trim();

        if (!rawSearch) return [];

        const searchText = normalizeText(rawSearch);
        const searchDigits = normalizePhone(rawSearch);

        return patients
            .filter((patient) => {
                const patientName = normalizeText(getName(patient));
                const patientUhid = normalizeText(patient.uhid || "");

                const nameMatches =
                    patientName.includes(searchText);

                const uhidMatches =
                    patientUhid.includes(searchText);

                const phoneMatches =
                    searchDigits.length > 0 &&
                    getPatientPhones(patient).some((phone) => {
                        const normalized = normalizePhone(phone);

                        return normalized.includes(searchDigits);
                    });

                return nameMatches || uhidMatches || phoneMatches;
            })
            .slice(0, 10);
    }, [patients, patientSearch]);

    /* =====================================================
       DOCTOR AUTOCOMPLETE FILTER
    ===================================================== */

    const filteredDoctors = useMemo(() => {
        const search = normalizeText(doctorSearch);

        if (!search) return [];

        return doctors
            .filter((doctor) => {
                const name = normalizeText(getName(doctor));
                const code = normalizeText(doctor.doctorCode || "");
                const specialization = normalizeText(
                    doctor.specialization || ""
                );

                return (
                    name.includes(search) ||
                    code.includes(search) ||
                    specialization.includes(search)
                );
            })
            .slice(0, 10);
    }, [doctors, doctorSearch]);

    /* =====================================================
       SELECT PATIENT
    ===================================================== */

    function selectPatient(patient: SelectOption) {
        setForm((current) => ({
            ...current,
            patientId: patient._id,
        }));

        setPatientSearch(getName(patient));
        setPatientDropdownOpen(false);
    }

    /* =====================================================
       SELECT DOCTOR
    ===================================================== */

    function selectDoctor(doctor: SelectOption) {
        const departmentId = getDepartmentId(doctor.departmentId);

        setForm((current) => ({
            ...current,
            doctorId: doctor._id,
            departmentId,
            startTime: "",
        }));

        setDoctorSearch(getName(doctor));
        setDoctorDropdownOpen(false);
        setSlots([]);
    }

    /* =====================================================
       SUBMIT
    ===================================================== */

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setError("");

        if (!form.patientId) {
            setError("Please select a patient from the search results.");
            return;
        }

        if (!form.doctorId) {
            setError("Please select a doctor from the search results.");
            return;
        }

        if (!form.departmentId) {
            setError("Please select a department.");
            return;
        }

        if (!form.appointmentDate) {
            setError("Please select appointment date.");
            return;
        }

        if (!form.startTime) {
            setError("Please select an available time slot.");
            return;
        }

        try {
            await onSubmit({
                ...form,
                reason: form.reason?.trim(),
                notes: form.notes?.trim(),
            });
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Unable to book appointment."
            );
        }
    }

    /* =====================================================
       SELECTED RECORDS
    ===================================================== */

    const selectedPatient = patients.find(
        (patient) => patient._id === form.patientId
    );

    const selectedDoctor = doctors.find(
        (doctor) => doctor._id === form.doctorId
    );

    const selectedSlot = slots.find(
        (slot) => slot.startTime === form.startTime
    );

    const today = new Date();
    const minDate = [
        today.getFullYear(),
        String(today.getMonth() + 1).padStart(2, "0"),
        String(today.getDate()).padStart(2, "0"),
    ].join("-");

    /* =====================================================
       UI
    ===================================================== */

    return (
        <form onSubmit={handleSubmit} className="space-y-5">

            {/* ERROR */}
            {error && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                    {error}
                </div>
            )}

            {masterError && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
                    {masterError}
                </div>
            )}

            {loadingMaster ? (
                <div className="py-12 text-center text-sm text-slate-500">
                    Loading patients, doctors and departments...
                </div>
            ) : (
                <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-2">

                    {/* =====================================
                        LEFT SIDE
                    ===================================== */}

                    <div className="space-y-5">

                        {/* PATIENT INFORMATION */}
                        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">

                            <div className="mb-5 flex items-center gap-3">
                                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                                    <svg
                                        className="h-5 w-5"
                                        fill="none"
                                        stroke="currentColor"
                                        viewBox="0 0 24 24"
                                    >
                                        <path
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            strokeWidth="1.8"
                                            d="M16 21v-2a4 4 0 00-4-4H6a4 4 0 00-4 4v2m16-13a4 4 0 110 8m4 5v-2a4 4 0 00-3-3.87M9 11a4 4 0 100-8 4 4 0 000 8z"
                                        />
                                    </svg>
                                </div>

                                <div>
                                    <h3 className="text-base font-semibold text-slate-800">
                                        Patient Information
                                    </h3>
                                    <p className="text-xs text-slate-500">
                                        Search and select patient
                                    </p>
                                </div>
                            </div>

                            {/* PATIENT SEARCH */}
                            <div className="relative">
                                <label className={labelClass}>
                                    Search Patient{" "}
                                    <span className="text-rose-500">*</span>
                                </label>

                                <input
                                    type="text"
                                    autoComplete="off"
                                    className={fieldClass}
                                    value={patientSearch}
                                    onFocus={() => setPatientDropdownOpen(true)}
                                    onChange={(event) => {
                                        const value = event.target.value;

                                        setPatientSearch(value);
                                        setPatientDropdownOpen(true);

                                        setForm((current) => ({
                                            ...current,
                                            patientId: "",
                                        }));
                                    }}
                                    placeholder="Enter patient phone number or name..."
                                />

                                {patientDropdownOpen && patientSearch.trim() && (
                                    <div className="absolute left-0 right-0 top-full z-50 mt-2 max-h-64 overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-xl">

                                        {filteredPatients.length > 0 ? (
                                            filteredPatients.map((patient) => (
                                                <button
                                                    key={patient._id}
                                                    type="button"
                                                    onMouseDown={(event) =>
                                                        event.preventDefault()
                                                    }
                                                    onClick={() =>
                                                        selectPatient(patient)
                                                    }
                                                    className="flex w-full items-center gap-3 border-b border-slate-100 px-4 py-3 text-left transition last:border-0 hover:bg-emerald-50"
                                                >
                                                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-sm font-semibold text-emerald-700">
                                                        {getName(patient)
                                                            .charAt(0)
                                                            .toUpperCase() || "P"}
                                                    </div>

                                                    <div className="min-w-0 flex-1">
                                                        <p className="truncate text-sm font-semibold text-slate-800">
                                                            {getName(patient) || "Unnamed Patient"}
                                                        </p>

                                                        <p className="mt-0.5 text-xs text-slate-500">
                                                            {getPatientPhones(patient).join(", ") || "No phone number"}
                                                        </p>

                                                        {patient.uhid && (
                                                            <p className="mt-0.5 text-xs text-slate-400">
                                                                UHID: {patient.uhid}
                                                            </p>
                                                        )}
                                                    </div>

                                                    <span className="text-xs font-medium text-emerald-600">
                                                        Select
                                                    </span>
                                                </button>
                                            ))
                                        ) : (
                                            <div className="px-4 py-5 text-center text-sm text-slate-500">
                                                No matching patients found.
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>

                            {/* SELECTED PATIENT */}
                            {selectedPatient && (
                                <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4">
                                    <div className="flex items-center justify-between gap-2">
                                        <div>
                                            <p className="text-xs font-medium text-emerald-700">
                                                Selected Patient
                                            </p>

                                            <p className="mt-1 text-sm font-semibold text-slate-800">
                                                {getName(selectedPatient)}
                                            </p>

                                            <p className="mt-1 text-xs text-slate-600">
                                                {getPatientPhones(selectedPatient).join(", ")}
                                            </p>

                                            {selectedPatient.uhid && (
                                                <p className="mt-1 text-xs text-slate-500">
                                                    UHID: {selectedPatient.uhid}
                                                </p>
                                            )}
                                        </div>

                                        <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-700">
                                            Selected
                                        </span>
                                    </div>
                                </div>
                            )}
                        </section>

                        {/* DOCTOR AND DEPARTMENT */}
                        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">

                            <div className="mb-5 flex items-center gap-3">
                                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                                    <svg
                                        className="h-5 w-5"
                                        fill="none"
                                        stroke="currentColor"
                                        viewBox="0 0 24 24"
                                    >
                                        <path
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            strokeWidth="1.8"
                                            d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                                        />
                                    </svg>
                                </div>

                                <div>
                                    <h3 className="text-base font-semibold text-slate-800">
                                        Doctor & Department
                                    </h3>
                                    <p className="text-xs text-slate-500">
                                        Select consulting doctor
                                    </p>
                                </div>
                            </div>

                            {/* DOCTOR SEARCH */}
                            <div className="relative">
                                <label className={labelClass}>
                                    Search Doctor{" "}
                                    <span className="text-rose-500">*</span>
                                </label>

                                <input
                                    type="text"
                                    autoComplete="off"
                                    className={fieldClass}
                                    value={doctorSearch}
                                    onFocus={() => setDoctorDropdownOpen(true)}
                                    onChange={(event) => {
                                        const value = event.target.value;

                                        setDoctorSearch(value);
                                        setDoctorDropdownOpen(true);

                                        setForm((current) => ({
                                            ...current,
                                            doctorId: "",
                                            departmentId: "",
                                            startTime: "",
                                        }));

                                        setSlots([]);
                                    }}
                                    placeholder="Enter doctor name, code or specialization..."
                                />

                                {doctorDropdownOpen && doctorSearch.trim() && (
                                    <div className="absolute left-0 right-0 top-full z-50 mt-2 max-h-64 overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-xl">

                                        {filteredDoctors.length > 0 ? (
                                            filteredDoctors.map((doctor) => (
                                                <button
                                                    key={doctor._id}
                                                    type="button"
                                                    onMouseDown={(event) =>
                                                        event.preventDefault()
                                                    }
                                                    onClick={() =>
                                                        selectDoctor(doctor)
                                                    }
                                                    className="flex w-full items-center gap-3 border-b border-slate-100 px-4 py-3 text-left transition last:border-0 hover:bg-emerald-50"
                                                >
                                                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-100 text-sm font-semibold text-blue-700">
                                                        {getName(doctor)
                                                            .charAt(0)
                                                            .toUpperCase() || "D"}
                                                    </div>

                                                    <div className="min-w-0 flex-1">
                                                        <p className="truncate text-sm font-semibold text-slate-800">
                                                            {getName(doctor) || "Unnamed Doctor"}
                                                        </p>

                                                        <p className="mt-0.5 text-xs text-slate-500">
                                                            {doctor.doctorCode || "No doctor code"}
                                                        </p>

                                                        {doctor.specialization && (
                                                            <p className="mt-0.5 text-xs text-slate-400">
                                                                {doctor.specialization}
                                                            </p>
                                                        )}
                                                    </div>

                                                    <span className="text-xs font-medium text-emerald-600">
                                                        Select
                                                    </span>
                                                </button>
                                            ))
                                        ) : (
                                            <div className="px-4 py-5 text-center text-sm text-slate-500">
                                                No matching doctors found.
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>

                            {/* SELECTED DOCTOR */}
                            {selectedDoctor && (
                                <div className="mt-4 rounded-xl border border-blue-200 bg-blue-50/70 p-4">
                                    <p className="text-xs font-medium text-blue-700">
                                        Selected Doctor
                                    </p>

                                    <p className="mt-1 text-sm font-semibold text-slate-800">
                                        {getName(selectedDoctor)}
                                    </p>

                                    <p className="mt-1 text-xs text-slate-600">
                                        {selectedDoctor.specialization || "General"}
                                        {selectedDoctor.doctorCode
                                            ? ` • ${selectedDoctor.doctorCode}`
                                            : ""}
                                    </p>
                                </div>
                            )}

                            {/* DEPARTMENT */}
                            <div className="mt-5">
                                <label className={labelClass}>
                                    Department{" "}
                                    <span className="text-rose-500">*</span>
                                </label>

                                <select
                                    className={fieldClass}
                                    value={form.departmentId}
                                    onChange={(event) =>
                                        change("departmentId", event.target.value)
                                    }
                                    required
                                >
                                    <option value="">
                                        Select department
                                    </option>

                                    {departments.map((department) => (
                                        <option
                                            key={department._id}
                                            value={department._id}
                                        >
                                            {department.name ||
                                                department.departmentName ||
                                                getName(department)}
                                        </option>
                                    ))}
                                </select>

                                <p className="mt-1.5 text-xs text-slate-400">
                                    Department is automatically selected when you choose a doctor.
                                </p>
                            </div>
                        </section>
                    </div>

                    {/* =====================================
                        RIGHT SIDE
                    ===================================== */}

                    <div className="space-y-5">

                        {/* APPOINTMENT SCHEDULE */}
                        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">

                            <div className="mb-5 flex items-center gap-3">
                                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
                                    <svg
                                        className="h-5 w-5"
                                        fill="none"
                                        stroke="currentColor"
                                        viewBox="0 0 24 24"
                                    >
                                        <path
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            strokeWidth="1.8"
                                            d="M8 2v4m8-4v4M3 10h18M5 4h14a2 2 0 012 2v14a2 2 0 01-2 2H5a2 2 0 01-2-2V6a2 2 0 012-2z"
                                        />
                                    </svg>
                                </div>

                                <div>
                                    <h3 className="text-base font-semibold text-slate-800">
                                        Appointment Schedule
                                    </h3>
                                    <p className="text-xs text-slate-500">
                                        Select date and available time
                                    </p>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">

                                <div>
                                    <label className={labelClass}>
                                        Appointment Date{" "}
                                        <span className="text-rose-500">*</span>
                                    </label>

                                    <input
                                        type="date"
                                        className={fieldClass}
                                        value={form.appointmentDate}
                                        min={minDate}
                                        onChange={(event) => {
                                            setForm((current) => ({
                                                ...current,
                                                appointmentDate: event.target.value,
                                                startTime: "",
                                            }));
                                        }}
                                        required
                                    />
                                </div>

                                <div>
                                    <label className={labelClass}>
                                        Appointment Type
                                    </label>

                                    <select
                                        className={fieldClass}
                                        value={form.appointmentType}
                                        onChange={(event) =>
                                            change(
                                                "appointmentType",
                                                event.target.value as AppointmentType
                                            )
                                        }
                                    >
                                        <option value="NEW">
                                            New Consultation
                                        </option>

                                        <option value="FOLLOW_UP">
                                            Follow-up
                                        </option>
                                    </select>
                                </div>
                            </div>

                            {/* AVAILABLE SLOTS */}
                            <div className="mt-5">
                                <label className={labelClass}>
                                    Available Time Slots{" "}
                                    <span className="text-rose-500">*</span>
                                </label>

                                {!form.doctorId || !form.appointmentDate ? (
                                    <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">
                                        Select doctor and date to view available slots.
                                    </div>
                                ) : loadingSlots ? (
                                    <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">
                                        Loading available slots...
                                    </div>
                                ) : slots.length === 0 ? (
                                    <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-8 text-center text-sm text-amber-700">
                                        No available schedule for this date.
                                    </div>
                                ) : (
                                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                                        {slots.map((slot) => (
                                            <button
                                                key={slot.startTime}
                                                type="button"
                                                disabled={!slot.available}
                                                onClick={() =>
                                                    change("startTime", slot.startTime)
                                                }
                                                className={`rounded-xl border px-3 py-3 text-sm font-medium transition ${form.startTime === slot.startTime
                                                    ? "border-emerald-600 bg-emerald-600 text-white"
                                                    : slot.available
                                                        ? "border-slate-200 bg-white text-slate-700 hover:border-emerald-400 hover:bg-emerald-50"
                                                        : "cursor-not-allowed border-slate-100 bg-slate-100 text-slate-400 line-through"
                                                    }`}
                                            >
                                                {slot.startTime}

                                                <span className="mt-1 block text-[11px] opacity-75">
                                                    {slot.available
                                                        ? "Available"
                                                        : "Booked"}
                                                </span>
                                            </button>
                                        ))}
                                    </div>
                                )}

                                {selectedSlot && (
                                    <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3">
                                        <p className="text-xs font-medium text-emerald-700">
                                            Selected Appointment Time
                                        </p>

                                        <p className="mt-1 text-sm font-semibold text-emerald-800">
                                            {selectedSlot.startTime} – {selectedSlot.endTime}
                                        </p>
                                    </div>
                                )}
                            </div>
                        </section>

                        {/* CONSULTATION DETAILS */}
                        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">

                            <div className="mb-5 flex items-center gap-3">
                                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                                    <svg
                                        className="h-5 w-5"
                                        fill="none"
                                        stroke="currentColor"
                                        viewBox="0 0 24 24"
                                    >
                                        <path
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            strokeWidth="1.8"
                                            d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"
                                        />
                                    </svg>
                                </div>

                                <div>
                                    <h3 className="text-base font-semibold text-slate-800">
                                        Consultation Details
                                    </h3>
                                    <p className="text-xs text-slate-500">
                                        Add reason and additional notes
                                    </p>
                                </div>
                            </div>

                            <div className="space-y-4">
                                <div>
                                    <label className={labelClass}>
                                        Reason for Visit
                                    </label>

                                    <input
                                        className={fieldClass}
                                        value={form.reason || ""}
                                        onChange={(event) =>
                                            change("reason", event.target.value)
                                        }
                                        placeholder="Enter reason for consultation..."
                                        maxLength={500}
                                    />
                                </div>

                                <div>
                                    <label className={labelClass}>
                                        Additional Notes
                                    </label>

                                    <textarea
                                        rows={5}
                                        className={fieldClass}
                                        value={form.notes || ""}
                                        onChange={(event) =>
                                            change("notes", event.target.value)
                                        }
                                        placeholder="Additional appointment information..."
                                        maxLength={2000}
                                    />
                                </div>
                            </div>
                        </section>
                    </div>
                </div>
            )}

            {/* FOOTER */}
            <div className="flex flex-col-reverse justify-end gap-3 border-t border-slate-100 pt-5 sm:flex-row">
                <button
                    type="button"
                    onClick={onCancel}
                    className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
                >
                    Cancel
                </button>

                <button
                    type="submit"
                    disabled={submitting || loadingMaster || loadingSlots}
                    className="rounded-xl bg-emerald-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                    {submitting ? "Booking..." : "Create Appointment"}
                </button>
            </div>
        </form>
    );
}
