
"use client";

import {
  useEffect,
  useMemo,
  useState,
  type FormEvent,
} from "react";

import type {
  BedPayload,
  BedType,
  BedStatus,
  HospitalBed,
} from "@/lib/hospital-bed-api";

import { getWards } from "@/lib/hospital-ward-api";

import {
  getHospitalRooms,
  type HospitalRoom,
} from "@/lib/hospital-rooms-api";

// ======================================================
// TYPES
// ======================================================

interface WardOption {
  _id: string;
  wardName: string;
  wardCode: string;
  floor?: string;
  status?: string;
}

interface RoomApiResponse {
  success?: boolean;
  data?: any;
  rooms?: any;
  pagination?: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

interface Props {
  initialData?: HospitalBed | null;
  onSubmit: (data: BedPayload) => Promise<void>;
  onCancel: () => void;
  submitting?: boolean;
}

// ======================================================
// CONSTANTS
// ======================================================

const bedTypes: {
  value: BedType;
  label: string;
}[] = [
    { value: "GENERAL", label: "General" },
    { value: "PRIVATE", label: "Private" },
    { value: "SEMI_PRIVATE", label: "Semi Private" },
    { value: "ICU", label: "ICU" },
    { value: "NICU", label: "NICU" },
    { value: "PICU", label: "PICU" },
    { value: "EMERGENCY", label: "Emergency" },
    { value: "MATERNITY", label: "Maternity" },
    { value: "ISOLATION", label: "Isolation" },
    { value: "SPECIALITY", label: "Speciality" },
  ];

const editableStatuses: {
  value: BedStatus;
  label: string;
}[] = [
    { value: "AVAILABLE", label: "Available" },
    { value: "RESERVED", label: "Reserved" },
    { value: "MAINTENANCE", label: "Maintenance" },
  ];

const fieldClass =
  "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500";

const labelClass =
  "mb-1.5 block text-sm font-medium text-slate-700";

// ======================================================
// HELPERS
// ======================================================

function getObjectId(value: any): string {
  if (!value) return "";

  if (typeof value === "string") {
    return value;
  }

  return String(value._id || value.id || "");
}

function getInitialWardId(
  data?: HospitalBed | null
): string {
  return getObjectId(data?.wardId);
}

function getInitialRoomId(
  data?: HospitalBed | null
): string {
  return getObjectId(data?.roomId);
}

function getInitialForm(
  data?: HospitalBed | null
): BedPayload {
  return {
    wardId: getInitialWardId(data),

    roomId: getInitialRoomId(data),

    bedNumber: data?.bedNumber || "",
    bedCode: data?.bedCode || "",

    bedType: data?.bedType || "GENERAL",

    roomNumber:
      data?.roomNumber ||
      (typeof data?.roomId === "object"
        ? data.roomId?.roomNumber || ""
        : ""),

    floor: data?.floor || "",

    dailyCharge: data?.dailyCharge ?? 0,

    status: data?.status || "AVAILABLE",

    notes: data?.notes || "",
  };
}

function getRoomWardId(
  room: HospitalRoom
): string {
  return getObjectId(room.wardId);
}

function extractRooms(response: any): HospitalRoom[] {
  if (Array.isArray(response)) {
    return response;
  }

  if (!response || typeof response !== "object") {
    return [];
  }

  if (Array.isArray(response.rooms)) {
    return response.rooms;
  }

  if (Array.isArray(response.data)) {
    return response.data;
  }

  if (response.data && typeof response.data === "object") {
    return extractRooms(response.data);
  }

  return [];
}

// ======================================================
// COMPONENT
// ======================================================

export default function BedForm({
  initialData,
  onSubmit,
  onCancel,
  submitting = false,
}: Props) {
  // --------------------------------------------------
  // STATE
  // --------------------------------------------------

  const [wards, setWards] = useState<WardOption[]>([]);
  const [wardsLoading, setWardsLoading] = useState(true);
  const [wardsError, setWardsError] = useState("");

  const [rooms, setRooms] = useState<HospitalRoom[]>([]);
  const [roomsLoading, setRoomsLoading] = useState(false);
  const [roomsError, setRoomsError] = useState("");

  const [roomSearch, setRoomSearch] = useState(
    initialData?.roomNumber ||
    (typeof initialData?.roomId === "object"
      ? initialData.roomId?.roomNumber || ""
      : "")
  );

  const [showRoomOptions, setShowRoomOptions] = useState(false);

  const [error, setError] = useState("");

  const [form, setForm] = useState<BedPayload>(() =>
    getInitialForm(initialData)
  );

  const isOccupied = initialData?.status === "OCCUPIED";
  const isEditMode = Boolean(initialData);

  // --------------------------------------------------
  // UPDATE FORM WHEN EDITING
  // --------------------------------------------------

  useEffect(() => {
    const initialForm = getInitialForm(initialData);

    setForm(initialForm);
    setRoomSearch(initialForm.roomNumber || "");
    setShowRoomOptions(false);
    setError("");
  }, [initialData]);

  // --------------------------------------------------
  // LOAD ACTIVE WARDS
  // --------------------------------------------------

  useEffect(() => {
    let active = true;

    async function loadWards() {
      try {
        setWardsLoading(true);
        setWardsError("");

        const result = await getWards({
          page: 1,
          limit: 100,
          status: "ACTIVE",
        });

        if (!active) return;

        setWards(
          Array.isArray(result.wards)
            ? result.wards
            : []
        );
      } catch (err) {
        if (!active) return;

        setWardsError(
          err instanceof Error
            ? err.message
            : "Unable to load wards."
        );
      } finally {
        if (active) {
          setWardsLoading(false);
        }
      }
    }

    void loadWards();

    return () => {
      active = false;
    };
  }, []);

  // --------------------------------------------------
  // LOAD ROOMS BASED ON SELECTED WARD
  // --------------------------------------------------

  useEffect(() => {
    let active = true;

    async function loadRooms() {
      if (!form.wardId) {
        setRooms([]);
        setRoomsLoading(false);
        setRoomsError("");
        return;
      }

      try {
        setRoomsLoading(true);
        setRoomsError("");
        setRooms([]);

        const result = await getHospitalRooms({
          wardId: form.wardId,
          status: "ACTIVE",
          page: 1,
          limit: 100,
        });

        if (!active) return;

        const response = result as unknown as RoomApiResponse;

        const roomList = extractRooms(response);

        const selectedWardRooms = roomList.filter(
          (room) => {
            const roomWardId = getRoomWardId(room);

            return (
              room.status === "ACTIVE" &&
              roomWardId === form.wardId
            );
          }
        );

        setRooms(selectedWardRooms);

      } catch (err) {
        if (!active) return;

        setRooms([]);

        setRoomsError(
          err instanceof Error
            ? err.message
            : "Unable to load rooms."
        );
      } finally {
        if (active) {
          setRoomsLoading(false);
        }
      }
    }

    void loadRooms();

    return () => {
      active = false;
    };
  }, [form.wardId]);

  // --------------------------------------------------
  // FILTER ROOMS FOR AUTOCOMPLETE
  // --------------------------------------------------

  const filteredRooms = useMemo(() => {
    const search = roomSearch.trim().toLowerCase();

    if (!search) return rooms;

    return rooms.filter((room) =>
      room.roomNumber
        .toLowerCase()
        .includes(search)
    );
  }, [rooms, roomSearch]);

  // --------------------------------------------------
  // FIELD CHANGE
  // --------------------------------------------------

  function change<K extends keyof BedPayload>(
    key: K,
    value: BedPayload[K]
  ) {
    setForm((current) => ({
      ...current,
      [key]: value,
    }));

    setError("");
  }

  // --------------------------------------------------
  // WARD SELECTION
  // --------------------------------------------------

  function handleWardChange(wardId: string) {
    const selectedWard = wards.find(
      (ward) => ward._id === wardId
    );

    setForm((current) => ({
      ...current,
      wardId,

      // Clear previous Room selection
      roomId: "",
      roomNumber: "",

      floor: selectedWard?.floor || "",
    }));

    setRoomSearch("");
    setRooms([]);
    setShowRoomOptions(false);
    setError("");
  }

  // --------------------------------------------------
  // ROOM SELECTION
  // --------------------------------------------------

  function handleRoomSelect(room: HospitalRoom) {
    const roomWardId = getRoomWardId(room);

    if (roomWardId !== form.wardId) {
      setError(
        "Selected room does not belong to this ward."
      );
      return;
    }

    if (room.status !== "ACTIVE") {
      setError("Selected room is not active.");
      return;
    }

    setForm((current) => ({
      ...current,

      // IMPORTANT: Save Room MongoDB ObjectId
      roomId: room._id,

      // Keep room number for compatibility
      roomNumber: room.roomNumber,

      // Get floor from selected Room
      floor: room.floor || current.floor,
    }));

    setRoomSearch(room.roomNumber);
    setShowRoomOptions(false);
    setError("");
  }

  // --------------------------------------------------
  // ROOM INPUT CHANGE
  // --------------------------------------------------

  function handleRoomSearch(value: string) {
    setRoomSearch(value);

    // Clear old Room selection when typing
    setForm((current) => ({
      ...current,
      roomId: "",
      roomNumber: "",
    }));

    setShowRoomOptions(true);
    setError("");
  }

  // --------------------------------------------------
  // FORM SUBMIT
  // --------------------------------------------------

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();
    setError("");

    if (!form.wardId) {
      setError("Please select a ward.");
      return;
    }

    if (!form.roomId) {
      setError("Please select a valid room.");
      return;
    }

    if (!form.floor.trim()) {
      setError("Floor is required.");
      return;
    }

    // Validate selected Room ID
    const selectedRoom = rooms.find(
      (room) => room._id === form.roomId
    );

    if (!selectedRoom) {
      setError(
        "Selected room is not available in this ward. Please select a room again."
      );
      return;
    }

    if (
      selectedRoom.status !== "ACTIVE" ||
      getRoomWardId(selectedRoom) !== form.wardId
    ) {
      setError(
        "Selected room is invalid or inactive."
      );
      return;
    }

    const dailyCharge = Number(form.dailyCharge);

    if (
      !Number.isFinite(dailyCharge) ||
      dailyCharge < 0
    ) {
      setError(
        "Daily charge must be zero or greater."
      );
      return;
    }

    if (!form.bedType) {
      setError("Please select a bed type.");
      return;
    }

    // Remove generated fields before sending request
    const {
      bedNumber: _bedNumber,
      bedCode: _bedCode,
      ...formFields
    } = form;

    const payload: BedPayload = {
      ...formFields,

      wardId: form.wardId,

      // IMPORTANT: Send Room ObjectId to Backend
      roomId: selectedRoom._id,

      roomNumber: selectedRoom.roomNumber,

      floor: selectedRoom.floor || form.floor.trim(),

      dailyCharge,

      notes: form.notes?.trim() || "",
    };

    // Occupied status is managed by IPD
    if (payload.status === "OCCUPIED") {
      delete payload.status;
    }

    try {
      await onSubmit(payload);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to save bed."
      );
    }
  }

  // ======================================================
  // UI
  // ======================================================

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-5"
    >
      {/* Error Message */}

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* Ward Error */}

      {wardsError && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          Ward list: {wardsError}
        </div>
      )}

      {/* Form Fields */}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">

        {/* Ward */}

        <div className="sm:col-span-2">
          <label className={labelClass}>
            Ward <span className="text-rose-500">*</span>
          </label>

          <select
            className={fieldClass}
            value={form.wardId}
            onChange={(e) =>
              handleWardChange(e.target.value)
            }
            disabled={wardsLoading || submitting}
            required
          >
            <option value="">
              {wardsLoading
                ? "Loading wards..."
                : "Select ward"}
            </option>

            {wards.map((ward) => (
              <option
                key={ward._id}
                value={ward._id}
              >
                {ward.wardName} ({ward.wardCode})
              </option>
            ))}
          </select>

          {!wardsLoading && wards.length === 0 && (
            <p className="mt-1 text-xs text-slate-500">
              Create an active ward before adding beds.
            </p>
          )}
        </div>

        {/* Bed Number */}

        <div>
          <label className={labelClass}>
            Bed Number
          </label>

          <input
            type="text"
            className={fieldClass}
            value={form.bedNumber || ""}
            placeholder={
              isEditMode
                ? "Bed number"
                : "Generated automatically"
            }
            disabled
            readOnly
          />

          <p className="mt-1 text-xs text-slate-500">
            Automatically generated by the system.
          </p>
        </div>

        {/* Bed Code */}

        <div>
          <label className={labelClass}>
            Bed Code
          </label>

          <input
            type="text"
            className={fieldClass}
            value={form.bedCode || ""}
            placeholder={
              isEditMode
                ? "Bed code"
                : "Generated automatically"
            }
            disabled
            readOnly
          />

          <p className="mt-1 text-xs text-slate-500">
            Generated based on the selected bed type.
          </p>
        </div>

        {/* Bed Type */}

        <div>
          <label className={labelClass}>
            Bed Type <span className="text-rose-500">*</span>
          </label>

          <select
            className={fieldClass}
            value={form.bedType}
            onChange={(e) =>
              change(
                "bedType",
                e.target.value as BedType
              )
            }
            disabled={submitting}
            required
          >
            {bedTypes.map((type) => (
              <option
                key={type.value}
                value={type.value}
              >
                {type.label}
              </option>
            ))}
          </select>
        </div>

        {/* Room Number Autocomplete */}

        <div className="relative">
          <label className={labelClass}>
            Room Number{" "}
            <span className="text-rose-500">*</span>
          </label>

          <div className="relative">
            <input
              type="text"
              className={`${fieldClass} pr-10`}
              value={roomSearch}
              onChange={(e) =>
                handleRoomSearch(e.target.value)
              }
              onFocus={() =>
                setShowRoomOptions(true)
              }
              onBlur={() =>
                setShowRoomOptions(false)
              }
              placeholder={
                !form.wardId
                  ? "Select ward first"
                  : roomsLoading
                    ? "Loading rooms..."
                    : "Search room number..."
              }
              disabled={
                !form.wardId ||
                roomsLoading ||
                submitting
              }
              autoComplete="off"
            />

            <div className="pointer-events-none absolute inset-y-0 right-3 flex items-center">
              {roomsLoading ? (
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-emerald-600 border-t-transparent" />
              ) : (
                <span className="text-slate-400">
                  ⌕
                </span>
              )}
            </div>
          </div>

          {/* Autocomplete Dropdown */}

          {showRoomOptions &&
            form.wardId &&
            !submitting && (
              <div className="absolute left-0 right-0 top-full z-30 mt-1 max-h-60 overflow-y-auto rounded-xl border border-slate-200 bg-white py-1 shadow-xl">

                {roomsLoading ? (
                  <p className="px-4 py-3 text-sm text-slate-500">
                    Loading rooms...
                  </p>
                ) : roomsError ? (
                  <p className="px-4 py-3 text-sm text-rose-600">
                    {roomsError}
                  </p>
                ) : filteredRooms.length === 0 ? (
                  <p className="px-4 py-3 text-sm text-slate-500">
                    No matching active rooms found.
                  </p>
                ) : (
                  filteredRooms.map((room) => (
                    <button
                      key={room._id}
                      type="button"
                      onMouseDown={(e) =>
                        e.preventDefault()
                      }
                      onClick={() =>
                        handleRoomSelect(room)
                      }
                      className="flex w-full items-center justify-between px-4 py-3 text-left transition hover:bg-emerald-50"
                    >
                      <div>
                        <p className="text-sm font-semibold text-slate-800">
                          {room.roomNumber}
                        </p>

                        <p className="mt-0.5 text-xs text-slate-500">
                          {room.roomType} · Floor{" "}
                          {room.floor}
                        </p>
                      </div>

                      {form.roomId === room._id && (
                        <span className="text-sm font-semibold text-emerald-600">
                          ✓
                        </span>
                      )}
                    </button>
                  ))
                )}
              </div>
            )}

          {roomsError && (
            <p className="mt-1 text-xs text-rose-600">
              {roomsError}
            </p>
          )}

          {!form.wardId && (
            <p className="mt-1 text-xs text-slate-500">
              Select a ward to view its rooms.
            </p>
          )}

          {form.wardId &&
            !roomsLoading &&
            !roomsError &&
            rooms.length === 0 && (
              <p className="mt-1 text-xs text-slate-500">
                No active rooms available in this ward.
              </p>
            )}

          {form.roomId && (
            <p className="mt-1 text-xs text-emerald-600">
              Selected Room ID: {form.roomId}
            </p>
          )}
        </div>

        {/* Floor */}

        <div>
          <label className={labelClass}>
            Floor <span className="text-rose-500">*</span>
          </label>

          <input
            type="text"
            className={fieldClass}
            value={form.floor}
            onChange={(e) =>
              change("floor", e.target.value)
            }
            placeholder="First Floor"
            disabled={submitting}
            required
          />
        </div>

        {/* Daily Charge */}

        <div>
          <label className={labelClass}>
            Daily Charge (₹)
          </label>

          <input
            type="number"
            min="0"
            step="0.01"
            className={fieldClass}
            value={form.dailyCharge ?? 0}
            onChange={(e) =>
              change(
                "dailyCharge",
                e.target.value === ""
                  ? 0
                  : Number(e.target.value)
              )
            }
            disabled={submitting}
          />
        </div>

        {/* Status */}

        <div>
          <label className={labelClass}>
            Status
          </label>

          <select
            className={fieldClass}
            value={form.status || "AVAILABLE"}
            onChange={(e) =>
              change(
                "status",
                e.target.value as BedStatus
              )
            }
            disabled={submitting || isOccupied}
          >
            {isOccupied && (
              <option value="OCCUPIED">
                Occupied
              </option>
            )}

            {editableStatuses.map((status) => (
              <option
                key={status.value}
                value={status.value}
              >
                {status.label}
              </option>
            ))}
          </select>

          {isOccupied && (
            <p className="mt-1 text-xs text-amber-600">
              Occupied status is managed through IPD admission.
            </p>
          )}
        </div>

        {/* Notes */}

        <div className="sm:col-span-2">
          <label className={labelClass}>
            Notes
          </label>

          <textarea
            rows={3}
            className={fieldClass}
            value={form.notes || ""}
            onChange={(e) =>
              change("notes", e.target.value)
            }
            placeholder="Additional bed information..."
            disabled={submitting}
          />
        </div>
      </div>

      {/* Footer Buttons */}

      <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">

        <button
          type="button"
          onClick={onCancel}
          disabled={submitting}
          className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
        >
          Cancel
        </button>

        <button
          type="submit"
          disabled={
            submitting ||
            wardsLoading ||
            wards.length === 0 ||
            roomsLoading
          }
          className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting
            ? "Saving..."
            : initialData
              ? "Update Bed"
              : "Create Bed"}
        </button>

      </div>
    </form>
  );
}
