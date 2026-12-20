
"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";

import IPDShell from "@/components/hospital/ipd/ipd-shell";

import {
    getAdmission,
    getTransfers,
    getLookups,
    transferAdmission,
    dischargeAdmission,
    type LookupItem,
    type DischargeType,
    displayName,
} from "@/lib/hospital-ipd-api";

type ActionMode = "transfer" | "discharge" | null;

interface AdmissionActionForm {
    wardId: string;
    roomId: string;
    bedId: string;
    reason: string;
    notes: string;
    dischargeDate: string;
    dischargeType: DischargeType;
    dischargeSummary: string;
}

const fieldClass =
    "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500";

const labelClass =
    "mb-1.5 block text-sm font-medium text-slate-700";

function localDateTime() {
    const now = new Date();
    const offset = now.getTimezoneOffset() * 60000;

    return new Date(now.getTime() - offset)
        .toISOString()
        .slice(0, 16);
}

function getReferenceId(value: unknown): string {
    if (!value) return "";

    if (typeof value === "string") return value;

    if (typeof value === "object" && value !== null) {
        const reference = value as { _id?: unknown; id?: unknown };
        return String(reference._id || reference.id || "");
    }

    return "";
}

function getWardId(item: LookupItem): string {
    return getReferenceId(item.wardId);
}

function normalizeRoomNumber(value: unknown): string {
    if (value && typeof value === "object") {
        const room = value as { roomNumber?: unknown; label?: unknown; name?: unknown };
        value = room.roomNumber ?? room.label ?? room.name ?? "";
    }

    return String(value ?? "")
        .trim()
        .toLowerCase()
        .replace(/^room\s*/i, "");
}

function getRoomId(item: LookupItem): string {
    return getReferenceId((item as LookupItem & { roomId?: unknown }).roomId);
}

function getErrorMessage(error: unknown) {
    return error instanceof Error
        ? error.message
        : "Something went wrong.";
}

