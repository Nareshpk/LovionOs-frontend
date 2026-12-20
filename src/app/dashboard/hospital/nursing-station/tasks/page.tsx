
"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";

import {
    extractList,
    NursingTask,
    nursingApi,
} from "@/lib/nursing-station.api";

import {
    PageShell,
    Notice,
    Panel,
    Field,
    inputClass,
    buttonClass,
    secondaryButtonClass,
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
    description: "",
    priority: "NORMAL",
    dueAt: "",
    assignedTo: "",
};

function getPatientId(patient: Patient | string | undefined): string {
    if (!patient) return "";

    return typeof patient === "string" ? patient : patient._id;
}

function getPatientName(patient: Patient | string | undefined): string {
    if (!patient) return "Unknown";

    if (typeof patient === "string") return "";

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

export default function NursingTasksPage() {
    const [form, setForm] = useState(initial);

    const [items, setItems] = useState<NursingTask[]>([]);
    const [patients, setPatients] = useState<Patient[]>([]);
    const [admissions, setAdmissions] = useState<IPDAdmission[]>([]);

    const [patientSearch, setPatientSearch] = useState("");
    const [showPatientDropdown, setShowPatientDropdown] = useState(false);

    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const [saving, setSaving] = useState(false);
    const [loadingPatients, setLoadingPatients] = useState(false);
    const [loadingTasks, setLoadingTasks] = useState(false);

    // Load nursing tasks
    async function loadTasks() {
        setLoadingTasks(true);

        try {
            const response = await nursingApi.listTasks({
                page: 1,
                limit: 100,
            });

            setItems(extractList(response));
        } catch (e) {
            setError(getErrorMessage(e));
        } finally {
            setLoadingTasks(false);
        }
    }

    // Load active IPD admissions and their patients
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
        void loadTasks();
        void loadPatientsAndAdmissions();
    }, []);

    // Create a lookup map to resolve patient IDs from task records.
    // This also works when the task API returns patientId as a string.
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

    // Resolve patient name from either populated object or patient ID.
    function getTaskPatientName(
        patient: Patient | string | undefined
    ): string {
        if (!patient) return "Unknown";

        if (typeof patient === "object") {
            const name = getPatientName(patient);

            if (name) return name;

            const matchedPatient = patientById.get(patient._id);

            return getPatientName(matchedPatient) || "Unknown";
        }

        const matchedPatient = patientById.get(patient);

        if (matchedPatient) {
            return getPatientName(matchedPatient) || "Unknown";
        }

        return "Patient details unavailable";
    }

    // Patient search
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

    // Select patient and automatically find active admission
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

        setPatientSearch(getPatientName(patient));
        setShowPatientDropdown(false);
        setError("");
    }

    // Create nursing task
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
            setError("Please enter a task title.");
            return;
        }

        setSaving(true);

        try {
            const {
                dueAt,
                assignedTo,
                ...taskData
            } = form;

            await nursingApi.createTask({
                ...taskData,
                title: form.title.trim(),
                description: form.description.trim(),
                priority: form.priority as NursingTask["priority"],
                ...(dueAt
                    ? { dueAt: new Date(dueAt).toISOString() }
                    : {}),
                ...(assignedTo.trim()
                    ? { assignedTo: assignedTo.trim() }
                    : {}),
            });

            setForm(initial);
            setPatientSearch("");
            setShowPatientDropdown(false);

            setSuccess("Nursing task created successfully.");

            await loadTasks();
        } catch (e) {
            setError(getErrorMessage(e));
        } finally {
            setSaving(false);
        }
    }

    // Update task status
    async function update(
        taskId: string,
        status: NursingTask["status"]
    ) {
        setError("");
        setSuccess("");

        try {
            await nursingApi.updateTask(taskId, { status });

            setSuccess("Task status updated successfully.");

            await loadTasks();
        } catch (e) {
            setError(getErrorMessage(e));
        }
    }

    return (
        <PageShell
            title="Nursing Tasks"
            description="Create, assign and track nursing activities for admitted patients."
        >
            {error && <Notice tone="error">{error}</Notice>}
            {success && <Notice tone="success">{success}</Notice>}

            {/* Create Nursing Task */}
            <Panel title="Create Nursing Task">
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
                                                    {getPatientName(patient) ||
                                                        "Unknown Patient"}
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
                            readOnly
                            required
                            className={`${inputClass} cursor-not-allowed bg-slate-100`}
                            value={
                                selectedAdmission?.admissionNumber ||
                                (form.admissionId
                                    ? form.admissionId
                                    : "")
                            }
                            placeholder="Auto-filled after selecting patient"
                        />
                    </Field>

                    {/* Task Title */}
                    <Field label="Task Title">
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
                            placeholder="Enter task title"
                        />
                    </Field>

                    {/* Priority */}
                    <Field label="Priority">
                        <select
                            className={inputClass}
                            value={form.priority}
                            onChange={(e) =>
                                setForm((previous) => ({
                                    ...previous,
                                    priority: e.target.value,
                                }))
                            }
                        >
                            {["LOW", "NORMAL", "HIGH", "URGENT"].map(
                                (priority) => (
                                    <option key={priority} value={priority}>
                                        {priority}
                                    </option>
                                )
                            )}
                        </select>
                    </Field>

                    {/* Due At */}
                    <Field label="Due At">
                        <input
                            type="datetime-local"
                            className={inputClass}
                            value={form.dueAt}
                            onChange={(e) =>
                                setForm((previous) => ({
                                    ...previous,
                                    dueAt: e.target.value,
                                }))
                            }
                        />
                    </Field>

                    {/* Assigned User ID */}
                    <Field label="Assigned User ID">
                        <input
                            className={inputClass}
                            value={form.assignedTo}
                            onChange={(e) =>
                                setForm((previous) => ({
                                    ...previous,
                                    assignedTo: e.target.value,
                                }))
                            }
                            placeholder="Enter assigned user ID (optional)"
                        />
                    </Field>

                    {/* Description */}
                    <div className="md:col-span-2 xl:col-span-3">
                        <Field label="Description">
                            <textarea
                                rows={3}
                                className={inputClass}
                                value={form.description}
                                onChange={(e) =>
                                    setForm((previous) => ({
                                        ...previous,
                                        description: e.target.value,
                                    }))
                                }
                                placeholder="Enter task description"
                            />
                        </Field>
                    </div>

                    <div>
                        <button
                            type="submit"
                            disabled={saving || loadingPatients}
                            className={buttonClass}
                        >
                            {saving ? "Saving..." : "Create Task"}
                        </button>
                    </div>
                </form>
            </Panel>

            {/* Task List */}
            <Panel title="Task List">
                {loadingTasks ? (
                    <div className="py-8 text-center text-sm text-slate-500">
                        Loading nursing tasks...
                    </div>
                ) : items.length === 0 ? (
                    <Empty />
                ) : (
                    <div className="space-y-3">
                        {items.map((task) => {
                            const taskPatient = task.patientId as
                                | Patient
                                | string
                                | undefined;

                            const priorityClasses: Record<string, string> = {
                                LOW: "bg-slate-100 text-slate-600",
                                NORMAL: "bg-blue-50 text-blue-700",
                                HIGH: "bg-amber-50 text-amber-700",
                                URGENT: "bg-red-50 text-red-700",
                            };

                            const statusClasses: Record<string, string> = {
                                PENDING: "bg-slate-100 text-slate-600",
                                IN_PROGRESS: "bg-blue-50 text-blue-700",
                                COMPLETED: "bg-green-50 text-green-700",
                                CANCELLED: "bg-red-50 text-red-700",
                            };

                            return (
                                <div
                                    key={task._id}
                                    className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 md:flex-row md:items-center md:justify-between"
                                >
                                    <div className="min-w-0">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <p className="font-semibold text-slate-900">
                                                {task.title}
                                            </p>

                                            <span
                                                className={`rounded-full px-2 py-1 text-[11px] font-bold ${priorityClasses[
                                                    task.priority
                                                ] ||
                                                    "bg-slate-100 text-slate-600"
                                                    }`}
                                            >
                                                {task.priority}
                                            </span>

                                            <span
                                                className={`rounded-full px-2 py-1 text-[11px] font-bold ${statusClasses[task.status] ||
                                                    "bg-slate-100 text-slate-600"
                                                    }`}
                                            >
                                                {task.status}
                                            </span>
                                        </div>

                                        <p className="mt-1 text-sm text-slate-500">
                                            {task.description ||
                                                "No description"}
                                        </p>

                                        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-400">
                                            <span>
                                                Patient:{" "}
                                                <strong className="font-medium text-slate-600">
                                                    {getTaskPatientName(
                                                        taskPatient
                                                    )}
                                                </strong>
                                            </span>

                                            <span>
                                                Due:{" "}
                                                {task.dueAt
                                                    ? formatDate(task.dueAt)
                                                    : "Not set"}
                                            </span>
                                        </div>
                                    </div>

                                    <div className="flex flex-wrap gap-2">
                                        {task.status === "PENDING" && (
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    update(
                                                        task._id,
                                                        "IN_PROGRESS"
                                                    )
                                                }
                                                className={secondaryButtonClass}
                                            >
                                                Start
                                            </button>
                                        )}

                                        {task.status !== "COMPLETED" &&
                                            task.status !== "CANCELLED" && (
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        update(
                                                            task._id,
                                                            "COMPLETED"
                                                        )
                                                    }
                                                    className={buttonClass}
                                                >
                                                    Complete
                                                </button>
                                            )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </Panel>
        </PageShell>
    );
}
