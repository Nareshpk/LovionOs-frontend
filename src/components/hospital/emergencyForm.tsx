
"use client";

import { useEffect, useState } from "react";

import {
    createEmergency,
    updateEmergency,
    getEmergencyPatients,
    getEmergencyDoctors,
    getDisplayName,
    type EmergencyPatient,
    type EmergencyDoctor,
    type EmergencyPayload,
    type EmergencyUpdatePayload,
    type EmergencyRecord,
    type TriageLevel,
} from "@/lib/emergency-api";

// =====================================================
// PROPS
// =====================================================

interface EmergencyFormProps {
    onSuccess: () => void;
    onCancel: () => void;
    initialData?: EmergencyRecord | null;
}

// =====================================================
// STYLES
// =====================================================

const fieldClass =
    "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 disabled:cursor-not-allowed disabled:bg-slate-100";

const labelClass =
    "mb-1.5 block text-sm font-medium text-slate-700";

// =====================================================
// REUSABLE AUTOCOMPLETE
// =====================================================

interface SearchableAutocompleteProps<T extends { _id: string }> {
    items: T[];
    selectedId: string;
    onSelect: (item: T | null) => void;
    placeholder: string;
    disabled?: boolean;
    loading?: boolean;
    getLabel: (item: T) => string;
    getSearchText: (item: T) => string;
    getDescription?: (item: T) => string;
}

function SearchableAutocomplete<T extends { _id: string }>({
    items,
    selectedId,
    onSelect,
    placeholder,
    disabled = false,
    loading = false,
    getLabel,
    getSearchText,
    getDescription,
}: SearchableAutocompleteProps<T>) {
    const [search, setSearch] = useState("");
    const [open, setOpen] = useState(false);

    const selectedItem = items.find((item) => item._id === selectedId);

    // Keep the input label synchronized when the selected record is loaded.
    useEffect(() => {
        if (selectedItem) {
            setSearch(getLabel(selectedItem));
        } else if (!selectedId) {
            setSearch("");
        }
    }, [selectedId, selectedItem, getLabel]);

    const filteredItems = items.filter((item) =>
        getSearchText(item)
            .toLowerCase()
            .includes(search.trim().toLowerCase())
    );

    function handleSearch(value: string) {
        setSearch(value);
        setOpen(true);

        // Changing the displayed text invalidates the previous selection.
        if (selectedId) {
            onSelect(null);
        }
    }

    function handleSelect(item: T) {
        setSearch(getLabel(item));
        onSelect(item);
        setOpen(false);
    }

    function handleBlur(event: React.FocusEvent<HTMLDivElement>) {
        const nextTarget = event.relatedTarget as Node | null;

        if (!nextTarget || !event.currentTarget.contains(nextTarget)) {
            setOpen(false);

            // Restore the selected label if the user leaves without choosing
            // a different record.
            if (selectedItem) {
                setSearch(getLabel(selectedItem));
            } else if (selectedId) {
                setSearch("");
            }
        }
    }

    return (
        <div className="relative" onBlur={handleBlur}>
            <div className="relative">
                <input
                    type="text"
                    value={search}
                    placeholder={loading ? "Loading..." : placeholder}
                    className={fieldClass}
                    disabled={disabled || loading}
                    autoComplete="off"
                    onFocus={() => {
                        setOpen(true);
                        // An empty query shows the complete list while retaining
                        // the current selection until the user actually types.
                        if (selectedId && selectedItem) {
                            setSearch("");
                        }
                    }}
                    onChange={(event) =>
                        handleSearch(event.target.value)
                    }
                />

                <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400">
                    {loading ? (
                        <span className="block h-4 w-4 animate-spin rounded-full border-2 border-slate-300 border-t-emerald-600" />
                    ) : (
                        <svg
                            className="h-4 w-4"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                        >
                            <circle cx="11" cy="11" r="7" />
                            <path d="m20 20-4-4" />
                        </svg>
                    )}
                </span>
            </div>

            {open && !disabled && !loading && (
                <div className="absolute z-50 mt-2 max-h-64 w-full overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-xl">
                    {filteredItems.length > 0 ? (
                        filteredItems.map((item) => (
                            <button
                                key={item._id}
                                type="button"
                                onMouseDown={(event) => event.preventDefault()}
                                onClick={() => handleSelect(item)}
                                className={`flex w-full items-center justify-between gap-3 border-b border-slate-100 px-4 py-3 text-left transition last:border-0 hover:bg-emerald-50 ${selectedId === item._id
                                    ? "bg-emerald-50"
                                    : ""
                                    }`}
                            >
                                <div className="min-w-0">
                                    <p className="truncate text-sm font-semibold text-slate-800">
                                        {getLabel(item)}
                                    </p>

                                    {getDescription && (
                                        <p className="mt-1 truncate text-xs text-slate-500">
                                            {getDescription(item)}
                                        </p>
                                    )}
                                </div>

                                {selectedId === item._id && (
                                    <span className="text-sm font-bold text-emerald-600">
                                        ✓
                                    </span>
                                )}
                            </button>
                        ))
                    ) : (
                        <div className="px-4 py-5 text-center text-sm text-slate-500">
                            No matching records found.
                        </div>
                    )}
                </div>
            )}

            {selectedId && selectedItem && (
                <p className="mt-1.5 text-xs text-emerald-600">
                    ✓ Selected: {getLabel(selectedItem)}
                </p>
            )}
        </div>
    );
}

