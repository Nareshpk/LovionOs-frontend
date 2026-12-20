
"use client";

import {
    FormEvent,
    useCallback,
    useEffect,
    useMemo,
    useState,
} from "react";

import Link from "next/link";
import { useRouter } from "next/navigation";

import {
    createOPDRegistration,
    getOPDMasterData,
    OPDDoctorOption,
    OPDPatientOption,
    OPDRegistration,
    OPDRegistrationPayload,
    OPDPriority,
    OPDVisitType,
    updateOPDRegistration,
} from "@/lib/hospital-opd-registration-api";

type Props = {
    initialData?: OPDRegistration;
    mode?: "create" | "edit" | "view";
};

const inputClass =
    "w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 disabled:bg-slate-100 disabled:text-slate-500";

const idOf = (value: any): string => {
    if (!value) return "";

    return typeof value === "string"
        ? value
        : String(value._id || value.id || "");
};

const fullName = (value: any): string => {
    if (!value) return "";

    if (typeof value === "string") return value;

    return (
        [
            value.firstName,
            value.middleName,
            value.lastName,
        ]
            .filter(Boolean)
            .join(" ") ||
        value.name ||
        value.patientName ||
        value.doctorName ||
        value.uhid ||
        ""
    );
};

// =====================================================
// SEARCH SELECT
// =====================================================

type SearchSelectProps<T extends { _id: string }> = {
    label: string;
    placeholder: string;
    options: T[];
    value: string;
    onChange: (id: string) => void;
    getLabel: (item: T) => string;
    getDescription: (item: T) => string;
    disabled?: boolean;
};

function SearchSelect<T extends { _id: string }>({
    label,
    placeholder,
    options,
    value,
    onChange,
    getLabel,
    getDescription,
    disabled,
}: SearchSelectProps<T>) {
    const [search, setSearch] = useState("");
    const [open, setOpen] = useState(false);

    const selected = useMemo(
        () => options.find((item) => item._id === value),
        [options, value]
    );

    useEffect(() => {
        if (selected) {
            setSearch(getLabel(selected));
        } else if (!value) {
            setSearch("");
        }
    }, [selected, value, getLabel]);

    const filtered = useMemo(() => {
        const query = search.trim().toLowerCase();

        return options
            .filter((item) => {
                const searchable =
                    `${getLabel(item)} ${getDescription(item)}`.toLowerCase();

                return searchable.includes(query);
            })
            .slice(0, 50);
    }, [options, search, getLabel, getDescription]);

    const selectItem = (item: T) => {
        onChange(item._id);
        setSearch(getLabel(item));
        setOpen(false);
    };

    return (
        <div className="relative">
            <label className="mb-1.5 block text-xs font-medium text-slate-600">
                {label} *
            </label>

            <input
                className={inputClass}
                value={search}
                placeholder={placeholder}
                disabled={disabled}
                autoComplete="off"
                onFocus={() => setOpen(true)}
                onChange={(event) => {
                    setSearch(event.target.value);
                    setOpen(true);

                    if (value) {
                        onChange("");
                    }
                }}
                onKeyDown={(event) => {
                    if (event.key === "Escape") {
                        setOpen(false);
                    }

                    if (
                        event.key === "Enter" &&
                        open &&
                        filtered.length > 0
                    ) {
                        event.preventDefault();
                        selectItem(filtered[0]);
                    }
                }}
            />

            {open && !disabled && (
                <>
                    <button
                        type="button"
                        aria-label="Close options"
                        className="fixed inset-0 z-10 cursor-default"
                        onClick={() => setOpen(false)}
                    />

                    <div className="absolute left-0 right-0 top-full z-20 mt-1 max-h-64 overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-xl">
                        {filtered.length > 0 ? (
                            filtered.map((item) => (
                                <button
                                    type="button"
                                    key={item._id}
                                    onClick={() => selectItem(item)}
                                    className={`block w-full border-b border-slate-100 px-4 py-3 text-left last:border-0 hover:bg-emerald-50 ${value === item._id ? "bg-emerald-50" : ""
                                        }`}
                                >
                                    <span className="block text-sm font-semibold text-slate-800">
                                        {getLabel(item)}
                                    </span>

                                    <span className="mt-1 block text-xs text-slate-500">
                                        {getDescription(item)}
                                    </span>
                                </button>
                            ))
                        ) : (
                            <p className="px-4 py-3 text-sm text-slate-500">
                                No records found
                            </p>
                        )}
                    </div>
                </>
            )}
        </div>
    );
}

// =====================================================
// OPD REGISTRATION FORM
// =====================================================

