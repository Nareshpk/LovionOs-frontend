
"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import {
    extractList,
    IntakeOutput,
    nursingApi,
} from "@/lib/nursing-station.api";

import {
    PageShell,
    Notice,
    StatCard,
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
    entryType: "INTAKE",
    category: "ORAL_FLUID",
    amountMl: "",
    notes: "",
};

function getPatientId(patient: Patient | string | undefined): string {
    if (!patient) return "";
    return typeof patient === "string" ? patient : patient._id;
}

function getPatientName(patient: Patient | string | undefined): string {
    if (!patient) return "Unknown";

    if (typeof patient === "string") return patient;

    return (
        patient.fullName ||
        patient.patientName ||
        [patient.firstName, patient.lastName].filter(Boolean).join(" ") ||
        "Unknown"
    );
}

function getErrorMessage(error: unknown): string {
    return error instanceof Error
        ? error.message
        : "Something went wrong. Please try again.";
}

export default function IntakeOutputPage() {
    const [form, setForm] = useState(initial);

    const [items, setItems] = useState<IntakeOutput[]>([]);
    const [patients, setPatients] = useState<Patient[]>([]);
    const [admissions, setAdmissions] = useState<IPDAdmission[]>([]);

    const [patientSearch, setPatientSearch] = useState("");
    const [showPatientDropdown, setShowPatientDropdown] = useState(false);

    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const [saving, setSaving] = useState(false);
    const [loadingPatients, setLoadingPatients] = useState(false);

    async function loadEntries() {
        try {
            const response = await nursingApi.listIntakeOutput({
                page: 1,
                limit: 100,
            });

            setItems(extractList(response));
        } catch (e) {
            setError(getErrorMessage(e));
        }
    }

    async function loadPatientsAndAdmissions() {
        setLoadingPatients(true);
        setError("");

        try {
            const response = await nursingApi.listActiveAdmissions();

            const admissionList = extractList(response) as IPDAdmission[];

            const activeAdmissions = admissionList.filter(
                (admission) => admission.status === "ADMITTED"
            );

            setAdmissions(activeAdmissions);

            const patientMap = new Map<string, Patient>();

            activeAdmissions.forEach((admission) => {
                if (
                    admission.patientId &&
                    typeof admission.patientId === "object" &&
                    admission.patientId._id
                ) {
                    patientMap.set(admission.patientId._id, admission.patientId);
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
        void loadEntries();
        void loadPatientsAndAdmissions();
    }, []);

    const filteredPatients = useMemo(() => {
        const search = patientSearch.trim().toLowerCase();

        if (!search) return patients;

        return patients.filter((patient) => {
            const name = getPatientName(patient).toLowerCase();
            const uhid = (patient.uhid || "").toLowerCase();
            const phone = (patient.phone || "").toLowerCase();

            return (
                name.includes(search) ||
                uhid.includes(search) ||
                phone.includes(search)
            );
        });
    }, [patients, patientSearch]);

    const selectedAdmission = admissions.find(
        (admission) => admission._id === form.admissionId
    );

    function selectPatient(patient: Patient) {
        const admission = admissions.find(
            (item) =>
                getPatientId(item.patientId) === patient._id &&
                item.status === "ADMITTED"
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

        setPatientSearch(getPatientName(patient));
        setShowPatientDropdown(false);
        setError("");
    }

    function handleEntryTypeChange(value: string) {
        setForm((previous) => ({
            ...previous,
            entryType: value,
            category: value === "INTAKE" ? "ORAL_FLUID" : "URINE",
        }));
    }

    async function submit(e: FormEvent) {
        e.preventDefault();

        setError("");
        setSuccess("");

        if (!form.patientId || !form.admissionId) {
            setError("Please select a patient with an active IPD admission.");
            return;
        }

        const amount = Number(form.amountMl);

        if (!form.amountMl || !Number.isFinite(amount) || amount <= 0) {
            setError("Please enter a valid amount in ml.");
            return;
        }

        setSaving(true);

        try {
            await nursingApi.createIntakeOutput({
                ...form,
                entryType: form.entryType as IntakeOutput["entryType"],
                amountMl: amount,
                notes: form.notes.trim(),
            });

            setForm(initial);
            setPatientSearch("");
            setShowPatientDropdown(false);

            setSuccess("Intake/output entry saved successfully.");

            await loadEntries();
        } catch (e) {
            setError(getErrorMessage(e));
        } finally {
            setSaving(false);
        }
    }

    const intake = items
        .filter((item) => item.entryType === "INTAKE")
        .reduce((total, item) => total + Number(item.amountMl || 0), 0);

    const output = items
        .filter((item) => item.entryType === "OUTPUT")
        .reduce((total, item) => total + Number(item.amountMl || 0), 0);

    return (
        <PageShell
            title="Intake & Output"
            description="Track fluid intake and output entries for admitted patients."
        >
            {error && <Notice tone="error">{error}</Notice>}
            {success && <Notice tone="success">{success}</Notice>}

            <div className="grid gap-4 sm:grid-cols-3">
                <StatCard
                    label="Intake total (listed)"
                    value={`${intake} ml`}
                    hint="Based on currently loaded records"
                />

                <StatCard
                    label="Output total (listed)"
                    value={`${output} ml`}
                    hint="Based on currently loaded records"
                />

                <StatCard
                    label="Net balance (listed)"
                    value={`${intake - output} ml`}
                    hint="Intake minus output"
                />
            </div>

            <Panel title="Add Intake / Output">
                <form
                    onSubmit={submit}
                    className="grid gap-4 md:grid-cols-2 xl:grid-cols-3"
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
                                onFocus={() => setShowPatientDropdown(true)}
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
                                                onClick={() => selectPatient(patient)}
                                                className="block w-full border-b border-slate-100 px-4 py-3 text-left last:border-0 hover:bg-slate-50"
                                            >
                                                <span className="block text-sm font-medium text-slate-800">
                                                    {getPatientName(patient)}
                                                </span>

                                                <span className="mt-1 block text-xs text-slate-500">
                                                    UHID: {patient.uhid || "—"} | Phone:{" "}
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

                    {/* IPD Admission Number */}
                    <Field label="IPD Admission ID">
                        <input
                            readOnly
                            required
                            className={`${inputClass} cursor-not-allowed bg-slate-100`}
                            value={
                                selectedAdmission?.admissionNumber ||
                                (form.admissionId ? form.admissionId : "")
                            }
                            placeholder="Auto-filled after selecting patient"
                        />
                    </Field>

                    {/* Entry Type */}
                    <Field label="Entry Type">
                        <select
                            className={inputClass}
                            value={form.entryType}
                            onChange={(e) => handleEntryTypeChange(e.target.value)}
                        >
                            <option value="INTAKE">INTAKE</option>
                            <option value="OUTPUT">OUTPUT</option>
                        </select>
                    </Field>

                    {/* Category */}
                    <Field label="Category">
                        <input
                            required
                            className={inputClass}
                            value={form.category}
                            onChange={(e) =>
                                setForm((previous) => ({
                                    ...previous,
                                    category: e.target.value,
                                }))
                            }
                            placeholder="ORAL_FLUID / IV_FLUID / URINE..."
                        />
                    </Field>

                    {/* Amount */}
                    <Field label="Amount (ml)">
                        <input
                            required
                            min="0.01"
                            step="any"
                            type="number"
                            className={inputClass}
                            value={form.amountMl}
                            onChange={(e) =>
                                setForm((previous) => ({
                                    ...previous,
                                    amountMl: e.target.value,
                                }))
                            }
                            placeholder="Enter amount in ml"
                        />
                    </Field>

                    {/* Notes */}
                    <Field label="Notes">
                        <input
                            className={inputClass}
                            value={form.notes}
                            onChange={(e) =>
                                setForm((previous) => ({
                                    ...previous,
                                    notes: e.target.value,
                                }))
                            }
                            placeholder="Enter notes (optional)"
                        />
                    </Field>

                    <div className="flex items-end">
                        <button
                            type="submit"
                            disabled={saving || loadingPatients}
                            className={buttonClass}
                        >
                            {saving ? "Saving..." : "Save Entry"}
                        </button>
                    </div>
                </form>
            </Panel>

            {/* Recent Entries */}
            <Panel title="Recent Entries">
                {items.length === 0 ? (
                    <Empty />
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[800px] text-left text-sm">
                            <thead>
                                <tr className="border-b border-slate-200 text-xs text-slate-500">
                                    <th className="p-3">Date</th>
                                    <th className="p-3">Type</th>
                                    <th className="p-3">Category</th>
                                    <th className="p-3">Amount</th>
                                    <th className="p-3">Patient</th>
                                    <th className="p-3">Notes</th>
                                </tr>
                            </thead>

                            <tbody>
                                {items.map((item) => (
                                    <tr
                                        key={item._id}
                                        className="border-b border-slate-100 last:border-0"
                                    >
                                        <td className="p-3 text-slate-600">
                                            {formatDate(item.recordedAt)}
                                        </td>

                                        <td className="p-3">
                                            <span
                                                className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${item.entryType === "INTAKE"
                                                    ? "bg-blue-50 text-blue-700"
                                                    : "bg-orange-50 text-orange-700"
                                                    }`}
                                            >
                                                {item.entryType}
                                            </span>
                                        </td>

                                        <td className="p-3 text-slate-600">
                                            {item.category}
                                        </td>

                                        <td className="p-3 font-medium text-slate-800">
                                            {item.amountMl} ml
                                        </td>

                                        <td className="p-3 text-slate-600">
                                            {getPatientName(
                                                item.patientId as Patient | string | undefined
                                            )}
                                        </td>

                                        <td className="p-3 text-slate-600">
                                            {item.notes || "—"}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </Panel>
        </PageShell>
    );
}
