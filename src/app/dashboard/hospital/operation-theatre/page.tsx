
"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
    Activity,
    AlertCircle,
    BedDouble,
    Check,
    ChevronLeft,
    ChevronRight,
    Clock,
    DoorOpen,
    Edit,
    Filter,
    Loader2,
    Plus,
    RefreshCw,
    Search,
    Settings,
    Trash2,
    Wrench,
    X,
} from "lucide-react";

import {
    otApi,
    type OTRoom,
    type OTRoomInput,
} from "@/lib/ot-api";
import OperationTheatreForm from "@/components/hospital/operation-theatre-form";

const ROOM_TYPES = [
    "GENERAL",
    "MAJOR",
    "MINOR",
    "CARDIAC",
    "NEURO",
    "ORTHOPEDIC",
    "EMERGENCY",
];

const ROOM_STATUSES = [
    "AVAILABLE",
    "OCCUPIED",
    "MAINTENANCE",
    "CLEANING",
];

const emptyForm: OTRoomInput = {
    roomNumber: "",
    roomName: "",
    floor: "",
    roomType: "GENERAL",
    equipment: [],
    notes: "",
};

const inputClass =
    "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10";

const labelClass =
    "mb-1.5 block text-sm font-medium text-slate-700";

function formatLabel(value: string) {
    return value
        .toLowerCase()
        .replaceAll("_", " ")
        .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

// Generates the next OT room number using the existing room count and
// the highest room number available in the currently loaded room list.
function generateRoomNumber(existingRooms: OTRoom[], existingTotal: number) {
    const highestRoomNumber = existingRooms.reduce((highest, room) => {
        const match = room.roomNumber?.match(/^OT-(\d+)$/i);
        return match ? Math.max(highest, Number(match[1])) : highest;
    }, 0);

    const nextNumber = Math.max(existingTotal, highestRoomNumber) + 1;
    return `OT-${String(nextNumber).padStart(3, "0")}`;
}

function StatusBadge({ status }: { status: string }) {
    const styles: Record<string, string> = {
        AVAILABLE: "bg-emerald-50 text-emerald-700 border-emerald-200",
        OCCUPIED: "bg-blue-50 text-blue-700 border-blue-200",
        MAINTENANCE: "bg-rose-50 text-rose-700 border-rose-200",
        CLEANING: "bg-amber-50 text-amber-700 border-amber-200",
    };

    return (
        <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${styles[status] || "border-slate-200 bg-slate-50 text-slate-600"
                }`}
        >
            <span className="h-1.5 w-1.5 rounded-full bg-current" />
            {formatLabel(status)}
        </span>
    );
}

function SummaryCard({
    title,
    count,
    icon: Icon,
    color,
}: {
    title: string;
    count: number;
    icon: any;
    color: string;
}) {
    return (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
                <div>
                    <p className="text-sm font-medium text-slate-500">{title}</p>
                    <h3 className="mt-2 text-3xl font-bold text-slate-800">
                        {count}
                    </h3>
                </div>

                <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${color}`}>
                    <Icon className="h-5 w-5" />
                </div>
            </div>
        </div>
    );
}

