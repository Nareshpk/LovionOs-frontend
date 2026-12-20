"use client";

import type { FormEvent } from "react";
import {
    AlertCircle,
    Check,
    DoorOpen,
    Edit,
    Loader2,
    Plus,
    Settings,
    X,
} from "lucide-react";

import type { OTRoom, OTRoomInput } from "@/lib/ot-api";

const ROOM_TYPES = [
    "GENERAL",
    "MAJOR",
    "MINOR",
    "CARDIAC",
    "NEURO",
    "ORTHOPEDIC",
    "EMERGENCY",
];

const FLOOR_OPTIONS = [
    "Basement 2",
    "Basement 1",
    "Ground Floor",
    "First Floor",
    "Second Floor",
    "Third Floor",
    "Fourth Floor",
    "Fifth Floor",
    "Sixth Floor",
    "Seventh Floor",
    "Eighth Floor",
    "Ninth Floor",
    "Tenth Floor",
];

const EQUIPMENT_OPTIONS = [
    "Operating Table",
    "Anesthesia Machine",
    "Patient Monitor",
    "Ventilator",
    "Suction Machine",
    "Electrocautery / Diathermy",
    "Defibrillator",
    "Surgical Lights",
    "Surgical Instrument Set",
    "Infusion Pump",
    "Syringe Pump",
    "Oxygen Cylinder",
    "Autoclave",
    "C-Arm",
    "Laparoscopy Tower",
    "Microscope",
    "Emergency Crash Cart",
];

const inputClass =
    "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10";

const labelClass = "mb-1.5 block text-sm font-medium text-slate-700";

