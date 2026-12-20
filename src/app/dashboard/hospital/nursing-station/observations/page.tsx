
"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";

import {
    extractList,
    NursingObservation,
    nursingApi,
} from "@/lib/nursing-station.api";

import {
    PageShell,
    Notice,
    Panel,
    Field,
    inputClass,
    buttonClass,
    Empty,
    formatDate,
} from "@/components/hospital/nursing-ui";

interface Patient {
    _id: string;
    firstName?: string;
    lastName?: string;
    fullName?: string;
    patientName?: string;
    name?: string;
    uhid?: string;
    phone?: string;
}

interface IPDAdmission {
    _id: string;
    admissionNumber?: string;
    patientId: Patient | string;
    status: string;
}

const initial = {
    patientId: "",
    admissionId: "",
    title: "",
    details: "",
    severity: "NORMAL",
};

function getPatientId(patient: Patient | string | undefined): string {
    if (!patient) return "";

    return typeof patient === "string" ? patient : patient._id;
}

function getPatientNameFromObject(patient: Patient | undefined): string {
    if (!patient) return "";

    return (
        patient.fullName ||
        patient.patientName ||
        patient.name ||
        [patient.firstName, patient.lastName].filter(Boolean).join(" ") ||
        ""
    );
}

function getErrorMessage(error: unknown): string {
    return error instanceof Error
        ? error.message
        : "Something went wrong. Please try again.";
}

