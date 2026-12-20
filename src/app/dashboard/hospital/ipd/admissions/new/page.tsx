"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

import IPDShell from "@/components/hospital/ipd/ipd-shell";
import {
    createAdmission,
    getEmergencyIPDRequestById,
    getLookups,
    getId,
    type EmergencyIPDRequest,
    type LookupItem,
} from "@/lib/hospital-ipd-api";

type Kind = "patients" | "doctors" | "wards" | "rooms" | "beds";

interface AdmissionForm {
    patientId: string;
    doctorId: string;
    admissionDate: string;
    admissionType: string;
    admissionReason: string;
    diagnosis: string;
    notes: string;
    wardId: string;
    roomId: string;
    bedId: string;
}

const inputClass =
    "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500";
const labelClass = "mb-1.5 block text-sm font-medium text-slate-700";

function getLocalDateTime() {
    const date = new Date();
    const offset = date.getTimezoneOffset() * 60000;
    return new Date(date.getTime() - offset).toISOString().slice(0, 16);
}

function getReferenceId(value: unknown): string {
    if (typeof value === "string") return value;
    if (value && typeof value === "object" && "_id" in value) {
        return String((value as { _id: unknown })._id);
    }
    return "";
}

function getRequestReason(request: EmergencyIPDRequest) {
    return request.reason || "";
}

interface SelectFieldProps {
    label: string;
    value: string;
    onChange: (value: string) => void;
    items: LookupItem[];
    placeholder: string;
    disabled?: boolean;
    required?: boolean;
}

function SelectField({
    label,
    value,
    onChange,
    items,
    placeholder,
    disabled = false,
    required = true,
}: SelectFieldProps) {
    const [search, setSearch] = useState("");
    const [open, setOpen] = useState(false);

    const selectedItem = items.find((item) => item._id === value);

    useEffect(() => {
        setSearch(
            selectedItem
                ? `${selectedItem.label}${selectedItem.subtitle ? ` — ${selectedItem.subtitle}` : ""}`
                : "",
        );
    }, [selectedItem?.label, selectedItem?.subtitle, value]);

    const filteredItems = items.filter((item) => {
        const text = `${item.label} ${item.subtitle || ""}`.toLowerCase();
        return text.includes(search.trim().toLowerCase());
    });

    function chooseItem(item: LookupItem) {
        onChange(item._id);
        setSearch(`${item.label}${item.subtitle ? ` — ${item.subtitle}` : ""}`);
        setOpen(false);
    }

    return (
        <div className="relative">
            <label className={labelClass}>
                {label}
                {required && <span className="ml-1 text-rose-500">*</span>}
            </label>

            <input
                type="text"
                className={inputClass}
                value={search}
                placeholder={placeholder}
                disabled={disabled}
                required={required && !value}
                autoComplete="off"
                onFocus={() => setOpen(true)}
                onChange={(event) => {
                    setSearch(event.target.value);
                    setOpen(true);
                    if (value) onChange("");
                }}
                onBlur={() => setOpen(false)}
                aria-expanded={open}
                aria-autocomplete="list"
                role="combobox"
            />

            {open && !disabled && (
                <div
                    className="absolute z-30 mt-1 max-h-60 w-full overflow-y-auto rounded-xl border border-slate-200 bg-white py-1 shadow-xl"
                    role="listbox"
                    onMouseDown={(event) => event.preventDefault()}
                >
                    {filteredItems.length > 0 ? (
                        filteredItems.map((item) => (
                            <button
                                type="button"
                                key={item._id}
                                role="option"
                                aria-selected={item._id === value}
                                onClick={() => chooseItem(item)}
                                className={`block w-full px-3.5 py-2.5 text-left text-sm transition hover:bg-emerald-50 ${item._id === value
                                    ? "bg-emerald-50 font-semibold text-emerald-700"
                                    : "text-slate-700"
                                    }`}
                            >
                                <span className="block">{item.label}</span>
                                {item.subtitle && (
                                    <span className="mt-0.5 block text-xs text-slate-500">
                                        {item.subtitle}
                                    </span>
                                )}
                            </button>
                        ))
                    ) : (
                        <p className="px-3.5 py-3 text-sm text-slate-500">
                            No matching {label.toLowerCase()} found.
                        </p>
                    )}
                </div>
            )}

            {value && selectedItem && (
                <p className="mt-1 text-xs text-emerald-700">
                    <span className="mr-1">✓</span> Selected
                </p>
            )}
        </div>
    );
}