export default function OPDRegistrationForm({
    initialData,
    mode = "create",
}: Props) {
    const router = useRouter();

    const readOnly = mode === "view";

    // ---------------------------------------------------
    // MASTER DATA
    // ---------------------------------------------------

    const [patients, setPatients] = useState<OPDPatientOption[]>([]);
    const [doctors, setDoctors] = useState<OPDDoctorOption[]>([]);

    // ---------------------------------------------------
    // FORM STATE
    // ---------------------------------------------------

    const [patientId, setPatientId] = useState(
        idOf(initialData?.patientId)
    );

    const [doctorId, setDoctorId] = useState(
        idOf(initialData?.doctorId)
    );

    const [registrationDate, setRegistrationDate] = useState(
        initialData?.registrationDate
            ? initialData.registrationDate.slice(0, 10)
            : new Date().toLocaleDateString("en-CA")
    );

    const [visitType, setVisitType] = useState<OPDVisitType>(
        initialData?.visitType || "WALK_IN"
    );

    const [departmentName, setDepartmentName] = useState(
        initialData?.departmentName || ""
    );

    const [chiefComplaint, setChiefComplaint] = useState(
        initialData?.chiefComplaint || ""
    );

    const [priority, setPriority] = useState<OPDPriority>(
        initialData?.priority || "NORMAL"
    );

    const [notes, setNotes] = useState(
        initialData?.notes || ""
    );

    const [status, setStatus] = useState(
        initialData?.status || "REGISTERED"
    );

    // ---------------------------------------------------
    // LOADING AND ERROR
    // ---------------------------------------------------

    const [masterLoading, setMasterLoading] = useState(true);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    // ---------------------------------------------------
    // LOAD MASTER DATA
    // ---------------------------------------------------

    const loadMaster = useCallback(async () => {
        try {
            setMasterLoading(true);
            setError("");

            const data = await getOPDMasterData();

            setPatients(data.patients || []);
            setDoctors(data.doctors || []);
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Unable to load patients and doctors"
            );
        } finally {
            setMasterLoading(false);
        }
    }, []);

    useEffect(() => {
        loadMaster();
    }, [loadMaster]);

    // ---------------------------------------------------
    // SUBMIT FORM
    // ---------------------------------------------------

    const submit = async (
        event: FormEvent<HTMLFormElement>
    ) => {
        event.preventDefault();

        if (loading) return;

        setError("");

        if (!patientId) {
            setError("Please select a patient.");
            return;
        }

        if (!doctorId) {
            setError("Please select a doctor.");
            return;
        }

        if (!registrationDate) {
            setError("Please select registration date.");
            return;
        }

        const payload: OPDRegistrationPayload = {
            patientId,
            doctorId,

            registrationDate: new Date(
                `${registrationDate}T00:00:00`
            ).toISOString(),

            visitType,
            departmentName: departmentName.trim(),
            chiefComplaint: chiefComplaint.trim(),
            priority,
            notes: notes.trim(),
            status: status as OPDRegistrationPayload["status"],
        };

        try {
            setLoading(true);

            if (mode === "edit" && initialData?._id) {
                await updateOPDRegistration(
                    initialData._id,
                    payload
                );
            } else {
                await createOPDRegistration(payload);
            }

            // IMPORTANT:
            // Client-side navigation only.
            // No window.location.href.
            // No full browser reload.

            router.replace("/dashboard/hospital/opd/registration");

        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Unable to save OPD registration"
            );

            setLoading(false);
        }
    };

    // ===================================================
    // RENDER
    // ===================================================

    return (
        <form onSubmit={submit} className="space-y-5">

            {/* REGISTRATION INFORMATION */}

            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">

                <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h2 className="text-base font-semibold text-slate-900">
                            Registration Information
                        </h2>

                        <p className="mt-1 text-sm text-slate-500">
                            Select the patient and consulting doctor for this OPD visit.
                        </p>
                    </div>

                    {masterLoading && (
                        <span className="rounded-lg bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-700">
                            Loading master data...
                        </span>
                    )}
                </div>

                {/* SUMMARY */}

                {!masterLoading && (
                    <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-3">

                        <div className="rounded-xl bg-slate-50 p-3">
                            <p className="text-xs text-slate-500">
                                Patients
                            </p>

                            <p className="mt-1 text-lg font-semibold text-slate-900">
                                {patients.length}
                            </p>
                        </div>

                        <div className="rounded-xl bg-slate-50 p-3">
                            <p className="text-xs text-slate-500">
                                Doctors
                            </p>

                            <p className="mt-1 text-lg font-semibold text-slate-900">
                                {doctors.length}
                            </p>
                        </div>

                        <div className="col-span-2 rounded-xl bg-slate-50 p-3 sm:col-span-1">
                            <p className="text-xs text-slate-500">
                                Registration Number
                            </p>

                            <p className="mt-1 truncate text-sm font-semibold text-slate-900">
                                {initialData?.registrationNumber ||
                                    (mode === "create" ? "Generated on save" : "—")}
                            </p>
                        </div>

                    </div>
                )}

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">

                    {/* PATIENT */}

                    <SearchSelect
                        label="Patient"
                        placeholder="Search patient name, UHID or phone..."
                        options={patients}
                        value={patientId}
                        onChange={setPatientId}
                        getLabel={(patient) =>
                            fullName(patient) || patient.uhid || patient._id
                        }
                        getDescription={(patient) =>
                            [
                                patient.uhid,
                                patient.phone || patient.phoneNumber,
                                patient.gender,
                            ]
                                .filter(Boolean)
                                .join(" • ")
                        }
                        disabled={readOnly || masterLoading}
                    />

                    {/* DOCTOR */}

                    <SearchSelect
                        label="Doctor"
                        placeholder="Search doctor name or specialization..."
                        options={doctors}
                        value={doctorId}
                        onChange={setDoctorId}
                        getLabel={(doctor) =>
                            fullName(doctor) ||
                            doctor.specialization ||
                            doctor._id
                        }
                        getDescription={(doctor) =>
                            [
                                doctor.specialization,
                                doctor.departmentName,
                                doctor.phone,
                            ]
                                .filter(Boolean)
                                .join(" • ")
                        }
                        disabled={readOnly || masterLoading}
                    />

                    {/* REGISTRATION DATE */}

                    <label>
                        <span className="mb-1.5 block text-xs font-medium text-slate-600">
                            Registration Date *
                        </span>

                        <input
                            type="date"
                            required
                            className={inputClass}
                            value={registrationDate}
                            disabled={readOnly}
                            onChange={(event) =>
                                setRegistrationDate(event.target.value)
                            }
                        />
                    </label>

                    {/* VISIT TYPE */}

                    <label>
                        <span className="mb-1.5 block text-xs font-medium text-slate-600">
                            Visit Type *
                        </span>

                        <select
                            className={inputClass}
                            value={visitType}
                            disabled={readOnly}
                            onChange={(event) =>
                                setVisitType(event.target.value as OPDVisitType)
                            }
                        >
                            <option value="WALK_IN">Walk-in</option>
                            <option value="APPOINTMENT">Appointment</option>
                        </select>
                    </label>

                    {/* DEPARTMENT */}

                    <label>
                        <span className="mb-1.5 block text-xs font-medium text-slate-600">
                            Department
                        </span>

                        <input
                            className={inputClass}
                            value={departmentName}
                            disabled={readOnly}
                            onChange={(event) =>
                                setDepartmentName(event.target.value)
                            }
                            placeholder="e.g. General Medicine"
                        />
                    </label>

                    {/* PRIORITY */}

                    <label>
                        <span className="mb-1.5 block text-xs font-medium text-slate-600">
                            Priority *
                        </span>

                        <select
                            className={inputClass}
                            value={priority}
                            disabled={readOnly}
                            onChange={(event) =>
                                setPriority(event.target.value as OPDPriority)
                            }
                        >
                            <option value="NORMAL">Normal</option>
                            <option value="URGENT">Urgent</option>
                        </select>
                    </label>

                    {/* CHIEF COMPLAINT */}

                    <label className="md:col-span-2">
                        <span className="mb-1.5 block text-xs font-medium text-slate-600">
                            Chief Complaint
                        </span>

                        <textarea
                            className={`${inputClass} min-h-24 resize-y`}
                            value={chiefComplaint}
                            disabled={readOnly}
                            onChange={(event) =>
                                setChiefComplaint(event.target.value)
                            }
                            placeholder="Describe the patient's primary complaint..."
                        />
                    </label>

                    {/* STATUS */}

                    {mode !== "create" && (
                        <label>
                            <span className="mb-1.5 block text-xs font-medium text-slate-600">
                                Registration Status
                            </span>

                            <select
                                className={inputClass}
                                value={status}
                                disabled={readOnly}
                                onChange={(event) =>
                                    setStatus(event.target.value as typeof status)
                                }
                            >
                                <option value="REGISTERED">Registered</option>
                                <option value="CANCELLED">Cancelled</option>
                            </select>
                        </label>
                    )}

                    {/* NOTES */}

                    <label className={mode !== "create" ? "" : "md:col-span-2"}>
                        <span className="mb-1.5 block text-xs font-medium text-slate-600">
                            Additional Notes
                        </span>

                        <textarea
                            className={`${inputClass} min-h-24 resize-y`}
                            value={notes}
                            disabled={readOnly}
                            onChange={(event) =>
                                setNotes(event.target.value)
                            }
                            placeholder="Optional registration notes..."
                        />
                    </label>

                </div>
            </section>

            {/* ERROR */}

            {error && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                    {error}
                </div>
            )}

            {/* ACTION BUTTONS */}

            <div className="flex flex-wrap justify-end gap-3">

                <Link
                    href="/dashboard/hospital/opd/registration"
                    className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                    Back
                </Link>

                {!readOnly && (
                    <button
                        type="submit"
                        disabled={loading || masterLoading}
                        className="rounded-xl bg-emerald-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        {loading
                            ? "Saving..."
                            : mode === "edit"
                                ? "Update Registration"
                                : "Register Patient"}
                    </button>
                )}

            </div>
        </form>
    );
}