export default function OperationTheatreRoomsPage() {
    const [rooms, setRooms] = useState<OTRoom[]>([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [actionId, setActionId] = useState("");
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("");
    const [typeFilter, setTypeFilter] = useState("");

    const [page, setPage] = useState(1);
    const [limit] = useState(10);
    const [total, setTotal] = useState(0);
    const [totalPages, setTotalPages] = useState(1);

    const [showModal, setShowModal] = useState(false);
    const [editingRoom, setEditingRoom] = useState<OTRoom | null>(null);
    const [form, setForm] = useState<OTRoomInput>(emptyForm);
    const [equipmentInput, setEquipmentInput] = useState("");

    const loadRooms = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const params = new URLSearchParams({
                page: String(page),
                limit: String(limit),
            });

            if (search.trim()) params.set("search", search.trim());
            if (statusFilter) params.set("status", statusFilter);
            if (typeFilter) params.set("roomType", typeFilter);

            const result = await otApi.rooms(`?${params.toString()}`);

            setRooms(result.items || []);
            setTotal(result.pagination?.total || 0);
            setTotalPages(Math.max(1, result.pagination?.totalPages || 1));
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Unable to load OT rooms."
            );
        } finally {
            setLoading(false);
        }
    }, [page, limit, search, statusFilter, typeFilter]);

    useEffect(() => {
        const timer = setTimeout(() => {
            void loadRooms();
        }, search ? 350 : 0);

        return () => clearTimeout(timer);
    }, [loadRooms]);

    const summary = {
        total: rooms.length,
        available: rooms.filter((room) => room.status === "AVAILABLE").length,
        occupied: rooms.filter((room) => room.status === "OCCUPIED").length,
        maintenance: rooms.filter((room) => room.status === "MAINTENANCE").length,
    };

    function openCreateModal() {
        setEditingRoom(null);
        setForm({
            ...emptyForm,
            roomNumber: generateRoomNumber(rooms, total),
        });
        setEquipmentInput("");
        setError("");
        setSuccess("");
        setShowModal(true);
    }

    function openEditModal(room: OTRoom) {
        setEditingRoom(room);

        setForm({
            roomNumber: room.roomNumber,
            roomName: room.roomName,
            floor: room.floor || "",
            roomType: room.roomType || "GENERAL",
            equipment: room.equipment || [],
            notes: room.notes || "",
        });

        setEquipmentInput("");
        setError("");
        setSuccess("");
        setShowModal(true);
    }

    function closeModal() {
        if (saving) return;

        setShowModal(false);
        setEditingRoom(null);
        setForm({ ...emptyForm });
        setEquipmentInput("");
    }

    function changeForm<K extends keyof OTRoomInput>(
        key: K,
        value: OTRoomInput[K]
    ) {
        setForm((current) => ({
            ...current,
            [key]: value,
        }));
    }

    function addEquipment() {
        const value = equipmentInput.trim();

        if (!value) return;

        const exists = form.equipment.some(
            (item) => item.toLowerCase() === value.toLowerCase()
        );

        if (exists) {
            setEquipmentInput("");
            return;
        }

        changeForm("equipment", [...form.equipment, value]);
        setEquipmentInput("");
    }

    function removeEquipment(item: string) {
        changeForm(
            "equipment",
            form.equipment.filter((equipment) => equipment !== item)
        );
    }

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        setError("");
        setSuccess("");

        if (!form.roomNumber.trim()) {
            setError("Please enter OT room number.");
            return;
        }

        if (!form.roomName.trim()) {
            setError("Please enter OT room name.");
            return;
        }

        try {
            setSaving(true);

            const payload: OTRoomInput = {
                roomNumber: form.roomNumber.trim(),
                roomName: form.roomName.trim(),
                floor: form.floor?.trim() || "",
                roomType: form.roomType,
                equipment: form.equipment,
                notes: form.notes?.trim() || "",
            };

            if (editingRoom) {
                await otApi.updateRoom(editingRoom._id, payload);
                setSuccess("OT room updated successfully.");
            } else {
                await otApi.createRoom(payload);
                setSuccess("OT room created successfully.");
            }

            setShowModal(false);
            setEditingRoom(null);
            setForm({ ...emptyForm });
            setEquipmentInput("");

            if (!editingRoom && page !== 1) {
                setPage(1);
            } else {
                await loadRooms();
            }
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Unable to save OT room."
            );
        } finally {
            setSaving(false);
        }
    }

    async function handleStatusChange(room: OTRoom, status: string) {
        try {
            setActionId(room._id);
            setError("");
            setSuccess("");

            await otApi.updateRoomStatus(room._id, status);

            setSuccess(`${room.roomNumber} status updated successfully.`);
            await loadRooms();
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Unable to update room status."
            );
        } finally {
            setActionId("");
        }
    }

    async function handleDeactivate(room: OTRoom) {
        const confirmed = window.confirm(
            `Are you sure you want to deactivate ${room.roomNumber}?`
        );

        if (!confirmed) return;

        try {
            setActionId(room._id);
            setError("");
            setSuccess("");

            await otApi.deactivateRoom(room._id);

            setSuccess(`${room.roomNumber} deactivated successfully.`);
            await loadRooms();
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Unable to deactivate OT room."
            );
        } finally {
            setActionId("");
        }
    }

    function clearFilters() {
        setSearch("");
        setStatusFilter("");
        setTypeFilter("");
        setPage(1);
    }

    return (
        <div className="min-h-screen space-y-6 bg-slate-50/70 p-4 sm:p-6 lg:p-8">

            {/* HEADER */}
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div className="flex items-center gap-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
                        <DoorOpen className="h-6 w-6" />
                    </div>

                    <div>
                        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                            OT Rooms
                        </h1>

                        <p className="mt-1 text-sm text-slate-500">
                            Manage operation theatres, equipment and room availability.
                        </p>
                    </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <button
                        type="button"
                        onClick={() => void loadRooms()}
                        disabled={loading}
                        className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:opacity-60"
                    >
                        <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
                        Refresh
                    </button>

                    <button
                        type="button"
                        onClick={openCreateModal}
                        className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700"
                    >
                        <Plus className="h-4 w-4" />
                        Add OT Room
                    </button>
                </div>
            </div>

            {/* ALERTS */}
            {error && (
                <div className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
                    <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
                    <p>{error}</p>
                    <button
                        type="button"
                        onClick={() => setError("")}
                        className="ml-auto"
                        aria-label="Close error"
                    >
                        <X className="h-4 w-4" />
                    </button>
                </div>
            )}

            {success && (
                <div className="flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">
                    <Check className="h-5 w-5 shrink-0" />
                    <p>{success}</p>
                    <button
                        type="button"
                        onClick={() => setSuccess("")}
                        className="ml-auto"
                        aria-label="Close success message"
                    >
                        <X className="h-4 w-4" />
                    </button>
                </div>
            )}

            {/* SUMMARY CARDS */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <SummaryCard
                    title="Total Rooms"
                    count={total}
                    icon={DoorOpen}
                    color="bg-blue-50 text-blue-600"
                />

                <SummaryCard
                    title="Available"
                    count={summary.available}
                    icon={Check}
                    color="bg-emerald-50 text-emerald-600"
                />

                <SummaryCard
                    title="Occupied"
                    count={summary.occupied}
                    icon={Activity}
                    color="bg-amber-50 text-amber-600"
                />

                <SummaryCard
                    title="Maintenance"
                    count={summary.maintenance}
                    icon={Wrench}
                    color="bg-rose-50 text-rose-600"
                />
            </div>

            {/* FILTERS */}
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <div className="mb-3 flex items-center gap-2">
                    <Filter className="h-4 w-4 text-slate-500" />
                    <h2 className="text-sm font-semibold text-slate-800">
                        Search & Filters
                    </h2>
                </div>

                <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
                    <div className="relative xl:col-span-2">
                        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />

                        <input
                            value={search}
                            onChange={(e) => {
                                setSearch(e.target.value);
                                setPage(1);
                            }}
                            placeholder="Search room number, name or floor..."
                            className={`${inputClass} pl-10`}
                        />
                    </div>

                    <select
                        value={statusFilter}
                        onChange={(e) => {
                            setStatusFilter(e.target.value);
                            setPage(1);
                        }}
                        className={inputClass}
                    >
                        <option value="">All Status</option>
                        {ROOM_STATUSES.map((status) => (
                            <option key={status} value={status}>
                                {formatLabel(status)}
                            </option>
                        ))}
                    </select>

                    <select
                        value={typeFilter}
                        onChange={(e) => {
                            setTypeFilter(e.target.value);
                            setPage(1);
                        }}
                        className={inputClass}
                    >
                        <option value="">All Room Types</option>
                        {ROOM_TYPES.map((type) => (
                            <option key={type} value={type}>
                                {formatLabel(type)}
                            </option>
                        ))}
                    </select>
                </div>

                {(search || statusFilter || typeFilter) && (
                    <div className="mt-3 flex justify-end">
                        <button
                            type="button"
                            onClick={clearFilters}
                            className="text-xs font-semibold text-rose-600 hover:text-rose-700"
                        >
                            Clear Filters
                        </button>
                    </div>
                )}
            </div>

            {/* ROOMS TABLE */}
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

                <div className="flex flex-col justify-between gap-2 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center">
                    <div>
                        <h2 className="font-bold text-slate-800">
                            Operation Theatre Rooms
                        </h2>

                        <p className="mt-1 text-xs text-slate-500">
                            Showing {rooms.length} of {total} rooms
                        </p>
                    </div>

                    <span className="text-xs font-medium text-slate-400">
                        Page {page} of {totalPages}
                    </span>
                </div>

                {loading ? (
                    <div className="flex min-h-[280px] items-center justify-center">
                        <div className="flex items-center gap-3 text-sm text-slate-500">
                            <Loader2 className="h-5 w-5 animate-spin text-emerald-600" />
                            Loading OT rooms...
                        </div>
                    </div>
                ) : rooms.length === 0 ? (
                    <div className="flex min-h-[300px] flex-col items-center justify-center px-5 text-center">
                        <div className="rounded-2xl bg-slate-100 p-4 text-slate-400">
                            <BedDouble className="h-8 w-8" />
                        </div>

                        <h3 className="mt-4 text-sm font-semibold text-slate-700">
                            No OT rooms found
                        </h3>

                        <p className="mt-1 max-w-sm text-xs text-slate-400">
                            Add your first operation theatre room or change the search filters.
                        </p>

                        <button
                            type="button"
                            onClick={openCreateModal}
                            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
                        >
                            <Plus className="h-4 w-4" />
                            Add OT Room
                        </button>
                    </div>
                ) : (
                    <>
                        <div className="overflow-x-auto">
                            <table className="w-full min-w-[1050px] text-left">
                                <thead className="bg-slate-50">
                                    <tr className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                                        <th className="px-5 py-3">Room</th>
                                        <th className="px-5 py-3">Room Type</th>
                                        <th className="px-5 py-3">Floor</th>
                                        <th className="px-5 py-3">Equipment</th>
                                        <th className="px-5 py-3">Status</th>
                                        <th className="px-5 py-3">Change Status</th>
                                        <th className="px-5 py-3 text-right">Actions</th>
                                    </tr>
                                </thead>

                                <tbody className="divide-y divide-slate-100">
                                    {rooms.map((room) => (
                                        <tr
                                            key={room._id}
                                            className="transition hover:bg-slate-50/80"
                                        >
                                            <td className="px-5 py-4">
                                                <div className="flex items-center gap-3">
                                                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                                                        <DoorOpen className="h-5 w-5" />
                                                    </div>

                                                    <div>
                                                        <p className="text-sm font-semibold text-slate-800">
                                                            {room.roomName}
                                                        </p>

                                                        <p className="mt-1 text-xs text-slate-400">
                                                            {room.roomNumber}
                                                        </p>
                                                    </div>
                                                </div>
                                            </td>

                                            <td className="px-5 py-4">
                                                <span className="rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-medium text-slate-700">
                                                    {formatLabel(room.roomType || "GENERAL")}
                                                </span>
                                            </td>

                                            <td className="px-5 py-4">
                                                <span className="text-sm text-slate-600">
                                                    {room.floor || "—"}
                                                </span>
                                            </td>

                                            <td className="px-5 py-4">
                                                <div className="flex max-w-[200px] flex-wrap gap-1">
                                                    {room.equipment?.length ? (
                                                        <>
                                                            {room.equipment.slice(0, 2).map((item) => (
                                                                <span
                                                                    key={item}
                                                                    className="rounded-md bg-blue-50 px-2 py-1 text-[11px] font-medium text-blue-700"
                                                                >
                                                                    {item}
                                                                </span>
                                                            ))}

                                                            {room.equipment.length > 2 && (
                                                                <span className="rounded-md bg-slate-100 px-2 py-1 text-[11px] text-slate-500">
                                                                    +{room.equipment.length - 2} more
                                                                </span>
                                                            )}
                                                        </>
                                                    ) : (
                                                        <span className="text-xs text-slate-400">
                                                            No equipment
                                                        </span>
                                                    )}
                                                </div>
                                            </td>

                                            <td className="px-5 py-4">
                                                <StatusBadge status={room.status} />
                                            </td>

                                            <td className="px-5 py-4">
                                                <select
                                                    value={room.status}
                                                    disabled={
                                                        actionId === room._id ||
                                                        room.status === "OCCUPIED"
                                                    }
                                                    onChange={(e) =>
                                                        void handleStatusChange(room, e.target.value)
                                                    }
                                                    className="max-w-[150px] rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-700 outline-none focus:border-emerald-500 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:opacity-60"
                                                >
                                                    {ROOM_STATUSES.filter(
                                                        (status) => status !== "OCCUPIED"
                                                    ).map((status) => (
                                                        <option key={status} value={status}>
                                                            {formatLabel(status)}
                                                        </option>
                                                    ))}

                                                    {room.status === "OCCUPIED" && (
                                                        <option value="OCCUPIED">Occupied</option>
                                                    )}
                                                </select>
                                            </td>

                                            <td className="px-5 py-4">
                                                <div className="flex items-center justify-end gap-2">
                                                    <button
                                                        type="button"
                                                        title="Edit room"
                                                        disabled={
                                                            actionId === room._id ||
                                                            room.status === "OCCUPIED"
                                                        }
                                                        onClick={() => openEditModal(room)}
                                                        className="rounded-lg border border-slate-200 p-2 text-slate-600 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-600 disabled:cursor-not-allowed disabled:opacity-40"
                                                    >
                                                        <Edit className="h-4 w-4" />
                                                    </button>

                                                    <button
                                                        type="button"
                                                        title="Deactivate room"
                                                        disabled={
                                                            actionId === room._id ||
                                                            room.status === "OCCUPIED"
                                                        }
                                                        onClick={() => void handleDeactivate(room)}
                                                        className="rounded-lg border border-slate-200 p-2 text-slate-600 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 disabled:cursor-not-allowed disabled:opacity-40"
                                                    >
                                                        {actionId === room._id ? (
                                                            <Loader2 className="h-4 w-4 animate-spin" />
                                                        ) : (
                                                            <Trash2 className="h-4 w-4" />
                                                        )}
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        {/* PAGINATION */}
                        <div className="flex flex-col justify-between gap-3 border-t border-slate-100 px-5 py-4 sm:flex-row sm:items-center">
                            <p className="text-xs text-slate-500">
                                Total {total} OT rooms
                            </p>

                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    disabled={page <= 1 || loading}
                                    onClick={() => setPage((current) => current - 1)}
                                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                                >
                                    <ChevronLeft className="h-4 w-4" />
                                    Previous
                                </button>

                                <span className="px-2 text-xs font-semibold text-slate-600">
                                    {page} / {totalPages}
                                </span>

                                <button
                                    type="button"
                                    disabled={page >= totalPages || loading}
                                    onClick={() => setPage((current) => current + 1)}
                                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                                >
                                    Next
                                    <ChevronRight className="h-4 w-4" />
                                </button>
                            </div>
                        </div>
                    </>
                )}
            </div>

            <OperationTheatreForm
                open={showModal}
                editingRoom={editingRoom}
                form={form}
                saving={saving}
                error={error}
                equipmentInput={equipmentInput}
                onClose={closeModal}
                onSubmit={handleSubmit}
                onChange={changeForm}
                onEquipmentInputChange={setEquipmentInput}
                onAddEquipment={addEquipment}
                onRemoveEquipment={removeEquipment}
            />
        </div>
    );
}