function formatLabel(value: string) {
    return value
        .toLowerCase()
        .replaceAll("_", " ")
        .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

interface OperationTheatreFormProps {
    open: boolean;
    editingRoom: OTRoom | null;
    form: OTRoomInput;
    saving: boolean;
    error: string;
    equipmentInput: string;
    onClose: () => void;
    onSubmit: (event: FormEvent<HTMLFormElement>) => void;
    onChange: <K extends keyof OTRoomInput>(
        key: K,
        value: OTRoomInput[K]
    ) => void;
    onEquipmentInputChange: (value: string) => void;
    onAddEquipment: () => void;
    onRemoveEquipment: (item: string) => void;
}

export default function OperationTheatreForm({
    open,
    editingRoom,
    form,
    saving,
    error,
    equipmentInput,
    onClose,
    onSubmit,
    onChange,
    onEquipmentInputChange,
    onAddEquipment,
    onRemoveEquipment,
}: OperationTheatreFormProps) {
    if (!open) return null;

    return (
        <div
            className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-slate-900/50 p-4 backdrop-blur-[2px]"
            onMouseDown={(e) => {
                if (e.target === e.currentTarget) onClose();
            }}
        >
            <div className="my-auto w-full max-w-2xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
                <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 sm:px-6">
                    <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                            {editingRoom ? (
                                <Edit className="h-5 w-5" />
                            ) : (
                                <Plus className="h-5 w-5" />
                            )}
                        </div>

                        <div>
                            <h2 className="text-lg font-bold text-slate-800">
                                {editingRoom ? "Edit OT Room" : "Add OT Room"}
                            </h2>
                            <p className="mt-0.5 text-xs text-slate-500">
                                Enter operation theatre room information.
                            </p>
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        disabled={saving}
                        className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                        aria-label="Close modal"
                    >
                        <X className="h-5 w-5" />
                    </button>
                </div>

                <form onSubmit={onSubmit}>
                    <div className="max-h-[calc(100vh-220px)] space-y-5 overflow-y-auto px-5 py-5 sm:px-6">
                        {error && (
                            <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
                                <AlertCircle className="h-4 w-4 shrink-0" />
                                {error}
                            </div>
                        )}

                        <div>
                            <div className="mb-3 flex items-center gap-2">
                                <DoorOpen className="h-4 w-4 text-emerald-600" />
                                <h3 className="text-sm font-bold text-slate-800">
                                    Room Information
                                </h3>
                            </div>

                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <div>
                                    <label className={labelClass}>
                                        Room Number <span className="text-rose-500">*</span>
                                    </label>
                                    <input
                                        required
                                        readOnly
                                        maxLength={30}
                                        value={form.roomNumber}
                                        placeholder="Generating room number..."
                                        className={`${inputClass} cursor-not-allowed bg-slate-50 font-semibold text-emerald-700`}
                                    />
                                    <p className="mt-1 text-xs text-slate-400">
                                        Room number is generated automatically.
                                    </p>
                                </div>

                                <div>
                                    <label className={labelClass}>
                                        Room Name <span className="text-rose-500">*</span>
                                    </label>
                                    <input
                                        required
                                        maxLength={100}
                                        value={form.roomName}
                                        onChange={(e) => onChange("roomName", e.target.value)}
                                        placeholder="Enter room name"
                                        className={inputClass}
                                    />
                                </div>

                                <div>
                                    <label className={labelClass}>Floor</label>
                                    <select
                                        value={form.floor || ""}
                                        onChange={(e) => onChange("floor", e.target.value)}
                                        className={inputClass}
                                    >
                                        <option value="">Select floor</option>
                                        {FLOOR_OPTIONS.map((floor) => (
                                            <option key={floor} value={floor}>
                                                {floor}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div>
                                    <label className={labelClass}>
                                        Room Type <span className="text-rose-500">*</span>
                                    </label>
                                    <select
                                        required
                                        value={form.roomType}
                                        onChange={(e) => onChange("roomType", e.target.value)}
                                        className={inputClass}
                                    >
                                        {ROOM_TYPES.map((type) => (
                                            <option key={type} value={type}>
                                                {formatLabel(type)}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            </div>
                        </div>

                        <div className="border-t border-slate-100 pt-5">
                            <div className="mb-3 flex items-center gap-2">
                                <Settings className="h-4 w-4 text-emerald-600" />
                                <h3 className="text-sm font-bold text-slate-800">
                                    Equipment Details
                                </h3>
                            </div>

                            <div className="flex gap-2">
                                <select
                                    value={equipmentInput}
                                    onChange={(e) => onEquipmentInputChange(e.target.value)}
                                    className={inputClass}
                                >
                                    <option value="">Select equipment</option>
                                    {EQUIPMENT_OPTIONS.map((equipment) => (
                                        <option key={equipment} value={equipment}>
                                            {equipment}
                                        </option>
                                    ))}
                                </select>
                                <button
                                    type="button"
                                    onClick={onAddEquipment}
                                    className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
                                >
                                    <Plus className="h-4 w-4" />
                                    Add
                                </button>
                            </div>

                            <div className="mt-3 flex flex-wrap gap-2">
                                {form.equipment.length > 0 ? (
                                    form.equipment.map((item) => (
                                        <span
                                            key={item}
                                            className="inline-flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-800"
                                        >
                                            {item}
                                            <button
                                                type="button"
                                                onClick={() => onRemoveEquipment(item)}
                                                className="text-emerald-600 hover:text-rose-600"
                                                aria-label={`Remove ${item}`}
                                            >
                                                <X className="h-3.5 w-3.5" />
                                            </button>
                                        </span>
                                    ))
                                ) : (
                                    <p className="text-xs text-slate-400">
                                        No equipment added yet.
                                    </p>
                                )}
                            </div>
                        </div>

                        <div className="border-t border-slate-100 pt-5">
                            <label className={labelClass}>Notes</label>
                            <textarea
                                rows={3}
                                maxLength={1000}
                                value={form.notes || ""}
                                onChange={(e) => onChange("notes", e.target.value)}
                                placeholder="Enter additional room information..."
                                className={inputClass}
                            />
                        </div>
                    </div>

                    <div className="flex flex-col-reverse justify-end gap-2 border-t border-slate-100 bg-slate-50/70 px-5 py-4 sm:flex-row sm:px-6">
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={saving}
                            className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-100 disabled:opacity-50"
                        >
                            Cancel
                        </button>

                        <button
                            type="submit"
                            disabled={saving || !form.roomNumber}
                            className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            {saving ? (
                                <>
                                    <Loader2 className="h-4 w-4 animate-spin" />
                                    Saving...
                                </>
                            ) : (
                                <>
                                    <Check className="h-4 w-4" />
                                    {editingRoom ? "Update Room" : "Create Room"}
                                </>
                            )}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