// =====================================================
// MAIN FORM
// =====================================================

export default function EmergencyForm({
    onSuccess,
    onCancel,
    initialData = null,
}: EmergencyFormProps) {
    const [patients, setPatients] = useState<EmergencyPatient[]>([]);
    const [doctors, setDoctors] = useState<EmergencyDoctor[]>([]);

    const [loadingPatients, setLoadingPatients] = useState(true);
    const [loadingDoctors, setLoadingDoctors] = useState(true);

    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");

    // Form state stores IDs, not names
    const [form, setForm] = useState<EmergencyPayload>(() => ({
        patientId:
            typeof initialData?.patientId === "string"
                ? initialData.patientId
                : initialData?.patientId?._id || "",
        doctorId:
            typeof initialData?.doctorId === "string"
                ? initialData.doctorId
                : initialData?.doctorId?._id || "",
        triageLevel: initialData?.triageLevel || "MEDIUM",
        chiefComplaint: initialData?.chiefComplaint || "",
        arrivalMode: initialData?.arrivalMode || "WALK_IN",
        arrivalDate: initialData?.arrivalDate
            ? (() => {
                const date = new Date(initialData.arrivalDate);
                const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
                return local.toISOString().slice(0, 16);
            })()
            : new Date(Date.now() - new Date().getTimezoneOffset() * 60000)
                .toISOString()
                .slice(0, 16),
        notes: initialData?.notes || "",
    }));

    // Reset form values when the selected emergency record changes.
    useEffect(() => {
        setForm({
            patientId:
                typeof initialData?.patientId === "string"
                    ? initialData.patientId
                    : initialData?.patientId?._id || "",
            doctorId:
                typeof initialData?.doctorId === "string"
                    ? initialData.doctorId
                    : initialData?.doctorId?._id || "",
            triageLevel: initialData?.triageLevel || "MEDIUM",
            chiefComplaint: initialData?.chiefComplaint || "",
            arrivalMode: initialData?.arrivalMode || "WALK_IN",
            arrivalDate: initialData?.arrivalDate
                ? (() => {
                    const date = new Date(initialData.arrivalDate);
                    if (Number.isNaN(date.getTime())) return "";
                    const local = new Date(
                        date.getTime() - date.getTimezoneOffset() * 60000
                    );
                    return local.toISOString().slice(0, 16);
                })()
                : new Date(Date.now() - new Date().getTimezoneOffset() * 60000)
                    .toISOString()
                    .slice(0, 16),
            notes: initialData?.notes || "",
        });
        setError("");
    }, [initialData]);

    // ===================================================
    // LOAD PATIENTS AND DOCTORS
    // ===================================================

    useEffect(() => {
        let active = true;

        async function loadPatients() {
            try {
                setLoadingPatients(true);

                const result = await getEmergencyPatients();

                if (active) {
                    setPatients(result);
                }
            } catch (err) {
                if (active) {
                    setError(
                        err instanceof Error
                            ? err.message
                            : "Unable to load patients."
                    );
                }
            } finally {
                if (active) {
                    setLoadingPatients(false);
                }
            }
        }

        async function loadDoctors() {
            try {
                setLoadingDoctors(true);

                const result = await getEmergencyDoctors();

                if (active) {
                    setDoctors(result);
                }
            } catch (err) {
                if (active) {
                    setError(
                        err instanceof Error
                            ? err.message
                            : "Unable to load doctors."
                    );
                }
            } finally {
                if (active) {
                    setLoadingDoctors(false);
                }
            }
        }

        loadPatients();
        loadDoctors();

        return () => {
            active = false;
        };
    }, []);

    // ===================================================
    // UPDATE FORM FIELD
    // ===================================================

    function updateField<K extends keyof EmergencyPayload>(
        key: K,
        value: EmergencyPayload[K]
    ) {
        setForm((current) => ({
            ...current,
            [key]: value,
        }));
    }

    // ===================================================
    // PATIENT SELECTION
    // ===================================================

    function handlePatientSelect(
        patient: EmergencyPatient | null
    ) {
        updateField("patientId", patient?._id || "");
    }

    // ===================================================
    // DOCTOR SELECTION
    // ===================================================

    function handleDoctorSelect(
        doctor: EmergencyDoctor | null
    ) {
        updateField("doctorId", doctor?._id || "");
    }

    // ===================================================
    // SUBMIT FORM
    // ===================================================

    async function handleSubmit(
        event: React.FormEvent<HTMLFormElement>
    ) {
        event.preventDefault();
        setError("");

        if (!form.patientId) {
            setError("Please select a patient from the suggestions.");
            return;
        }

        if (!form.chiefComplaint.trim()) {
            setError("Please enter the chief complaint.");
            return;
        }

        try {
            setSubmitting(true);

            const arrivalDate = form.arrivalDate
                ? new Date(form.arrivalDate)
                : null;

            if (arrivalDate && Number.isNaN(arrivalDate.getTime())) {
                setError("Please enter a valid arrival date and time.");
                return;
            }

            const payload: EmergencyPayload = {
                patientId: form.patientId,

                // Send selected doctor ID only
                ...(form.doctorId
                    ? { doctorId: form.doctorId }
                    : {}),

                triageLevel: form.triageLevel,

                chiefComplaint: form.chiefComplaint.trim(),

                arrivalMode: form.arrivalMode,

                arrivalDate: arrivalDate
                    ? arrivalDate.toISOString()
                    : undefined,

                notes: form.notes?.trim() || undefined,
            };

            if (initialData?._id) {
                const updatePayload: EmergencyUpdatePayload = {
                    patientId: payload.patientId,
                    doctorId: payload.doctorId || null,
                    triageLevel: payload.triageLevel,
                    chiefComplaint: payload.chiefComplaint,
                    arrivalMode: payload.arrivalMode,
                    arrivalDate: payload.arrivalDate,
                    notes: payload.notes,
                };

                await updateEmergency(initialData._id, updatePayload);
            } else {
                await createEmergency(payload);
            }

            onSuccess();
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Unable to register emergency patient."
            );
        } finally {
            setSubmitting(false);
        }
    }

    // ===================================================
    // TRIAGE OPTIONS
    // ===================================================

    const triageOptions: {
        value: TriageLevel;
        label: string;
        description: string;
        color: string;
    }[] = [
            {
                value: "CRITICAL",
                label: "Critical",
                description: "Immediate medical attention",
                color: "border-rose-300 bg-rose-50 text-rose-700",
            },
            {
                value: "HIGH",
                label: "High",
                description: "Urgent medical attention",
                color: "border-orange-300 bg-orange-50 text-orange-700",
            },
            {
                value: "MEDIUM",
                label: "Medium",
                description: "Prompt medical assessment",
                color: "border-amber-300 bg-amber-50 text-amber-700",
            },
            {
                value: "LOW",
                label: "Low",
                description: "Non-urgent assessment",
                color: "border-emerald-300 bg-emerald-50 text-emerald-700",
            },
        ];

    // ===================================================
    // RENDER
    // ===================================================

    return (
        <form onSubmit={handleSubmit} className="space-y-6">
            {error && (
                <div
                    role="alert"
                    className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
                >
                    {error}
                </div>
            )}

            {/* ============================================= */}
            {/* PATIENT INFORMATION */}
            {/* ============================================= */}

            <section className="space-y-4">
                <div>
                    <h3 className="text-base font-semibold text-slate-900">
                        Patient Information
                    </h3>

                    <p className="mt-1 text-sm text-slate-500">
                        Search and select a registered patient.
                    </p>
                </div>

                <div>
                    <label className={labelClass}>
                        Select Patient <span className="text-rose-500">*</span>
                    </label>

                    <SearchableAutocomplete<EmergencyPatient>
                        items={patients}
                        selectedId={form.patientId}
                        onSelect={handlePatientSelect}
                        placeholder="Search patient name, UHID or phone..."
                        loading={loadingPatients}
                        disabled={submitting}
                        getLabel={(patient) => getDisplayName(patient)}
                        getSearchText={(patient) =>
                            [
                                getDisplayName(patient),
                                patient.uhid,
                                patient.phone,
                                patient._id,
                            ]
                                .filter(Boolean)
                                .join(" ")
                        }
                        getDescription={(patient) =>
                            [
                                patient.uhid ? `UHID: ${patient.uhid}` : "",
                                patient.phone || "",
                                patient.gender || "",
                            ]
                                .filter(Boolean)
                                .join(" • ")
                        }
                    />

                    {!loadingPatients && patients.length === 0 && (
                        <p className="mt-1.5 text-xs text-amber-600">
                            No patients found. Register a patient first.
                        </p>
                    )}
                </div>

                {/* DOCTOR AUTOCOMPLETE */}

                <div>
                    <label className={labelClass}>
                        Assign Doctor <span className="text-slate-400">(Optional)</span>
                    </label>

                    <SearchableAutocomplete<EmergencyDoctor>
                        items={doctors}
                        selectedId={form.doctorId || ""}
                        onSelect={handleDoctorSelect}
                        placeholder="Search doctor name, code or specialization..."
                        loading={loadingDoctors}
                        disabled={submitting}
                        getLabel={(doctor) => getDisplayName(doctor)}
                        getSearchText={(doctor) =>
                            [
                                getDisplayName(doctor),
                                doctor.doctorCode,
                                doctor.specialization,
                                doctor._id,
                            ]
                                .filter(Boolean)
                                .join(" ")
                        }
                        getDescription={(doctor) =>
                            [
                                doctor.doctorCode
                                    ? `Code: ${doctor.doctorCode}`
                                    : "",
                                doctor.specialization || "",
                            ]
                                .filter(Boolean)
                                .join(" • ")
                        }
                    />

                    {!loadingDoctors && doctors.length === 0 && (
                        <p className="mt-1.5 text-xs text-slate-500">
                            No doctors found. You can assign a doctor later.
                        </p>
                    )}
                </div>
            </section>

            <div className="border-t border-slate-100" />

            {/* ============================================= */}
            {/* EMERGENCY DETAILS */}
            {/* ============================================= */}

            <section className="space-y-4">
                <div>
                    <h3 className="text-base font-semibold text-slate-900">
                        Emergency Details
                    </h3>

                    <p className="mt-1 text-sm text-slate-500">
                        Record the patient's arrival and medical complaint.
                    </p>
                </div>

                <div>
                    <label className={labelClass}>
                        Chief Complaint <span className="text-rose-500">*</span>
                    </label>

                    <textarea
                        rows={3}
                        className={fieldClass}
                        placeholder="Describe the patient's emergency condition..."
                        value={form.chiefComplaint}
                        onChange={(e) =>
                            updateField("chiefComplaint", e.target.value)
                        }
                        disabled={submitting}
                        required
                    />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                        <label className={labelClass}>
                            Arrival Mode
                        </label>

                        <select
                            className={fieldClass}
                            value={form.arrivalMode}
                            onChange={(e) =>
                                updateField("arrivalMode", e.target.value)
                            }
                            disabled={submitting}
                        >
                            <option value="WALK_IN">Walk In</option>
                            <option value="AMBULANCE">Ambulance</option>
                            <option value="REFERRED">Referred</option>
                            <option value="OTHER">Other</option>
                        </select>
                    </div>

                    <div>
                        <label className={labelClass}>
                            Arrival Date & Time
                        </label>

                        <input
                            type="datetime-local"
                            className={fieldClass}
                            value={form.arrivalDate}
                            onChange={(e) =>
                                updateField("arrivalDate", e.target.value)
                            }
                            disabled={submitting}
                        />
                    </div>
                </div>
            </section>

            <div className="border-t border-slate-100" />

            {/* ============================================= */}
            {/* TRIAGE ASSESSMENT */}
            {/* ============================================= */}

            <section className="space-y-4">
                <div>
                    <h3 className="text-base font-semibold text-slate-900">
                        Triage Assessment
                    </h3>

                    <p className="mt-1 text-sm text-slate-500">
                        Select the initial clinical priority based on assessment by
                        qualified clinical staff.
                    </p>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {triageOptions.map((option) => {
                        const selected =
                            form.triageLevel === option.value;

                        return (
                            <label
                                key={option.value}
                                className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition ${selected
                                    ? `${option.color} ring-2 ring-offset-1 ring-current`
                                    : "border-slate-200 bg-white hover:border-slate-300"
                                    }`}
                            >
                                <input
                                    type="radio"
                                    name="triageLevel"
                                    value={option.value}
                                    checked={selected}
                                    onChange={() =>
                                        updateField("triageLevel", option.value)
                                    }
                                    disabled={submitting}
                                    className="mt-1 accent-emerald-600"
                                />

                                <span>
                                    <span className="block text-sm font-semibold">
                                        {option.label}
                                    </span>

                                    <span className="mt-1 block text-xs opacity-80">
                                        {option.description}
                                    </span>
                                </span>
                            </label>
                        );
                    })}
                </div>
            </section>

            <div className="border-t border-slate-100" />

            {/* ============================================= */}
            {/* ADDITIONAL NOTES */}
            {/* ============================================= */}

            <section>
                <label className={labelClass}>
                    Additional Notes
                </label>

                <textarea
                    rows={3}
                    className={fieldClass}
                    placeholder="Enter any additional information..."
                    value={form.notes}
                    onChange={(e) =>
                        updateField("notes", e.target.value)
                    }
                    disabled={submitting}
                />
            </section>

            {/* ============================================= */}
            {/* ACTIONS */}
            {/* ============================================= */}

            <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">
                <button
                    type="button"
                    onClick={onCancel}
                    disabled={submitting}
                    className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
                >
                    Cancel
                </button>

                <button
                    type="submit"
                    disabled={
                        submitting ||
                        loadingPatients ||
                        !patients.length
                    }
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                    {submitting ? (
                        <>
                            <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                            {initialData ? "Updating..." : "Registering..."}
                        </>
                    ) : (
                        initialData ? "Update Emergency" : "Register Emergency"
                    )}
                </button>
            </div>
        </form>
    );
}