export default function ObservationsPage() {
    const [form, setForm] = useState(initial);

    const [items, setItems] = useState<NursingObservation[]>([]);
    const [patients, setPatients] = useState<Patient[]>([]);
    const [admissions, setAdmissions] = useState<IPDAdmission[]>([]);

    const [patientSearch, setPatientSearch] = useState("");
    const [showPatientDropdown, setShowPatientDropdown] = useState(false);

    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const [saving, setSaving] = useState(false);
    const [loadingPatients, setLoadingPatients] = useState(false);
    const [loadingObservations, setLoadingObservations] = useState(false);

    // Load observations
    async function loadObservations() {
        setLoadingObservations(true);

        try {
            const response = await nursingApi.listObservations({
                page: 1,
                limit: 50,
            });

            setItems(extractList(response));
        } catch (e) {
            setError(getErrorMessage(e));
        } finally {
            setLoadingObservations(false);
        }
    }

    // Load active admissions and patient details
    async function loadPatientsAndAdmissions() {
        setLoadingPatients(true);

        try {
            const response = await nursingApi.listActiveAdmissions();

            const admissionList = extractList(response) as IPDAdmission[];

            const activeAdmissions = admissionList.filter(
                (admission) =>
                    admission.status?.toUpperCase() === "ADMITTED"
            );

            setAdmissions(activeAdmissions);

            const patientMap = new Map<string, Patient>();

            activeAdmissions.forEach((admission) => {
                const patient = admission.patientId;

                if (
                    patient &&
                    typeof patient === "object" &&
                    patient._id
                ) {
                    patientMap.set(patient._id, patient);
                }
            });

            setPatients(Array.from(patientMap.values()));
        } catch (e) {
            setError(getErrorMessage(e));
        } finally {
            setLoadingPatients(false);
        }
    }

    useEffect(() => {
        void loadObservations();
        void loadPatientsAndAdmissions();
    }, []);

    // Create patient lookup map
    const patientById = useMemo(() => {
        const map = new Map<string, Patient>();

        patients.forEach((patient) => {
            map.set(patient._id, patient);
        });

        admissions.forEach((admission) => {
            const patient = admission.patientId;

            if (
                patient &&
                typeof patient === "object" &&
                patient._id
            ) {
                map.set(patient._id, patient);
            }
        });

        return map;
    }, [patients, admissions]);

    // Resolve patient name from object or MongoDB ID
    function getPatientName(
        patient: Patient | string | undefined
    ): string {
        if (!patient) return "Unknown";

        if (typeof patient === "object") {
            const populatedName = getPatientNameFromObject(patient);

            if (populatedName) return populatedName;

            const matchedPatient = patientById.get(patient._id);

            return (
                getPatientNameFromObject(matchedPatient) ||
                "Patient details unavailable"
            );
        }

        const matchedPatient = patientById.get(patient);

        return (
            getPatientNameFromObject(matchedPatient) ||
            "Patient details unavailable"
        );
    }

    // Patient autocomplete filtering
    const filteredPatients = useMemo(() => {
        const search = patientSearch.trim().toLowerCase();

        if (!search) return patients;

        return patients.filter((patient) => {
            const name = getPatientNameFromObject(patient).toLowerCase();
            const uhid = (patient.uhid || "").toLowerCase();
            const phone = (patient.phone || "").toLowerCase();

            return (
                name.includes(search) ||
                uhid.includes(search) ||
                phone.includes(search)
            );
        });
    }, [patients, patientSearch]);

    // Selected admission
    const selectedAdmission = admissions.find(
        (admission) => admission._id === form.admissionId
    );

    // Select patient
    function selectPatient(patient: Patient) {
        const admission = admissions.find(
            (item) =>
                getPatientId(item.patientId) === patient._id &&
                item.status?.toUpperCase() === "ADMITTED"
        );

        if (!admission) {
            setError("No active IPD admission found for this patient.");
            return;
        }

        setForm((previous) => ({
            ...previous,
            patientId: patient._id,
            admissionId: admission._id,
        }));

        setPatientSearch(
            getPatientNameFromObject(patient) || "Unknown Patient"
        );

        setShowPatientDropdown(false);
        setError("");
    }

    // Submit observation
    async function submit(e: FormEvent) {
        e.preventDefault();

        setError("");
        setSuccess("");

        if (!form.patientId || !form.admissionId) {
            setError(
                "Please select a patient with an active IPD admission."
            );
            return;
        }

        if (!form.title.trim()) {
            setError("Please enter an observation title.");
            return;
        }

        if (!form.details.trim()) {
            setError("Please enter observation details.");
            return;
        }

        setSaving(true);

        try {
            await nursingApi.createObservation({
                ...form,
                title: form.title.trim(),
                details: form.details.trim(),
                severity: form.severity as NursingObservation["severity"],
            });

            setForm(initial);
            setPatientSearch("");
            setShowPatientDropdown(false);

            setSuccess("Patient observation saved successfully.");

            await loadObservations();
        } catch (e) {
            setError(getErrorMessage(e));
        } finally {
            setSaving(false);
        }
    }

    // Severity badge styling
    function getSeverityClass(severity: string) {
        switch (severity) {
            case "CRITICAL":
                return "bg-rose-100 text-rose-700";

            case "WARNING":
                return "bg-amber-100 text-amber-700";

            default:
                return "bg-emerald-100 text-emerald-700";
        }
    }

    return (
        <PageShell
            title="Patient Observations"
            description="Record patient condition observations and flag warning or critical findings."
        >
            {error && <Notice tone="error">{error}</Notice>}
            {success && <Notice tone="success">{success}</Notice>}

            {/* Add Observation */}
            <Panel title="Add Observation">
                <form
                    onSubmit={submit}
                    className="grid gap-4 md:grid-cols-2"
                >
                    {/* Patient Autocomplete */}
                    <Field label="Patient">
                        <div className="relative">
                            <input
                                required
                                autoComplete="off"
                                className={inputClass}
                                placeholder={
                                    loadingPatients
                                        ? "Loading patients..."
                                        : "Search patient name, UHID or phone"
                                }
                                value={patientSearch}
                                disabled={loadingPatients}
                                onFocus={() =>
                                    setShowPatientDropdown(true)
                                }
                                onChange={(e) => {
                                    setPatientSearch(e.target.value);
                                    setShowPatientDropdown(true);

                                    setForm((previous) => ({
                                        ...previous,
                                        patientId: "",
                                        admissionId: "",
                                    }));
                                }}
                            />

                            {showPatientDropdown && (
                                <div className="absolute left-0 right-0 top-full z-30 mt-1 max-h-60 overflow-y-auto rounded-lg border border-slate-200 bg-white shadow-lg">
                                    {filteredPatients.length > 0 ? (
                                        filteredPatients.map((patient) => (
                                            <button
                                                key={patient._id}
                                                type="button"
                                                onClick={() =>
                                                    selectPatient(patient)
                                                }
                                                className="block w-full border-b border-slate-100 px-4 py-3 text-left last:border-0 hover:bg-slate-50"
                                            >
                                                <span className="block text-sm font-medium text-slate-800">
                                                    {getPatientNameFromObject(
                                                        patient
                                                    ) || "Unknown Patient"}
                                                </span>

                                                <span className="mt-1 block text-xs text-slate-500">
                                                    UHID: {patient.uhid || "—"}{" "}
                                                    | Phone:{" "}
                                                    {patient.phone || "—"}
                                                </span>
                                            </button>
                                        ))
                                    ) : (
                                        <div className="px-4 py-3 text-sm text-slate-500">
                                            {loadingPatients
                                                ? "Loading patients..."
                                                : "No admitted patients found."}
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    </Field>

                    {/* IPD Admission ID */}
                    <Field label="IPD Admission ID">
                        <input
                            required
                            readOnly
                            className={`${inputClass} cursor-not-allowed bg-slate-100`}
                            value={
                                selectedAdmission?.admissionNumber ||
                                form.admissionId
                            }
                            placeholder="Auto-filled after selecting patient"
                        />
                    </Field>

                    {/* Title */}
                    <Field label="Title">
                        <input
                            required
                            className={inputClass}
                            value={form.title}
                            onChange={(e) =>
                                setForm((previous) => ({
                                    ...previous,
                                    title: e.target.value,
                                }))
                            }
                            placeholder="Enter observation title"
                        />
                    </Field>

                    {/* Severity */}
                    <Field label="Severity">
                        <select
                            className={inputClass}
                            value={form.severity}
                            onChange={(e) =>
                                setForm((previous) => ({
                                    ...previous,
                                    severity: e.target.value,
                                }))
                            }
                        >
                            {["NORMAL", "WARNING", "CRITICAL"].map(
                                (severity) => (
                                    <option key={severity} value={severity}>
                                        {severity}
                                    </option>
                                )
                            )}
                        </select>
                    </Field>

                    {/* Details */}
                    <div className="md:col-span-2">
                        <Field label="Details">
                            <textarea
                                required
                                rows={4}
                                className={inputClass}
                                value={form.details}
                                onChange={(e) =>
                                    setForm((previous) => ({
                                        ...previous,
                                        details: e.target.value,
                                    }))
                                }
                                placeholder="Enter patient observation details"
                            />
                        </Field>
                    </div>

                    <div>
                        <button
                            type="submit"
                            disabled={saving || loadingPatients}
                            className={buttonClass}
                        >
                            {saving ? "Saving..." : "Save Observation"}
                        </button>
                    </div>
                </form>
            </Panel>

            {/* Recent Observations */}
            <Panel title="Recent Observations">
                {loadingObservations ? (
                    <div className="py-8 text-center text-sm text-slate-500">
                        Loading observations...
                    </div>
                ) : items.length === 0 ? (
                    <Empty />
                ) : (
                    <div className="space-y-3">
                        {items.map((observation) => {
                            const patient = observation.patientId as
                                | Patient
                                | string
                                | undefined;

                            return (
                                <article
                                    key={observation._id}
                                    className="rounded-xl border border-slate-200 bg-white p-4"
                                >
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <h3 className="font-semibold text-slate-900">
                                            {observation.title}
                                        </h3>

                                        <span
                                            className={`rounded-full px-2.5 py-1 text-xs font-bold ${getSeverityClass(
                                                observation.severity
                                            )}`}
                                        >
                                            {observation.severity}
                                        </span>
                                    </div>

                                    <p className="mt-2 text-sm text-slate-600">
                                        {observation.details}
                                    </p>

                                    <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-400">
                                        <span>
                                            {formatDate(
                                                observation.observedAt
                                            )}
                                        </span>

                                        <span>
                                            Patient:{" "}
                                            <strong className="font-medium text-slate-600">
                                                {getPatientName(patient)}
                                            </strong>
                                        </span>
                                    </div>
                                </article>
                            );
                        })}
                    </div>
                )}
            </Panel>
        </PageShell>
    );
}
