"use client";

import { HospitalRoom, WardOption, RoomPayload, RoomType } from "@/lib/hospital-rooms-api";
import { FormEvent, useEffect, useState } from "react";


interface RoomsFormProps {
  open: boolean;
  room?: HospitalRoom | null;
  wards: WardOption[];
  saving?: boolean;
  error?: string;
  onClose: () => void;
  onSubmit: (payload: RoomPayload) => Promise<void>;
}

const ROOM_TYPES: RoomType[] = ["GENERAL", "PRIVATE", "SEMI_PRIVATE", "ICU", "OTHER"];

export default function RoomsForm({
  open,
  room,
  wards,
  saving = false,
  error = "",
  onClose,
  onSubmit,
}: RoomsFormProps) {
  const [form, setForm] = useState<RoomPayload>({
    wardId: "",
    roomNumber: "",
    roomType: "GENERAL",
    floor: "",
    description: "",
  });
  const [validationError, setValidationError] = useState("");

  useEffect(() => {
    if (!open) return;
    setValidationError("");
    setForm({
      wardId: room
        ? typeof room.wardId === "string"
          ? room.wardId
          : room.wardId?._id || ""
        : "",
      roomNumber: room?.roomNumber || "",
      roomType: room?.roomType || "GENERAL",
      floor: room?.floor || "",
      description: room?.description || "",
    });
  }, [open, room]);

  if (!open) return null;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!form.wardId) {
      setValidationError("Please select a ward.");
      return;
    }
    if (!form.roomNumber.trim()) {
      setValidationError("Room number is required.");
      return;
    }
    setValidationError("");
    await onSubmit({
      ...form,
      roomNumber: form.roomNumber.trim().toUpperCase(),
      floor: form.floor.trim(),
      description: form.description.trim(),
    });
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4 backdrop-blur-[2px]"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !saving) onClose();
      }}
    >
      <div className="my-8 w-full max-w-xl overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-start justify-between border-b border-slate-100 px-6 py-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-indigo-600">Room setup</p>
            <h2 className="mt-1 text-xl font-bold text-slate-900">
              {room ? "Edit room" : "Add new room"}
            </h2>
            <p className="mt-1 text-sm text-slate-500">Enter the room details below.</p>
          </div>
          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            className="rounded-lg p-2 text-xl leading-none text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="Close"
          >
            ×
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 px-6 py-5">
          {(validationError || error) && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm text-rose-700">
              {validationError || error}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block sm:col-span-2">
              <span className="mb-1.5 block text-sm font-medium text-slate-700">
                Ward <span className="text-rose-500">*</span>
              </span>
              <select
                required
                value={form.wardId}
                onChange={(event) => setForm({ ...form, wardId: event.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-50"
              >
                <option value="">Select ward</option>
                {wards.map((ward) => (
                  <option key={ward._id} value={ward._id}>
                    {ward.wardName || ward.wardCode || ward._id}
                    {ward.floor ? ` · Floor ${ward.floor}` : ""}
                  </option>
                ))}
              </select>
              {wards.length === 0 && (
                <span className="mt-1 block text-xs text-amber-600">
                  No active wards found. Create an active ward first.
                </span>
              )}
            </label>

            <label className="block">
              <span className="mb-1.5 block text-sm font-medium text-slate-700">
                Room number <span className="text-rose-500">*</span>
              </span>
              <input
                required
                maxLength={40}
                value={form.roomNumber}
                onChange={(event) => setForm({ ...form, roomNumber: event.target.value.toUpperCase() })}
                placeholder="e.g. 101"
                className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm uppercase outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-50"
              />
            </label>

            <label className="block">
              <span className="mb-1.5 block text-sm font-medium text-slate-700">Room type</span>
              <select
                value={form.roomType}
                onChange={(event) => setForm({ ...form, roomType: event.target.value as RoomType })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-50"
              >
                {ROOM_TYPES.map((type) => (
                  <option key={type} value={type}>{type.replace("_", " ")}</option>
                ))}
              </select>
            </label>

            <label className="block sm:col-span-2">
              <span className="mb-1.5 block text-sm font-medium text-slate-700">Floor</span>
              <input
                maxLength={40}
                value={form.floor}
                onChange={(event) => setForm({ ...form, floor: event.target.value })}
                placeholder="e.g. Ground Floor / 1"
                className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-50"
              />
            </label>

            <label className="block sm:col-span-2">
              <span className="mb-1.5 block text-sm font-medium text-slate-700">Description</span>
              <textarea
                rows={3}
                maxLength={1000}
                value={form.description}
                onChange={(event) => setForm({ ...form, description: event.target.value })}
                placeholder="Optional room description..."
                className="w-full resize-y rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-50"
              />
            </label>
          </div>

          <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end">
            <button
              type="button"
              disabled={saving}
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || wards.length === 0}
              className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving ? "Saving..." : room ? "Save changes" : "Create room"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