export default function NewAdmissionPage() {
    const router = useRouter();

    const [lookups, setLookups] = useState<Record<Kind, LookupItem[]>>({
        patients: [],
        doctors: [],
        wards: [],
        rooms: [],
        beds: [],
    });
    const [form, setForm] = useState<AdmissionForm>({
        patientId: "",
        doctorId: "",
        admissionDate: getLocalDateTime(),
        admissionType: "PLANNED",
        admissionReason: "",
        diagnosis: "",
        notes: "",
        wardId: "",
        roomId: "",
        bedId: "",
    });

    const [emergencyRequestId, setEmergencyRequestId] = useState("");
    const [emergencyRequest, setEmergencyRequest] = useState<EmergencyIPDRequest | null>(null);
    const [requestLoading, setRequestLoading] = useState(false);
    const [loading, setLoading] = useState(false);
    const [lookupsLoading, setLookupsLoading] = useState(true);
    const [roomsLoading, setRoomsLoading] = useState(false);
    const [error, setError] = useState("");

    // Read the optional request id from the URL.
    useEffect(() => {
        const params = new URLSearchParams(window.location.search);
        setEmergencyRequestId(params.get("emergencyRequestId") || "");
    }, []);

    // Load patients, doctors and wards.
    useEffect(() => {
        let active = true;
        async function loadInitialData() {
            try {
                setLookupsLoading(true);
                const [patients, doctors, wards] = await Promise.all([
                    getLookups("patients"),
                    getLookups("doctors"),
                    getLookups("wards"),
                ]);
                if (!active) return;
                const activeWards = wards.filter(
                    (ward) => !ward.status || ward.status === "ACTIVE",
                );

                setLookups((previous) => ({
                    ...previous,
                    patients,
                    doctors,
                    wards: activeWards,
                }));

                // Select the Emergency request's ward if it was already loaded;
                // otherwise default to the first active ward. The request-loading
                // effect below will override this with request.wardId when available.
                if (activeWards.length > 0) {
                    setForm((previous) => ({
                        ...previous,
                        wardId: previous.wardId || activeWards[0]._id,
                    }));
                }
            } catch (err) {
                if (active) setError(err instanceof Error ? err.message : "Unable to load admission data.");
            } finally {
                if (active) setLookupsLoading(false);
            }
        }
        void loadInitialData();
        return () => { active = false; };
    }, []);

    // Fetch accepted Emergency request and prefill the existing form.
    useEffect(() => {
        if (!emergencyRequestId) return;
        let active = true;

        async function loadEmergencyRequest() {
            try {
                setRequestLoading(true);
                setError("");
                const response = await getEmergencyIPDRequestById(emergencyRequestId);
                const request = response?.data;
                if (!request) throw new Error("Emergency IPD request was not found.");
                if (request.status !== "ACCEPTED") {
                    throw new Error(`This request is ${request.status}. Only ACCEPTED requests can be admitted.`);
                }
                if (!active) return;

                setEmergencyRequest(request);
                const requestWardId = getReferenceId(
                    (request as EmergencyIPDRequest & { wardId?: unknown }).wardId,
                );

                setForm((previous) => ({
                    ...previous,
                    patientId: getReferenceId(request.patientId),
                    doctorId: getReferenceId(request.doctorId),
                    // Prefer the ward linked to the Emergency request.
                    // If the request has no ward, use the only active ward when available.
                    wardId: requestWardId || previous.wardId,
                    admissionType: "EMERGENCY",
                    admissionReason: getRequestReason(request),
                }));
            } catch (err) {
                if (active) setError(err instanceof Error ? err.message : "Unable to load Emergency request.");
            } finally {
                if (active) setRequestLoading(false);
            }
        }

        void loadEmergencyRequest();
        return () => { active = false; };
    }, [emergencyRequestId]);

    // Load rooms and beds when ward changes.
    useEffect(() => {
        let active = true;
        async function loadWardResources() {
            if (!form.wardId) {
                setLookups((previous) => ({ ...previous, rooms: [], beds: [] }));
                return;
            }
            try {
                setRoomsLoading(true);
                const [rooms, beds] = await Promise.all([getLookups("rooms"), getLookups("beds")]);
                if (!active) return;
                setLookups((previous) => ({ ...previous, rooms, beds }));
            } catch (err) {
                if (active) setError(err instanceof Error ? err.message : "Unable to load rooms and beds.");
            } finally {
                if (active) setRoomsLoading(false);
            }
        }
        void loadWardResources();
        return () => { active = false; };
    }, [form.wardId]);

    const rooms = useMemo(
        () => lookups.rooms.filter(
            (room) => room.status === "ACTIVE" && getReferenceId(room.wardId) === form.wardId,
        ),
        [lookups.rooms, form.wardId],
    );

    const selectedRoom = rooms.find((room) => room._id === form.roomId);

    const beds = useMemo(() => {
        if (!form.wardId || !selectedRoom) return [];
        return lookups.beds.filter(
            (bed) =>
                bed.status === "AVAILABLE" &&
                getReferenceId(bed.wardId) === form.wardId &&
                bed.roomNumber === selectedRoom.label,
        );
    }, [lookups.beds, form.wardId, selectedRoom]);

    function change(key: keyof AdmissionForm, value: string) {
        setForm((previous) => ({
            ...previous,
            [key]: value,
            ...(key === "wardId"
                ? { roomId: "", bedId: "" }
                : key === "roomId" ? { bedId: "" } : {}),
        }));
        setError("");
    }

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setError("");

        if (!form.patientId || !form.doctorId) {
            setError("Please select patient and doctor.");
            return;
        }
        if (!form.wardId || !form.roomId || !form.bedId) {
            setError("Please select ward, room and available bed.");
            return;
        }
        if (!beds.some((bed) => bed._id === form.bedId)) {
            setError("Please select a valid available bed.");
            return;
        }
        if (emergencyRequestId && emergencyRequest?.status !== "ACCEPTED") {
            setError("Only an accepted Emergency IPD request can be used for admission.");
            return;
        }

        try {
            setLoading(true);
            const result = await createAdmission({
                patientId: form.patientId,
                ...(emergencyRequestId
                    ? {
                        emergencyId: getId(emergencyRequest?.emergencyId),
                        emergencyRequestId,
                    }
                    : {}),
                doctorId: form.doctorId,
                admissionDate: new Date(form.admissionDate).toISOString(),
                admissionType: form.admissionType as "EMERGENCY" | "PLANNED" | "REFERRAL" | "OPD",
                admissionReason: form.admissionReason.trim(),
                diagnosis: form.diagnosis.split(",").map((value) => value.trim()).filter(Boolean),
                notes: form.notes.trim(),
                wardId: form.wardId,
                roomId: form.roomId,
                bedId: form.bedId,
            });

            const data: any = result?.data || result;
            const admissionId = data?._id || data?.admission?._id;

            // The backend createAdmission service must mark the Emergency request
            // COMPLETED after the admission has been saved. Verify that server-side
            // update; do not call a separate completion endpoint from the browser.
            if (emergencyRequestId) {
                try {
                    const latestResponse = await getEmergencyIPDRequestById(emergencyRequestId);
                    const latestRequest = latestResponse?.data;

                    if (latestRequest?.status !== "COMPLETED") {
                        setError(
                            "Admission was created, but the Emergency IPD request is not COMPLETED yet. Do not create the admission again. Please ask the administrator to reconcile the request.",
                        );
                        return;
                    }
                } catch {
                    setError(
                        "Admission was created, but the Emergency IPD request status could not be verified. Do not create the admission again. Please ask the administrator to verify it.",
                    );
                    return;
                }
            }

            router.push(
                admissionId
                    ? `/dashboard/hospital/ipd/admissions/${admissionId}`
                    : "/dashboard/hospital/ipd/admissions",
            );
        } catch (err) {
            setError(err instanceof Error ? err.message : "Unable to create admission.");
        } finally {
            setLoading(false);
        }
    }

    const patientLocked = Boolean(emergencyRequestId && emergencyRequest);
    const doctorLocked = Boolean(emergencyRequestId && emergencyRequest?.doctorId);

    return (
        <IPDShell>
            <form onSubmit={handleSubmit} className="space-y-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="border-b border-slate-100 pb-5">
                    <h2 className="text-lg font-semibold text-slate-900">Create Patient Admission</h2>
                    <p className="mt-1 text-sm text-slate-500">
                        Search and select a patient, attending doctor and ward using the autocomplete fields. Select a room and available bed.
                    </p>
                    {emergencyRequestId && (
                        <div className="mt-4 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-3 text-sm text-indigo-800">
                            {requestLoading
                                ? "Loading accepted Emergency request..."
                                : `Emergency IPD request linked: ${emergencyRequestId}`}
                            {emergencyRequest && (
                                <p className="mt-1 text-xs text-indigo-700">
                                    Request status: {emergencyRequest.status}. Admission will complete the request after successful save.
                                </p>
                            )}
                        </div>
                    )}
                </div>

                {error && (
                    <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                        {error}
                    </div>
                )}

                <div className="space-y-4">
                    <h3 className="text-sm font-semibold uppercase tracking-wide text-emerald-700">Patient Information</h3>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <SelectField
                            label="Patient"
                            value={form.patientId}
                            onChange={(value) => change("patientId", value)}
                            items={lookups.patients}
                            placeholder={lookupsLoading ? "Loading patients..." : "Select patient"}
                            disabled={loading || lookupsLoading || requestLoading || patientLocked}
                        />
                        <SelectField
                            label="Attending Doctor"
                            value={form.doctorId}
                            onChange={(value) => change("doctorId", value)}
                            items={lookups.doctors}
                            placeholder="Select doctor"
                            disabled={loading || lookupsLoading || requestLoading || doctorLocked}
                            required
                        />

                        <div>
                            <label className={labelClass}>Admission Date &amp; Time<span className="ml-1 text-rose-500">*</span></label>
                            <input
                                required
                                type="datetime-local"
                                className={inputClass}
                                value={form.admissionDate}
                                onChange={(event) => change("admissionDate", event.target.value)}
                                disabled={loading}
                            />
                        </div>
                        <div>
                            <label className={labelClass}>Admission Type</label>
                            <select
                                className={inputClass}
                                value={form.admissionType}
                                onChange={(event) => change("admissionType", event.target.value)}
                                disabled={loading || Boolean(emergencyRequestId)}
                            >
                                <option value="PLANNED">Planned</option>
                                <option value="EMERGENCY">Emergency</option>
                                <option value="REFERRAL">Referral</option>
                                <option value="OPD">OPD</option>
                            </select>
                        </div>
                    </div>
                </div>

                <div className="space-y-4 border-t border-slate-100 pt-5">
                    <h3 className="text-sm font-semibold uppercase tracking-wide text-emerald-700">Bed Allocation</h3>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <SelectField
                            label="Ward"
                            value={form.wardId}
                            onChange={(value) => change("wardId", value)}
                            items={lookups.wards}
                            placeholder="Select ward"
                            disabled={
                                loading ||
                                lookupsLoading ||
                                Boolean(
                                    emergencyRequestId &&
                                    getReferenceId(
                                        (emergencyRequest as (EmergencyIPDRequest & { wardId?: unknown }) | null)?.wardId,
                                    )
                                )
                            }
                        />
                        <SelectField
                            label="Room"
                            value={form.roomId}
                            onChange={(value) => change("roomId", value)}
                            items={rooms}
                            placeholder={!form.wardId ? "Select ward first" : roomsLoading ? "Loading rooms..." : "Select room"}
                            disabled={loading || roomsLoading || !form.wardId}
                        />
                        <SelectField
                            label="Available Bed"
                            value={form.bedId}
                            onChange={(value) => change("bedId", value)}
                            items={beds}
                            placeholder={!form.roomId ? "Select room first" : roomsLoading ? "Loading beds..." : "Select available bed"}
                            disabled={loading || roomsLoading || !form.roomId}
                        />
                    </div>
                    {form.roomId && !roomsLoading && beds.length === 0 && (
                        <p className="text-xs text-amber-600">No available beds found in the selected room.</p>
                    )}
                </div>

                <div className="space-y-4 border-t border-slate-100 pt-5">
                    <h3 className="text-sm font-semibold uppercase tracking-wide text-emerald-700">Medical Information</h3>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div className="sm:col-span-2">
                            <label className={labelClass}>Diagnosis</label>
                            <input
                                className={inputClass}
                                value={form.diagnosis}
                                onChange={(event) => change("diagnosis", event.target.value)}
                                placeholder="Fever, weakness"
                                disabled={loading}
                            />
                            <p className="mt-1 text-xs text-slate-500">Separate multiple diagnoses with commas.</p>
                        </div>
                        <div className="sm:col-span-2">
                            <label className={labelClass}>Admission Reason<span className="ml-1 text-rose-500">*</span></label>
                            <textarea
                                required
                                rows={3}
                                className={inputClass}
                                value={form.admissionReason}
                                onChange={(event) => change("admissionReason", event.target.value)}
                                placeholder="Enter reason for admission..."
                                disabled={loading}
                            />
                        </div>
                        <div className="sm:col-span-2">
                            <label className={labelClass}>Notes</label>
                            <textarea
                                rows={3}
                                className={inputClass}
                                value={form.notes}
                                onChange={(event) => change("notes", event.target.value)}
                                placeholder="Additional admission notes..."
                                disabled={loading}
                            />
                        </div>
                    </div>
                </div>

                <div className="flex justify-end gap-3 border-t border-slate-100 pt-5">
                    <Link
                        href="/dashboard/hospital/ipd/admissions"
                        className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
                    >
                        Cancel
                    </Link>
                    <button
                        type="submit"
                        disabled={
                            loading ||
                            lookupsLoading ||
                            roomsLoading ||
                            requestLoading ||
                            !form.bedId ||
                            (Boolean(emergencyRequestId) && emergencyRequest?.status !== "ACCEPTED")
                        }
                        className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        {loading ? "Saving..." : emergencyRequestId ? "Save Emergency Admission" : "Create Admission"}
                    </button>
                </div>
            </form>
        </IPDShell>
    );
}
