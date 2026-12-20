"use client";
import { FormEvent, useEffect, useMemo, useState } from "react";
import {
    extractList,
    MedicationAdministration,
    nursingApi,
} from "@/lib/nursing-station.api";
import { API_URL } from "@/lib/api";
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

// ======================================================
// TYPES

// ======================================================

interface Patient {
    _id: string;
    firstName: string;
    lastName?: string;
    uhid?: string;
    phone?: string;
    status?: string;
}

interface IPDAdmission {
    _id: string;
    admissionNumber?: string;
    patientId: Patient | string;
    status: string;
}

type MedicationAdministrationRecord = Omit<
    MedicationAdministration,
    "patientId"
> & {
    patientId?: Patient | string;
};

interface PrescriptionMedicine {
    _id?: string;
    medicineId?: string | { _id: string };
    medicineName: string;
    genericName?: string;
    strength?: string;
    dosage: string;
    route?: string;
    frequency?: string;
    durationDays?: number;
    quantity?: number;
    foodTiming?: string;
    instructions?: string;
}

interface Prescription {
    _id: string;
    prescriptionNumber?: string;
    status: string;
    patientId: Patient | string;
    medicines: PrescriptionMedicine[];
}

interface PrescriptionListResponse {
    success: boolean;
    message?: string;
    data?: Prescription[];
    pagination?: {
        total: number;
        page: number;
        limit: number;
        totalPages: number;
    };
}

type AdministrationStatus =
    | "GIVEN"
    | "NOT_GIVEN"
    | "REFUSED"
    | "HELD";

interface MedicineAdministrationRow {
    key: string;
    medicine: PrescriptionMedicine;
    medicineId: string;
    medicineName: string;
    dose: string;
    route: string;
    scheduledAt: string;
    administeredAt: string;
    status: AdministrationStatus;
    reason: string;
    notes: string;
}

// ======================================================
// INITIAL STATE

// ======================================================

const initial = {
    patientId: "",
    admissionId: "",
    prescriptionId: "",
    medicineId: "",
    medicineName: "",
    dose: "",
    route: "ORAL",
    scheduledAt: "",
    administeredAt: "",
    status: "GIVEN",
    reason: "",
    notes: "",
};

// ======================================================
// HELPERS

// ======================================================

function getPatientId(
    value: Patient | string | undefined
): string {
    if (!value) return "";
    return typeof value === "string"
        ? value
        : value._id;
}

function getPatientName(patient: Patient): string {
    return `${patient.firstName || ""} ${patient.lastName || ""}`.trim();
}

function getPatientLabel(
    value: Patient | string | undefined
): string {
    if (!value) return "Unknown Patient";
    if (typeof value === "string") return "Patient";
    return getPatientName(value) || value.uhid || "Unknown Patient";
}

function getDateValue(
    value: string
): string | undefined {
    if (!value) return undefined;
    const date = new Date(value);
    return Number.isNaN(date.getTime())
        ? undefined
        : date.toISOString();
}

function getMedicineId(
    medicine: PrescriptionMedicine
): string {
    if (!medicine.medicineId) return "";
    return typeof medicine.medicineId === "string"
        ? medicine.medicineId
        : medicine.medicineId._id;
}

function getErrorMessage(error: unknown): string {
    return error instanceof Error
        ? error.message
        : "Something went wrong.";
}

// ======================================================
// COMPONENT

// ======================================================