export default function AdmissionDetailPage() {
    const params = useParams<{ id: string }>();
    const id = params.id;

    const [admission, setAdmission] = useState<any>(null);
    const [transfers, setTransfers] = useState<any[]>([]);

    const [wards, setWards] = useState<LookupItem[]>([]);
    const [rooms, setRooms] = useState<LookupItem[]>([]);
    const [beds, setBeds] = useState<LookupItem[]>([]);

    const [mode, setMode] = useState<ActionMode>(null);

    const [form, setForm] = useState<AdmissionActionForm>({
        wardId: "",
        roomId: "",
        bedId: "",
        reason: "",
        notes: "",
        dischargeDate: localDateTime(),
        dischargeType: "NORMAL",
        dischargeSummary: "",
    });

    const [loading, setLoading] = useState(true);
    const [locationLoading, setLocationLoading] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");

    // Load admission and transfer history
    const load = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const [admissionResponse, transferResponse, wardResponse] =
                await Promise.all([
                    getAdmission(id),
                    getTransfers(id),
                    getLookups("wards"),
                ]);

            const admissionData =
                (admissionResponse as any)?.data || admissionResponse;

            setAdmission(
                admissionData?.admission || admissionData
            );

            const transferData =
                (transferResponse as any)?.data || transferResponse;

            setTransfers(
                Array.isArray(transferData)
                    ? transferData
                    : Array.isArray(transferData?.transfers)
                        ? transferData.transfers
                        : []
            );

            setWards(
                wardResponse.filter(
                    (ward) => !ward.status || ward.status === "ACTIVE"
                )
            );
        } catch (err) {
            setError(getErrorMessage(err));
        } finally {
            setLoading(false);
        }
    }, [id]);

    useEffect(() => {
        void load();
    }, [load]);

    // Load target rooms and beds for transfer
    useEffect(() => {
        let active = true;

        if (mode !== "transfer" || !form.wardId) {
            setRooms([]);
            setBeds([]);
            setLocationLoading(false);
            return;
        }

        async function loadLocations() {
            try {
                setLocationLoading(true);
                setError("");

                const [roomResponse, bedResponse] = await Promise.all([
                    getLookups("rooms"),
                    getLookups("beds"),
                ]);

                if (!active) return;

                setRooms(
                    roomResponse.filter(
                        (room) =>
                            getWardId(room) === form.wardId &&
                            (!room.status || room.status === "ACTIVE")
                    )
                );

                setBeds(
                    bedResponse.filter(
                        (bed) =>
                            getWardId(bed) === form.wardId &&
                            String(bed.status || "").toUpperCase() === "AVAILABLE"
                    )
                );
            } catch (err) {
                if (active) {
                    setError(getErrorMessage(err));
                }
            } finally {
                if (active) {
                    setLocationLoading(false);
                }
            }
        }

        void loadLocations();

        return () => {
            active = false;
        };
    }, [form.wardId, mode]);

    // Selected room
    const selectedRoom = useMemo(
        () => rooms.find((room) => room._id === form.roomId),
        [rooms, form.roomId]
    );

    // Filter beds based on selected room
    const availableBeds = useMemo(() => {
        if (!selectedRoom) return [];

        const selectedRoomId = selectedRoom._id;
        const selectedRoomNumber = normalizeRoomNumber(
            (selectedRoom as LookupItem & { roomNumber?: string }).roomNumber ||
            selectedRoom.label
        );

        return beds.filter((bed) => {
            const bedRoomId = getRoomId(bed);

            // Prefer the room reference when the API returns it.
            if (bedRoomId) return bedRoomId === selectedRoomId;

            // Fallback for lookup APIs that return only roomNumber.
            return normalizeRoomNumber(bed.roomNumber) === selectedRoomNumber;
        });
    }, [beds, selectedRoom]);

    function changeForm<K extends keyof AdmissionActionForm>(
        key: K,
        value: AdmissionActionForm[K]
    ) {
        setForm((current) => ({
            ...current,
            [key]: value,
            ...(key === "wardId"
                ? { roomId: "", bedId: "" }
                : key === "roomId"
                    ? { bedId: "" }
                    : {}),
        }));

        setError("");
    }

    function openTransfer() {
        setForm((current) => ({
            ...current,
            wardId: "",
            roomId: "",
            bedId: "",
            reason: "",
            notes: "",
        }));

        setError("");
        setMode("transfer");
    }

    function openDischarge() {
        setForm((current) => ({
            ...current,
            dischargeDate: localDateTime(),
            dischargeType: "NORMAL",
            dischargeSummary: "",
        }));

        setError("");
        setMode("discharge");
    }

    function closeForm() {
        setMode(null);
        setError("");
    }

    // Submit transfer / discharge
    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        if (!mode) return;

        setError("");

        if (mode === "transfer") {
            if (!form.wardId || !form.roomId || !form.bedId) {
                setError("Please select a ward, room and available bed.");
                return;
            }

            if (!availableBeds.some((bed) => bed._id === form.bedId)) {
                setError("Please select a valid available bed.");
                return;
            }

            if (!form.reason.trim()) {
                setError("Please enter the transfer reason.");
                return;
            }
        }

        if (
            mode === "discharge" &&
            !form.dischargeSummary.trim()
        ) {
            setError("Please enter the discharge summary.");
            return;
        }

        try {
            setBusy(true);

            if (mode === "transfer") {
                await transferAdmission(id, {
                    wardId: form.wardId,
                    roomId: form.roomId,
                    bedId: form.bedId,
                    reason: form.reason.trim(),
                    notes: form.notes.trim(),
                    transferDate: new Date().toISOString(),
                });
            } else {
                await dischargeAdmission(id, {
                    dischargeDate: new Date(
                        form.dischargeDate
                    ).toISOString(),
                    dischargeType: form.dischargeType,
                    dischargeSummary: form.dischargeSummary.trim(),
                });
            }

            setMode(null);
            await load();
        } catch (err) {
            setError(getErrorMessage(err));
        } finally {
            setBusy(false);
        }
    }

    if (loading) {
        return (
            <IPDShell>
                <div className="flex items-center justify-center rounded-2xl border border-slate-200 bg-white py-16">
                    <span className="mr-3 h-5 w-5 animate-spin rounded-full border-2 border-emerald-600 border-t-transparent" />
                    <p className="text-sm text-slate-500">
                        Loading admission details...
                    </p>
                </div>
            </IPDShell>
        );
    }

    if (!admission) {
        return (
            <IPDShell>
                <div className="rounded-2xl border border-rose-200 bg-white p-6">
                    <p className="text-sm text-rose-600">
                        {error || "Admission record not found."}
                    </p>

                    <Link
                        href="/dashboard/hospital/ipd/admissions"
                        className="mt-4 inline-block text-sm font-semibold text-emerald-600"
                    >
                        ← Back to admissions
                    </Link>
                </div>
            </IPDShell>
        );
    }

    const status = String(admission.status || "ADMITTED").toUpperCase();
    const active = !["DISCHARGED", "CANCELLED"].includes(status);

    return (
        <IPDShell>
            <div className="space-y-6">

                {/* Error Message */}
                {error && (
                    <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                        {error}
                    </div>
                )}

                {/* Admission Details */}
                <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

                    {/* Header */}
                    <div className="flex flex-col gap-4 border-b border-slate-100 p-5 sm:flex-row sm:items-start sm:justify-between">
                        <div>
                            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-600">
                                Admission Record
                            </p>

                            <h2 className="mt-1 text-2xl font-bold text-slate-900">
                                {admission.admissionNumber || "Admission Details"}
                            </h2>

                            <p className="mt-1 text-sm text-slate-500">
                                {displayName(admission.patientId)}
                            </p>
                        </div>

                        <span
                            className={`inline-flex w-fit rounded-full px-3 py-1.5 text-xs font-semibold ${status === "DISCHARGED"
                                ? "bg-blue-50 text-blue-700"
                                : status === "CANCELLED"
                                    ? "bg-rose-50 text-rose-700"
                                    : "bg-emerald-50 text-emerald-700"
                                }`}
                        >
                            {status}
                        </span>
                    </div>

                    {/* Details */}
                    <div className="grid grid-cols-1 gap-5 p-5 sm:grid-cols-2 lg:grid-cols-3">
                        {[
                            ["Patient", displayName(admission.patientId)],
                            ["Doctor", displayName(admission.doctorId)],
                            [
                                "Admission Date",
                                admission.admissionDate
                                    ? new Date(admission.admissionDate).toLocaleString("en-IN")
                                    : "—",
                            ],
                            ["Admission Type", admission.admissionType || "—"],
                            ["Ward", admission.wardId?.wardName || "—"],
                            ["Room", admission.roomId?.roomNumber || admission.roomNumber || "—"],
                            ["Bed", admission.bedId?.bedNumber || admission.bedNumber || "—"],
                            ["Admission Reason", admission.admissionReason || "—"],
                            [
                                "Diagnosis",
                                Array.isArray(admission.diagnosis)
                                    ? admission.diagnosis.join(", ") || "—"
                                    : admission.diagnosis || "—",
                            ],
                        ].map(([label, value]) => (
                            <div key={label}>
                                <p className="text-xs font-medium text-slate-500">
                                    {label}
                                </p>

                                <p className="mt-1 text-sm font-semibold text-slate-800">
                                    {value}
                                </p>
                            </div>
                        ))}
                    </div>

                    {/* Action Buttons */}
                    {active && (
                        <div className="flex flex-wrap gap-3 border-t border-slate-100 bg-slate-50/50 p-5">
                            <button
                                type="button"
                                onClick={openTransfer}
                                disabled={busy}
                                className="rounded-xl border border-emerald-200 bg-white px-4 py-2.5 text-sm font-semibold text-emerald-700 transition hover:bg-emerald-50"
                            >
                                Transfer Bed
                            </button>

                            <button
                                type="button"
                                onClick={openDischarge}
                                disabled={busy}
                                className="rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-rose-700"
                            >
                                Discharge Patient
                            </button>
                        </div>
                    )}
                </section>

                {/* Transfer / Discharge Form */}
                {mode && (
                    <form
                        onSubmit={handleSubmit}
                        className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
                    >
                        <div className="border-b border-slate-100 p-5">
                            <h3 className="text-lg font-semibold text-slate-900">
                                {mode === "transfer"
                                    ? "Transfer Patient"
                                    : "Discharge Patient"}
                            </h3>

                            <p className="mt-1 text-sm text-slate-500">
                                {mode === "transfer"
                                    ? "Select the destination ward, room and available bed."
                                    : "Enter the discharge information for this patient."}
                            </p>
                        </div>

                        <div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2">

                            {mode === "transfer" ? (
                                <>
                                    <div>
                                        <label className={labelClass}>
                                            Target Ward
                                            <span className="ml-1 text-rose-500">*</span>
                                        </label>

                                        <select
                                            required
                                            className={fieldClass}
                                            value={form.wardId}
                                            onChange={(e) =>
                                                changeForm("wardId", e.target.value)
                                            }
                                            disabled={busy}
                                        >
                                            <option value="">Select ward</option>

                                            {wards.map((ward) => (
                                                <option key={ward._id} value={ward._id}>
                                                    {ward.label}
                                                </option>
                                            ))}
                                        </select>
                                    </div>

                                    <div>
                                        <label className={labelClass}>
                                            Target Room
                                            <span className="ml-1 text-rose-500">*</span>
                                        </label>

                                        <select
                                            required
                                            className={fieldClass}
                                            value={form.roomId}
                                            onChange={(e) =>
                                                changeForm("roomId", e.target.value)
                                            }
                                            disabled={!form.wardId || locationLoading || busy}
                                        >
                                            <option value="">
                                                {locationLoading ? "Loading rooms..." : "Select room"}
                                            </option>

                                            {rooms.map((room) => (
                                                <option key={room._id} value={room._id}>
                                                    {room.label}
                                                </option>
                                            ))}
                                        </select>
                                    </div>

                                    <div>
                                        <label className={labelClass}>
                                            Available Bed
                                            <span className="ml-1 text-rose-500">*</span>
                                        </label>

                                        <select
                                            required
                                            className={fieldClass}
                                            value={form.bedId}
                                            onChange={(e) =>
                                                changeForm("bedId", e.target.value)
                                            }
                                            disabled={!form.roomId || locationLoading || busy}
                                        >
                                            <option value="">Select available bed</option>

                                            {availableBeds.map((bed) => (
                                                <option key={bed._id} value={bed._id}>
                                                    {bed.label}
                                                </option>
                                            ))}
                                        </select>

                                        {form.roomId && !locationLoading && availableBeds.length === 0 && (
                                            <p className="mt-1 text-xs text-amber-600">
                                                No available beds in this room.
                                            </p>
                                        )}
                                    </div>

                                    <div>
                                        <label className={labelClass}>
                                            Transfer Reason
                                            <span className="ml-1 text-rose-500">*</span>
                                        </label>

                                        <input
                                            required
                                            className={fieldClass}
                                            value={form.reason}
                                            onChange={(e) =>
                                                changeForm("reason", e.target.value)
                                            }
                                            placeholder="Enter transfer reason"
                                            disabled={busy}
                                        />
                                    </div>

                                    <div className="sm:col-span-2">
                                        <label className={labelClass}>
                                            Additional Notes
                                        </label>

                                        <textarea
                                            rows={3}
                                            className={fieldClass}
                                            value={form.notes}
                                            onChange={(e) =>
                                                changeForm("notes", e.target.value)
                                            }
                                            placeholder="Additional transfer notes..."
                                            disabled={busy}
                                        />
                                    </div>
                                </>
                            ) : (
                                <>
                                    <div>
                                        <label className={labelClass}>
                                            Discharge Date
                                            <span className="ml-1 text-rose-500">*</span>
                                        </label>

                                        <input
                                            required
                                            type="datetime-local"
                                            className={fieldClass}
                                            value={form.dischargeDate}
                                            onChange={(e) =>
                                                changeForm("dischargeDate", e.target.value)
                                            }
                                            disabled={busy}
                                        />
                                    </div>

                                    <div>
                                        <label className={labelClass}>
                                            Discharge Type
                                            <span className="ml-1 text-rose-500">*</span>
                                        </label>

                                        <select
                                            className={fieldClass}
                                            value={form.dischargeType}
                                            onChange={(e) =>
                                                changeForm(
                                                    "dischargeType",
                                                    e.target.value as DischargeType
                                                )
                                            }
                                            disabled={busy}
                                        >
                                            <option value="NORMAL">Normal</option>
                                            <option value="AGAINST_MEDICAL_ADVICE">
                                                Against Medical Advice
                                            </option>
                                            <option value="REFERRED">Referred</option>
                                            <option value="ABSCONDED">Absconded</option>
                                            <option value="EXPIRED">Expired</option>
                                        </select>
                                    </div>

                                    <div className="sm:col-span-2">
                                        <label className={labelClass}>
                                            Discharge Summary
                                            <span className="ml-1 text-rose-500">*</span>
                                        </label>

                                        <textarea
                                            required
                                            rows={4}
                                            className={fieldClass}
                                            value={form.dischargeSummary}
                                            onChange={(e) =>
                                                changeForm("dischargeSummary", e.target.value)
                                            }
                                            placeholder="Enter patient discharge summary..."
                                            disabled={busy}
                                        />
                                    </div>
                                </>
                            )}
                        </div>

                        {/* Form Footer */}
                        <div className="flex justify-end gap-3 border-t border-slate-100 px-5 py-4">
                            <button
                                type="button"
                                onClick={closeForm}
                                disabled={busy}
                                className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-60"
                            >
                                Cancel
                            </button>

                            <button
                                type="submit"
                                disabled={busy || (mode === "transfer" && locationLoading)}
                                className={`rounded-xl px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition disabled:cursor-not-allowed disabled:opacity-60 ${mode === "discharge"
                                    ? "bg-rose-600 hover:bg-rose-700"
                                    : "bg-emerald-600 hover:bg-emerald-700"
                                    }`}
                            >
                                {busy
                                    ? "Saving..."
                                    : mode === "transfer"
                                        ? "Confirm Transfer"
                                        : "Confirm Discharge"}
                            </button>
                        </div>
                    </form>
                )}

                {/* Transfer History */}
                <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                    <div className="border-b border-slate-100 p-5">
                        <h3 className="font-semibold text-slate-900">
                            Bed Transfer History
                        </h3>

                        <p className="mt-1 text-sm text-slate-500">
                            Previous ward and bed transfer records.
                        </p>
                    </div>

                    <div className="p-5">
                        {transfers.length === 0 ? (
                            <div className="py-8 text-center">
                                <div className="mb-2 text-3xl">↔️</div>

                                <p className="font-medium text-slate-700">
                                    No Transfer History
                                </p>

                                <p className="mt-1 text-sm text-slate-500">
                                    Patient transfer records will appear here.
                                </p>
                            </div>
                        ) : (
                            <div className="space-y-4">
                                {transfers.map((transfer: any, index: number) => (
                                    <div
                                        key={transfer._id || index}
                                        className="relative rounded-xl border border-slate-100 bg-slate-50 p-4"
                                    >
                                        <div className="flex items-start gap-3">
                                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                                                ↔
                                            </span>

                                            <div className="min-w-0 flex-1">
                                                <p className="font-semibold text-slate-800">
                                                    {transfer.reason || "Bed transfer"}
                                                </p>

                                                {transfer.transferDate && (
                                                    <p className="mt-1 text-xs text-slate-500">
                                                        {new Date(
                                                            transfer.transferDate
                                                        ).toLocaleString("en-IN")}
                                                    </p>
                                                )}

                                                {transfer.notes && (
                                                    <p className="mt-2 text-sm text-slate-600">
                                                        {transfer.notes}
                                                    </p>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </section>

                {/* Back */}
                <Link
                    href="/dashboard/hospital/ipd/admissions"
                    className="inline-flex items-center text-sm font-semibold text-emerald-600 transition hover:text-emerald-700"
                >
                    ← Back to Admissions
                </Link>
            </div>
        </IPDShell>
    );
}
