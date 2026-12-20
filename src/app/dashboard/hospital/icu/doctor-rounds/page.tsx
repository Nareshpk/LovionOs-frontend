
"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Plus, Search, UserRound, Check } from "lucide-react";


import { getAppointmentDoctors } from "@/lib/hospital-appointment-api";

import {
    Button,
    Cell,
    Empty,
    ErrorMessage,
    Field,
    Panel,
    Table,
    TextArea,
} from "@/components/icu/IcuUI";
import { icuApi } from "@/lib/icu-api";

interface Doctor {
    _id: string;
    name?: string;
    firstName?: string;
    lastName?: string;
    doctorCode?: string;
    specialization?: string;
}

function getDoctorName(doctor: Doctor): string {
    return (
        doctor.name ||
        `${doctor.firstName || ""} ${doctor.lastName || ""}`.trim() ||
        "Unknown Doctor"
    );
}

export default function IcuDoctorRoundsPage() {
    const [admissions, setAdmissions] = useState<any[]>([]);
    const [selected, setSelected] = useState("");

    const [items, setItems] = useState<any[]>([]);
    const [doctors, setDoctors] = useState<Doctor[]>([]);

    const [error, setError] = useState("");
    const [show, setShow] = useState(false);

    const [doctorName, setDoctorName] = useState("");
    const [doctorSearch, setDoctorSearch] = useState("");
    const [selectedDoctor, setSelectedDoctor] = useState<Doctor | null>(null);
    const [doctorDropdownOpen, setDoctorDropdownOpen] = useState(false);
    const [loadingDoctors, setLoadingDoctors] = useState(false);

    const [findings, setFindings] = useState("");
    const [plan, setPlan] = useState("");

    // Load active ICU admissions
    async function load() {
        try {
            setError("");

            const r = await icuApi.admissions("?status=ACTIVE");

            setAdmissions(r.items || []);

            if (!selected && r.items?.[0]) {
                setSelected(r.items[0]._id);
            }
        } catch (e: any) {
            setError(e.message || "Unable to load ICU admissions.");
        }
    }

    // Load doctor round history
    async function loadRounds(id: string) {
        try {
            const r = await icuApi.doctorRounds(id);
            setItems(r.items || []);
        } catch (e: any) {
            setError(e.message || "Unable to load doctor rounds.");
        }
    }

    // Load doctors using existing Appointment Doctor GET API
    async function loadDoctors() {
        try {
            setLoadingDoctors(true);
            setError("");

            const result = await getAppointmentDoctors();

            setDoctors(
                (result || []).filter(
                    (doctor: Doctor) => doctor && doctor._id
                )
            );
        } catch (e: any) {
            setError(e.message || "Unable to load doctors.");
        } finally {
            setLoadingDoctors(false);
        }
    }

    useEffect(() => {
        void load();
        void loadDoctors();
    }, []);

    useEffect(() => {
        if (selected) {
            void loadRounds(selected);
        } else {
            setItems([]);
        }
    }, [selected]);

    // Filter doctors for autocomplete
    const filteredDoctors = useMemo(() => {
        const search = doctorSearch.trim().toLowerCase();

        if (!search) return [];

        return doctors
            .filter((doctor) => {
                const name = getDoctorName(doctor).toLowerCase();
                const code = (doctor.doctorCode || "").toLowerCase();
                const specialization = (
                    doctor.specialization || ""
                ).toLowerCase();

                return (
                    name.includes(search) ||
                    code.includes(search) ||
                    specialization.includes(search)
                );
            })
            .slice(0, 10);
    }, [doctors, doctorSearch]);

    // Select doctor
    function handleDoctorSelect(doctor: Doctor) {
        const name = getDoctorName(doctor);

        setSelectedDoctor(doctor);
        setDoctorName(name);
        setDoctorSearch(name);
        setDoctorDropdownOpen(false);
    }

    // Submit doctor round
    async function submit(e: FormEvent<HTMLFormElement>) {
        e.preventDefault();
        setError("");

        if (!selected) {
            setError("Please select an ICU patient.");
            return;
        }

        if (!selectedDoctor || !doctorName.trim()) {
            setError("Please select a doctor from the dropdown.");
            return;
        }

        if (!findings.trim()) {
            setError("Please enter clinical findings.");
            return;
        }

        try {
            await icuApi.createDoctorRound({
                admissionId: selected,
                doctorName: doctorName.trim(),
                findings: findings.trim(),
                plan: plan.trim(),
            });

            setShow(false);
            setDoctorName("");
            setDoctorSearch("");
            setSelectedDoctor(null);
            setFindings("");
            setPlan("");
            setDoctorDropdownOpen(false);

            await loadRounds(selected);
        } catch (e: any) {
            setError(e.message || "Unable to save doctor round.");
        }
    }

    function handleAddRound() {
        setShow(!show);
        setError("");

        if (show) {
            setDoctorName("");
            setDoctorSearch("");
            setSelectedDoctor(null);
            setFindings("");
            setPlan("");
            setDoctorDropdownOpen(false);
        }
    }

    return (
        <div className="space-y-5">
            {error && <ErrorMessage message={error} />}

            {/* SELECT ICU PATIENT */}
            <Panel title="Select ICU Patient">
                <div className="space-y-2">
                    <label className="block text-sm font-medium text-slate-700">
                        Active Admission
                    </label>

                    <select
                        className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
                        value={selected}
                        onChange={(e) => setSelected(e.target.value)}
                    >
                        <option value="">Select patient</option>

                        {admissions.map((a) => (
                            <option key={a._id} value={a._id}>
                                {a.patientId?.fullName ||
                                    a.patientId?.firstName ||
                                    a.patientId?.name ||
                                    "Patient"}{" "}
                                - {a.bedId?.bedNumber || "No Bed"}
                            </option>
                        ))}
                    </select>
                </div>
            </Panel>

            {/* ADD DOCTOR ROUND */}
            <div className="flex justify-end">
                <Button disabled={!selected} onClick={handleAddRound}>
                    <Plus className="h-4 w-4" />
                    Add Doctor Round
                </Button>
            </div>

            {show && (
                <Panel title="Doctor Round Entry">
                    <form onSubmit={submit} className="space-y-4">

                        {/* DOCTOR AUTOCOMPLETE */}
                        <div className="relative">
                            <label className="mb-1.5 block text-sm font-medium text-slate-700">
                                Doctor Name <span className="text-rose-500">*</span>
                            </label>

                            <div className="relative">
                                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />

                                <input
                                    type="text"
                                    autoComplete="off"
                                    required
                                    value={doctorSearch}
                                    onFocus={() => setDoctorDropdownOpen(true)}
                                    onChange={(e) => {
                                        const value = e.target.value;

                                        setDoctorSearch(value);
                                        setDoctorDropdownOpen(true);
                                        setDoctorName("");
                                        setSelectedDoctor(null);
                                    }}
                                    placeholder="Search doctor name, code or specialization..."
                                    className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-800 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
                                />
                            </div>

                            {doctorDropdownOpen && doctorSearch.trim() && (
                                <div className="absolute left-0 right-0 top-full z-50 mt-2 max-h-64 overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-xl">

                                    {loadingDoctors ? (
                                        <div className="px-4 py-5 text-center text-sm text-slate-500">
                                            Loading doctors...
                                        </div>
                                    ) : filteredDoctors.length > 0 ? (
                                        filteredDoctors.map((doctor) => (
                                            <button
                                                key={doctor._id}
                                                type="button"
                                                onMouseDown={(e) => e.preventDefault()}
                                                onClick={() => handleDoctorSelect(doctor)}
                                                className="flex w-full items-center gap-3 border-b border-slate-100 px-4 py-3 text-left transition last:border-0 hover:bg-blue-50"
                                            >
                                                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-100 text-blue-700">
                                                    <UserRound className="h-5 w-5" />
                                                </div>

                                                <div className="min-w-0 flex-1">
                                                    <p className="truncate text-sm font-semibold text-slate-800">
                                                        {getDoctorName(doctor)}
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

                                                <span className="text-xs font-medium text-blue-600">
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

                            {/* SELECTED DOCTOR */}
                            {selectedDoctor && (
                                <div className="mt-3 flex items-center justify-between rounded-xl border border-blue-200 bg-blue-50/70 p-4">
                                    <div>
                                        <p className="text-xs font-medium text-blue-700">
                                            Selected Doctor
                                        </p>

                                        <p className="mt-1 text-sm font-semibold text-slate-800">
                                            {getDoctorName(selectedDoctor)}
                                        </p>

                                        <p className="mt-1 text-xs text-slate-500">
                                            {selectedDoctor.specialization || "General"}
                                            {selectedDoctor.doctorCode
                                                ? ` • ${selectedDoctor.doctorCode}`
                                                : ""}
                                        </p>
                                    </div>

                                    <Check className="h-5 w-5 text-blue-600" />
                                </div>
                            )}
                        </div>

                        {/* CLINICAL FINDINGS */}
                        <TextArea
                            label="Clinical Findings"
                            rows={3}
                            value={findings}
                            onChange={(e: any) => setFindings(e.target.value)}
                            required
                        />

                        {/* PLAN */}
                        <TextArea
                            label="Plan"
                            rows={3}
                            value={plan}
                            onChange={(e: any) => setPlan(e.target.value)}
                        />

                        <div className="flex justify-end">
                            <Button>Save Round</Button>
                        </div>
                    </form>
                </Panel>
            )}

            {/* DOCTOR ROUND HISTORY */}
            <Panel title="Doctor Round History">
                {items.length ? (
                    <Table headers={["Date", "Doctor", "Findings", "Plan"]}>
                        {items.map((i) => (
                            <tr key={i._id}>
                                <Cell>
                                    {new Date(
                                        i.roundedAt || i.createdAt
                                    ).toLocaleString()}
                                </Cell>

                                <Cell>{i.doctorName}</Cell>
                                <Cell>{i.findings}</Cell>
                                <Cell>{i.plan || "—"}</Cell>
                            </tr>
                        ))}
                    </Table>
                ) : (
                    <Empty>No doctor rounds recorded.</Empty>
                )}
            </Panel>
        </div>
    );
}