export default function MedicationAdministrationPage() {
    const [form, setForm] = useState(initial);
    const [items, setItems] = useState<
        MedicationAdministrationRecord[]
    >([]);
    const [patients, setPatients] = useState<Patient[]>([]);
    const [admissions, setAdmissions] = useState<IPDAdmission[]>([]);
    // Patient autocomplete
    const [patientSearch, setPatientSearch] = useState("");
    const [showPatientDropdown, setShowPatientDropdown] =
        useState(false);
    // Prescriptions
    const [prescriptions, setPrescriptions] = useState<Prescription[]>(
        []
    );
    const [selectedPrescription, setSelectedPrescription] =
        useState<Prescription | null>(null);
    const [prescriptionMessage, setPrescriptionMessage] =
        useState("");
    const [loadingPrescriptions, setLoadingPrescriptions] =
        useState(false);
    // Medicine administration rows
    const [medicineRows, setMedicineRows] = useState<
        MedicineAdministrationRow[]
    >([]);
    // Messages
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    // Loading
    const [savingAll, setSavingAll] = useState(false);
    const [loadingPatients, setLoadingPatients] = useState(true);

    // ==================================================
    // FILTER PATIENTS

    // ==================================================
    const filteredPatients = useMemo(() => {
        const search = patientSearch.trim().toLowerCase();
        if (!search) {
            return patients.slice(0, 10);
        }
        return patients
            .filter((patient) => {
                const name = getPatientName(patient).toLowerCase();
                const uhid = (patient.uhid || "").toLowerCase();
                const phone = (patient.phone || "").toLowerCase();
                return (
                    name.includes(search) ||
                    uhid.includes(search) ||
                    phone.includes(search)
                );
            })
            .slice(0, 10);
    }, [patients, patientSearch]);

    // ==================================================
    // LOAD ADMINISTRATION RECORDS

    // ==================================================
    async function load() {
        try {
            const result =
                await nursingApi.listMedicationAdministrations({
                    page: 1,
                    limit: 50,
                });
            setItems(
                extractList(result) as MedicationAdministrationRecord[]
            );
        } catch (error) {
            setError(getErrorMessage(error));
        }
    }

    // ==================================================
    // LOAD ACTIVE IPD ADMISSIONS

    // ==================================================
    async function loadPatientsAndAdmissions() {
        setLoadingPatients(true);
        setError("");
        try {
            const result =
                await nursingApi.listActiveAdmissions();
            const admissionList =
                extractList(result) as IPDAdmission[];
            const admittedList = admissionList.filter(
                (admission) => admission.status === "ADMITTED"
            );
            setAdmissions(admittedList);
            const patientMap = new Map<string, Patient>();
            admittedList.forEach((admission) => {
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
        } catch (error) {
            setError(
                getErrorMessage(error) ||
                "Unable to load admitted patients."
            );
        } finally {
            setLoadingPatients(false);
        }
    }

    // ==================================================
    // LOAD PATIENT PRESCRIPTIONS

    // ==================================================
    async function loadPatientPrescriptions(patientId: string) {
        setLoadingPrescriptions(true);
        setPrescriptions([]);
        setSelectedPrescription(null);
        setMedicineRows([]);
        setPrescriptionMessage("");
        setForm((previous) => ({
            ...previous,
            prescriptionId: "",
            medicineId: "",
            medicineName: "",
            dose: "",
            route: "ORAL",
        }));
        try {
            const token =
                typeof window !== "undefined"
                    ? localStorage.getItem("pharmaos_token")
                    : null;
            const query = new URLSearchParams({
                patientId,
                status: "ACTIVE",
                page: "1",
                limit: "100",
            });
            const baseUrl = API_URL.replace(/\/+$/, "");
            const response = await fetch(
                `${baseUrl}/hospital/prescriptions?${query.toString()}`,
                {
                    method: "GET",
                    headers: {
                        "Content-Type": "application/json",
                        ...(token
                            ? {
                                Authorization: `Bearer ${token}`,
                            }
                            : {}),
                    },
                }
            );
            if (response.status === 401) {
                localStorage.removeItem("pharmaos_token");
                localStorage.removeItem("pharmaos_user");
                window.location.href = "/login";
                throw new Error(
                    "Session expired. Please login again."
                );
            }
            const result =
                (await response.json().catch(() => ({}))) as
                PrescriptionListResponse;
            if (!response.ok) {
                throw new Error(
                    result.message ||
                    "Unable to load patient prescriptions."
                );
            }
            const prescriptionList = Array.isArray(result.data)
                ? result.data
                : [];
            const activePrescriptions = prescriptionList.filter(
                (prescription) => prescription.status === "ACTIVE"
            );
            setPrescriptions(activePrescriptions);
            if (activePrescriptions.length === 0) {
                setPrescriptionMessage(
                    "This patient does not have an active prescription. Please create a prescription first."
                );
            }
        } catch (error) {
            setPrescriptionMessage(getErrorMessage(error));
        } finally {
            setLoadingPrescriptions(false);
        }
    }

    // ==================================================
    // INITIAL LOAD

    // ==================================================
    useEffect(() => {
        void load();
        void loadPatientsAndAdmissions();
    }, []);

    // ==================================================
    // SELECT PATIENT

    // ==================================================
    async function handlePatientSelect(patient: Patient) {
        const matchingAdmission = admissions.find(
            (admission) =>
                getPatientId(admission.patientId) === patient._id &&
                admission.status === "ADMITTED"
        );
        setForm({
            ...initial,
            patientId: patient._id,
            admissionId: matchingAdmission?._id || "",
        });
        setPrescriptions([]);
        setSelectedPrescription(null);
        setMedicineRows([]);
        setPrescriptionMessage("");
        setPatientSearch(
            `${getPatientName(patient)}${patient.uhid ? ` (${patient.uhid})` : ""
            }`
        );
        setShowPatientDropdown(false);
        if (!matchingAdmission) {
            setError(
                "No active IPD admission found for this patient."
            );
            return;
        }
        setError("");
        setSuccess("");
        await loadPatientPrescriptions(patient._id);
    }

    // ==================================================
    // PATIENT SEARCH

    // ==================================================
    function handlePatientSearch(value: string) {
        setPatientSearch(value);
        setShowPatientDropdown(true);
        setForm(initial);
        setPrescriptions([]);
        setSelectedPrescription(null);
        setMedicineRows([]);
        setPrescriptionMessage("");
        setError("");
        setSuccess("");
    }

    // ==================================================
    // SELECT PRESCRIPTION

    // ==================================================
    function handlePrescriptionSelect(prescriptionId: string) {
        const prescription =
            prescriptions.find(
                (item) => item._id === prescriptionId
            ) || null;
        setSelectedPrescription(prescription);
        const medicines = prescription?.medicines || [];
        const rows: MedicineAdministrationRow[] = medicines.map(
            (medicine, index) => ({
                key: `${prescriptionId}-${index}`,
                medicine,
                medicineId: getMedicineId(medicine),
                medicineName: medicine.medicineName,
                dose: medicine.dosage || "",
                route: medicine.route || "ORAL",
                scheduledAt: "",
                administeredAt: "",
                status: "GIVEN",
                reason: "",
                notes: "",
            })
        );
        setMedicineRows(rows);
        setForm((previous) => ({
            ...previous,
            prescriptionId: prescription?._id || "",
            medicineId: "",
            medicineName: "",
            dose: "",
            route: "ORAL",
        }));
        if (prescription && medicines.length === 0) {
            setPrescriptionMessage(
                "No medicines found in this prescription."
            );
        } else {
            setPrescriptionMessage("");
        }
        setError("");
        setSuccess("");
    }

    // ==================================================
    // UPDATE MEDICINE ROW

    // ==================================================
    function updateMedicineRow(
        key: string,
        field: keyof MedicineAdministrationRow,
        value: string
    ) {
        setMedicineRows((previous) =>
            previous.map((row) =>
                row.key === key
                    ? { ...row, [field]: value }
                    : row
            )
        );
    }

    // ==================================================
    // SAVE ALL MEDICINES

    // ==================================================
    async function submit(e: FormEvent) {
        e.preventDefault();
        if (savingAll) return;
        setSavingAll(true);
        setError("");
        setSuccess("");
        try {
            if (!form.patientId) {
                throw new Error("Please select a patient.");
            }
            if (!form.admissionId) {
                throw new Error("No active IPD admission found for this patient.");
            }
            if (!form.prescriptionId || !selectedPrescription) {
                throw new Error("Please select an active prescription.");
            }
            if (medicineRows.length === 0) {
                throw new Error("No medicines found in this prescription.");
            }
            // Validate every row before sending the bulk request.
            for (const row of medicineRows) {
                if (!row.medicineId) {
                    throw new Error(
                        `Medicine ID is missing for ${row.medicineName}. Check the prescription medicine data.`
                    );
                }
                if (!row.dose.trim()) {
                    throw new Error(`Please enter the dose for ${row.medicineName}.`);
                }
                if (!row.route.trim()) {
                    throw new Error(`Please select the route for ${row.medicineName}.`);
                }
                if (!row.scheduledAt || !getDateValue(row.scheduledAt)) {
                    throw new Error(
                        `Please enter a valid scheduled time for ${row.medicineName}.`
                    );
                }
                if (
                    row.status === "GIVEN" &&
                    (!row.administeredAt || !getDateValue(row.administeredAt))
                ) {
                    throw new Error(
                        `Please enter the administered time for ${row.medicineName}.`
                    );
                }
            }
            // Send all medicines in ONE request.
            const result = await nursingApi.createBulkMedicationAdministrations({
                patientId: form.patientId,
                admissionId: form.admissionId,
                medicines: medicineRows.map((row) => {
                    const administeredAt = getDateValue(row.administeredAt);
                    return {
                        prescriptionId: form.prescriptionId,
                        medicineId: row.medicineId,
                        medicineName: row.medicineName,
                        dose: row.dose.trim(),
                        route: row.route,
                        scheduledAt: getDateValue(row.scheduledAt)!,
                        ...(administeredAt ? { administeredAt } : {}),
                        status: row.status,
                        reason: row.reason.trim(),
                        notes: row.notes.trim(),
                    };
                }),
            });
            await load();
            const savedCount = Number(result.savedCount || 0);
            const failedCount = Number(result.failedCount || 0);
            if (failedCount > 0) {
                const failedIndexes = new Set(
                    (result.failedRecords || [])
                        .map((failure) => Number(failure.index))
                        .filter(
                            (index) =>
                                Number.isInteger(index) &&
                                index >= 0 &&
                                index < medicineRows.length
                        )
                );
                const failedRows =
                    failedIndexes.size > 0
                        ? medicineRows.filter((_, index) => failedIndexes.has(index))
                        : result.failedRecords?.length
                            ? medicineRows.filter((row) =>
                                result.failedRecords.some(
                                    (failure) =>
                                        (failure.medicineId &&
                                            failure.medicineId === row.medicineId) ||
                                        (failure.medicineName &&
                                            failure.medicineName === row.medicineName),
                                ),
                            )
                            : medicineRows;
                const firstFailure =
                    result.failedRecords?.[0]?.message ||
                    "Some medicine records could not be saved.";
                setMedicineRows(failedRows);
                setSuccess(
                    savedCount > 0
                        ? `${savedCount} medicine record(s) saved successfully.`
                        : ""
                );
                setError(
                    `${failedCount} medicine record(s) could not be saved. Only failed rows remain for retry. ${firstFailure}`
                );
            } else {
                setSuccess(
                    `All ${savedCount} medicine administration record(s) saved successfully.`
                );
                setForm(initial);
                setPatientSearch("");
                setShowPatientDropdown(false);
                setPrescriptions([]);
                setSelectedPrescription(null);
                setMedicineRows([]);
                setPrescriptionMessage("");
            }
        } catch (submitError) {
            setError(getErrorMessage(submitError));
        } finally {
            setSavingAll(false);
        }
    }

    // ==================================================
    // RENDER

    // ==================================================
    return (
        <PageShell
            title="Medication Administration"
            description="Record medication doses administered to admitted patients. This screen records administration; it does not dispense stock."
        >
            {error && (
                <Notice tone="error">
                    {error}
                </Notice>
            )}
            {success && (
                <Notice tone="success">
                    {success}
                </Notice>
            )}
            <Panel title="Record Medication Administration">
                <form
                    onSubmit={submit}
                    className="grid gap-4 md:grid-cols-2 xl:grid-cols-3"
                >
                    <Field label="Patient Name">
                        <div className="relative">
                            <input
                                type="text"
                                required
                                className={inputClass}
                                placeholder={
                                    loadingPatients
                                        ? "Loading admitted patients..."
                                        : "Search patient name, UHID or phone"
                                }
                                value={patientSearch}
                                disabled={loadingPatients}
                                autoComplete="off"
                                onFocus={() =>
                                    setShowPatientDropdown(true)
                                }
                                onChange={(e) =>
                                    handlePatientSearch(e.target.value)
                                }
                            />
                            {showPatientDropdown &&
                                !loadingPatients && (
                                    <div className="absolute left-0 right-0 top-full z-30 mt-1 max-h-64 overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-xl">
                                        {filteredPatients.length > 0 ? (
                                            filteredPatients.map(
                                                (patient) => (
                                                    <button
                                                        type="button"
                                                        key={patient._id}
                                                        onClick={() =>
                                                            handlePatientSelect(
                                                                patient
                                                            )
                                                        }
                                                        className="block w-full border-b border-slate-100 px-4 py-3 text-left last:border-0 hover:bg-emerald-50"
                                                    >
                                                        <div className="font-semibold text-slate-800">
                                                            {getPatientName(
                                                                patient
                                                            )}
                                                        </div>
                                                        <div className="mt-1 text-xs text-slate-500">
                                                            UHID:{" "}
                                                            {patient.uhid || "-"}
                                                            {" · "}
                                                            Phone:{" "}
                                                            {patient.phone || "-"}
                                                        </div>
                                                    </button>
                                                )
                                            )
                                        ) : (
                                            <div className="px-4 py-3 text-sm text-slate-500">
                                                No admitted patients found.
                                            </div>
                                        )}
                                    </div>
                                )}
                        </div>
                    </Field>
                    <Field label="IPD Admission">
                        <input
                            type="text"
                            readOnly
                            className={`${inputClass} bg-slate-50 text-slate-600`}
                            value={
                                admissions.find(
                                    (admission) =>
                                        admission._id === form.admissionId
                                )?.admissionNumber || ""
                            }
                            placeholder="Automatically filled after patient selection"
                        />
                    </Field>
                    <Field label="Prescription">
                        <select
                            className={inputClass}
                            value={form.prescriptionId}
                            disabled={
                                !form.patientId ||
                                loadingPrescriptions ||
                                prescriptions.length === 0
                            }
                            onChange={(e) =>
                                handlePrescriptionSelect(e.target.value)
                            }
                        >
                            <option value="">
                                {loadingPrescriptions
                                    ? "Loading prescriptions..."
                                    : "Select Prescription"}
                            </option>
                            {prescriptions.map((prescription, index) => (
                                <option
                                    key={prescription._id}
                                    value={prescription._id}
                                >
                                    {prescription.prescriptionNumber ||
                                        `Prescription ${index + 1}`}
                                </option>
                            ))}
                        </select>
                        {loadingPrescriptions && (
                            <p className="mt-2 text-sm text-slate-500">
                                Loading patient prescriptions...
                            </p>
                        )}
                        {prescriptionMessage && (
                            <p className="mt-2 text-sm text-rose-600">
                                {prescriptionMessage}
                            </p>
                        )}
                        {!loadingPrescriptions &&
                            selectedPrescription && (
                                <p className="mt-2 text-sm text-emerald-600">
                                    Prescription loaded successfully.
                                </p>
                            )}
                    </Field>
                    {selectedPrescription && (
                        <div className="md:col-span-2 xl:col-span-3">
                            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                                <div>
                                    <h3 className="text-base font-semibold text-slate-800">
                                        Prescription Medicines
                                    </h3>
                                    <p className="text-sm text-slate-500">
                                        Record each medicine separately.
                                    </p>
                                </div>
                                <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                                    {medicineRows.length} Medicines
                                </span>
                            </div>
                            {medicineRows.length === 0 ? (
                                <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-700">
                                    No medicines available in this prescription.
                                </div>
                            ) : (
                                <div className="overflow-x-auto rounded-xl border border-slate-200">
                                    <table className="w-full min-w-[1450px] text-left text-sm">
                                        <thead className="bg-slate-50">
                                            <tr className="text-xs text-slate-500">
                                                <th className="p-3">
                                                    Medicine
                                                </th>
                                                <th className="p-3">
                                                    Dose
                                                </th>
                                                <th className="p-3">
                                                    Route
                                                </th>
                                                <th className="p-3">
                                                    Scheduled At
                                                </th>
                                                <th className="p-3">
                                                    Administered At
                                                </th>
                                                <th className="p-3">
                                                    Status
                                                </th>
                                                <th className="p-3">
                                                    Reason
                                                </th>
                                                <th className="p-3">
                                                    Notes
                                                </th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {medicineRows.map((row) => (
                                                <tr
                                                    key={row.key}
                                                    className="border-t border-slate-100 align-top"
                                                >
                                                    <td className="p-3">
                                                        <div className="font-semibold text-slate-800">
                                                            {row.medicineName}
                                                        </div>
                                                        {row.medicine.strength && (
                                                            <div className="mt-1 text-xs text-slate-500">
                                                                {row.medicine.strength}
                                                            </div>
                                                        )}
                                                        {row.medicine.frequency && (
                                                            <div className="mt-1 text-xs text-slate-500">
                                                                {row.medicine.frequency}
                                                            </div>
                                                        )}
                                                        {!row.medicineId && (
                                                            <div className="mt-1 text-xs text-rose-600">
                                                                Medicine ID missing
                                                            </div>
                                                        )}
                                                    </td>
                                                    <td className="p-3">
                                                        <input
                                                            type="text"
                                                            required
                                                            className={`${inputClass} min-w-28`}
                                                            value={row.dose}
                                                            onChange={(e) =>
                                                                updateMedicineRow(
                                                                    row.key,
                                                                    "dose",
                                                                    e.target.value
                                                                )
                                                            }
                                                        />
                                                    </td>
                                                    <td className="p-3">
                                                        <select
                                                            className={`${inputClass} min-w-28`}
                                                            value={row.route}
                                                            onChange={(e) =>
                                                                updateMedicineRow(
                                                                    row.key,
                                                                    "route",
                                                                    e.target.value
                                                                )
                                                            }
                                                        >
                                                            {[
                                                                "ORAL",
                                                                "IV",
                                                                "IM",
                                                                "SC",
                                                                "TOPICAL",
                                                                "INHALATION",
                                                                "OTHER",
                                                            ].map((route) => (
                                                                <option
                                                                    key={route}
                                                                    value={route}
                                                                >
                                                                    {route}
                                                                </option>
                                                            ))}
                                                        </select>
                                                    </td>
                                                    <td className="p-3">
                                                        <input
                                                            type="datetime-local"
                                                            required
                                                            className={`${inputClass} min-w-44`}
                                                            value={row.scheduledAt}
                                                            onChange={(e) =>
                                                                updateMedicineRow(
                                                                    row.key,
                                                                    "scheduledAt",
                                                                    e.target.value
                                                                )
                                                            }
                                                        />
                                                    </td>
                                                    <td className="p-3">
                                                        <input
                                                            type="datetime-local"
                                                            className={`${inputClass} min-w-44`}
                                                            value={row.administeredAt}
                                                            disabled={
                                                                row.status !== "GIVEN"
                                                            }
                                                            onChange={(e) =>
                                                                updateMedicineRow(
                                                                    row.key,
                                                                    "administeredAt",
                                                                    e.target.value
                                                                )
                                                            }
                                                        />
                                                    </td>
                                                    <td className="p-3">
                                                        <select
                                                            className={`${inputClass} min-w-32`}
                                                            value={row.status}
                                                            onChange={(e) => {
                                                                const status =
                                                                    e.target.value as AdministrationStatus;
                                                                setMedicineRows(
                                                                    (previous) =>
                                                                        previous.map(
                                                                            (item) =>
                                                                                item.key === row.key
                                                                                    ? {
                                                                                        ...item,
                                                                                        status,
                                                                                        administeredAt:
                                                                                            status === "GIVEN"
                                                                                                ? item.administeredAt
                                                                                                : "",
                                                                                    }
                                                                                    : item
                                                                        )
                                                                );
                                                            }}
                                                        >
                                                            <option value="GIVEN">
                                                                GIVEN
                                                            </option>
                                                            <option value="NOT_GIVEN">
                                                                NOT GIVEN
                                                            </option>
                                                            <option value="REFUSED">
                                                                REFUSED
                                                            </option>
                                                            <option value="HELD">
                                                                HELD
                                                            </option>
                                                        </select>
                                                    </td>
                                                    <td className="p-3">
                                                        <input
                                                            type="text"
                                                            className={`${inputClass} min-w-36`}
                                                            placeholder="Reason"
                                                            value={row.reason}
                                                            onChange={(e) =>
                                                                updateMedicineRow(
                                                                    row.key,
                                                                    "reason",
                                                                    e.target.value
                                                                )
                                                            }
                                                        />
                                                    </td>
                                                    <td className="p-3">
                                                        <input
                                                            type="text"
                                                            className={`${inputClass} min-w-36`}
                                                            placeholder="Notes"
                                                            value={row.notes}
                                                            onChange={(e) =>
                                                                updateMedicineRow(
                                                                    row.key,
                                                                    "notes",
                                                                    e.target.value
                                                                )
                                                            }
                                                        />
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </div>
                    )}
                    <div className="md:col-span-2 xl:col-span-3">
                        <button
                            type="submit"
                            disabled={
                                savingAll ||
                                loadingPatients ||
                                loadingPrescriptions ||
                                !form.patientId ||
                                !form.admissionId ||
                                !form.prescriptionId ||
                                medicineRows.length === 0
                            }
                            className={buttonClass}
                        >
                            {savingAll
                                ? "Saving Medicines..."
                                : `Save All ${medicineRows.length} Medicines`}
                        </button>
                    </div>
                </form>
            </Panel>
            <Panel title="Recent Administration Records">
                {items.length === 0 ? (
                    <Empty />
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[1000px] text-left text-sm">
                            <thead>
                                <tr className="border-b text-xs text-slate-400">
                                    <th className="p-3">Patient</th>
                                    <th className="p-3">Medicine</th>
                                    <th className="p-3">Dose</th>
                                    <th className="p-3">Route</th>
                                    <th className="p-3">Scheduled</th>
                                    <th className="p-3">Administered</th>
                                    <th className="p-3">Status</th>
                                </tr>
                            </thead>
                            <tbody>
                                {items.map((item) => (
                                    <tr
                                        key={item._id}
                                        className="border-b last:border-0"
                                    >
                                        <td className="p-3 font-medium text-slate-700">
                                            {getPatientLabel(item.patientId)}
                                        </td>
                                        <td className="p-3 font-medium">
                                            {item.medicineName}
                                        </td>
                                        <td className="p-3">
                                            {item.dose}
                                        </td>
                                        <td className="p-3">
                                            {item.route}
                                        </td>
                                        <td className="p-3">
                                            {formatDate(item.scheduledAt)}
                                        </td>
                                        <td className="p-3">
                                            {formatDate(item.administeredAt)}
                                        </td>
                                        <td className="p-3">
                                            {item.status}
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
