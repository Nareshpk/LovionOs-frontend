
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

import BedForm from "@/components/hospital/bedForm";

import {
  getBeds,
  createBed,
  updateBed,
  deleteBed,
} from "@/lib/hospital-bed-api";

import type {
  HospitalBed,
  BedPayload,
  BedType,
  BedStatus,
} from "@/lib/hospital-bed-api";

import { getWards } from "@/lib/hospital-ward-api";

// --------------------------------------------------
// Constants
// --------------------------------------------------

const typeLabels: Record<BedType, string> = {
  GENERAL: "General",
  PRIVATE: "Private",
  SEMI_PRIVATE: "Semi Private",
  ICU: "ICU",
  NICU: "NICU",
  PICU: "PICU",
  EMERGENCY: "Emergency",
  MATERNITY: "Maternity",
  ISOLATION: "Isolation",
  SPECIALITY: "Speciality",
};

const statusLabels: Record<BedStatus, string> = {
  AVAILABLE: "Available",
  OCCUPIED: "Occupied",
  RESERVED: "Reserved",
  MAINTENANCE: "Maintenance",
};

const statusStyles: Record<BedStatus, string> = {
  AVAILABLE: "bg-emerald-50 text-emerald-700",
  OCCUPIED: "bg-rose-50 text-rose-700",
  RESERVED: "bg-amber-50 text-amber-700",
  MAINTENANCE: "bg-slate-100 text-slate-600",
};

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-700 outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10";

// --------------------------------------------------
// Types
// --------------------------------------------------

type ModalType = "create" | "edit" | "details" | null;

interface WardOption {
  _id: string;
  wardName: string;
  wardCode: string;
}

// --------------------------------------------------
// Helpers
// --------------------------------------------------

function getId(value: unknown): string {
  if (!value) return "";

  if (typeof value === "string") {
    return value;
  }

  if (typeof value === "object") {
    const item = value as { _id?: string; id?: string };
    return String(item._id || item.id || "");
  }

  return "";
}

function wardName(value: HospitalBed["wardId"]): string {
  if (value && typeof value === "object") {
    return `${value.wardName || "Ward"} (${value.wardCode || "—"})`;
  }

  return value ? String(value) : "Ward not populated";
}

/**
 * Supports both:
 * 1. Populated roomId: { _id, roomNumber, roomType, floor }
 * 2. Legacy roomNumber: "101"
 */
function getBedRoomNumber(bed: HospitalBed): string {
  const roomId = bed.roomId as any;

  if (roomId && typeof roomId === "object") {
    return (
      roomId.roomNumber ||
      bed.roomNumber ||
      "—"
    );
  }

  return bed.roomNumber || "—";
}

function getBedRoomId(bed: HospitalBed): string {
  return getId(bed.roomId);
}

function getBedRoomType(bed: HospitalBed): string {
  const roomId = bed.roomId as any;

  if (roomId && typeof roomId === "object") {
    return roomId.roomType || "—";
  }

  return "—";
}

function getErrorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : "Something went wrong. Please try again.";
}

// --------------------------------------------------
// Main Component
// --------------------------------------------------

export default function HospitalBedsPage() {
  // Data
  const [beds, setBeds] = useState<HospitalBed[]>([]);
  const [loading, setLoading] = useState(true);

  // Messages
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  // Filters
  const [search, setSearch] = useState("");
  const [wardId, setWardId] = useState("");
  const [bedType, setBedType] = useState<BedType | "">("");
  const [status, setStatus] = useState<BedStatus | "">("");

  // Pagination
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  // Modal
  const [modal, setModal] = useState<ModalType>(null);
  const [selected, setSelected] = useState<HospitalBed | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // ------------------------------------------------
  // Load Beds
  // ------------------------------------------------

  const load = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const result = await getBeds({
        page,
        limit: 10,
        search: search.trim(),
        wardId,
        bedType,
        status,
      });

      const bedList = Array.isArray(result.beds)
        ? result.beds
        : [];

      setBeds(bedList);

      setTotal(
        result.pagination?.total ?? bedList.length
      );

      setTotalPages(
        Math.max(1, result.pagination?.totalPages ?? 1)
      );
    } catch (err) {
      setBeds([]);
      setTotal(0);
      setTotalPages(1);
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [page, search, wardId, bedType, status]);

  useEffect(() => {
    void load();
  }, [load]);

  // ------------------------------------------------
  // Statistics
  // ------------------------------------------------

  const stats = useMemo(() => {
    return {
      available: beds.filter(
        (bed) => bed.status === "AVAILABLE"
      ).length,

      occupied: beds.filter(
        (bed) => bed.status === "OCCUPIED"
      ).length,

      reserved: beds.filter(
        (bed) => bed.status === "RESERVED"
      ).length,

      maintenance: beds.filter(
        (bed) => bed.status === "MAINTENANCE"
      ).length,
    };
  }, [beds]);

  // ------------------------------------------------
  // Modal Helpers
  // ------------------------------------------------

  function openModal(
    kind: ModalType,
    bed?: HospitalBed
  ) {
    setSelected(bed || null);
    setModal(kind);
    setError("");
    setNotice("");
  }

  function closeModal() {
    if (submitting) return;

    setModal(null);
    setSelected(null);
    setError("");
  }

  // ------------------------------------------------
  // Create / Update Bed
  // ------------------------------------------------

  async function saveBed(payload: BedPayload) {
    if (submitting) return;

    setSubmitting(true);
    setError("");
    setNotice("");

    try {
      // Validate Room ID before sending
      if (!payload.roomId) {
        throw new Error("Please select a valid room.");
      }

      if (modal === "edit" && selected) {
        await updateBed(selected._id, payload);

        setNotice("Bed updated successfully.");
      } else {
        await createBed(payload);

        setNotice("Bed created successfully.");
      }

      setModal(null);
      setSelected(null);

      await load();
    } catch (err) {
      throw err;
    } finally {
      setSubmitting(false);
    }
  }

  // ------------------------------------------------
  // Delete Bed
  // ------------------------------------------------

  async function removeBed(bed: HospitalBed) {
    setError("");
    setNotice("");

    if (bed.status === "OCCUPIED") {
      setError(
        "Occupied beds cannot be deleted. Discharge or transfer the patient first."
      );
      return;
    }

    if (bed.status === "RESERVED") {
      setError("Reserved beds cannot be deleted.");
      return;
    }

    const confirmed = window.confirm(
      `Delete bed "${bed.bedNumber}"? This action cannot be undone.`
    );

    if (!confirmed) return;

    try {
      await deleteBed(bed._id);

      setNotice("Bed deleted successfully.");

      if (beds.length === 1 && page > 1) {
        setPage((current) => current - 1);
      } else {
        await load();
      }
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  // ------------------------------------------------
  // Reset Filters
  // ------------------------------------------------

  function resetFilters() {
    setSearch("");
    setWardId("");
    setBedType("");
    setStatus("");
    setPage(1);
  }

  // ------------------------------------------------
  // Render
  // ------------------------------------------------

  return (
    <div className="min-h-screen space-y-6 bg-slate-50/70 p-4 sm:p-6 lg:p-8">

      {/* Header */}

      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="mb-1 flex items-center gap-2 text-sm font-medium text-emerald-700">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            Hospital Management
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Beds
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Manage bed records, ward mapping and bed availability status.
          </p>
        </div>

        <button
          type="button"
          onClick={() => openModal("create")}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700"
        >
          <span className="text-lg leading-none">＋</span>
          Add New Bed
        </button>
      </div>

      {/* Success Message */}

      {notice && (
        <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          <span>{notice}</span>

          <button
            type="button"
            onClick={() => setNotice("")}
            aria-label="Dismiss"
            className="text-lg"
          >
            ×
          </button>
        </div>
      )}

      {/* Error Message */}

      {error && (
        <div className="flex items-center justify-between rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          <span>{error}</span>

          <button
            type="button"
            onClick={() => setError("")}
            aria-label="Dismiss"
            className="text-lg"
          >
            ×
          </button>
        </div>
      )}

      {/* Statistics */}

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {[
          {
            label: "Available",
            value: stats.available,
            icon: "✓",
            tone: "text-emerald-700 bg-emerald-50",
          },
          {
            label: "Occupied",
            value: stats.occupied,
            icon: "●",
            tone: "text-rose-700 bg-rose-50",
          },
          {
            label: "Reserved",
            value: stats.reserved,
            icon: "◷",
            tone: "text-amber-700 bg-amber-50",
          },
          {
            label: "Maintenance",
            value: stats.maintenance,
            icon: "⚙",
            tone: "text-slate-600 bg-slate-100",
          },
        ].map((item) => (
          <div
            key={item.label}
            className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:p-5"
          >
            <div className="flex items-start justify-between">
              <p className="text-sm font-medium text-slate-500">
                {item.label}
              </p>

              <span
                className={`flex h-9 w-9 items-center justify-center rounded-xl text-lg ${item.tone}`}
              >
                {item.icon}
              </span>
            </div>

            <p className="mt-3 text-2xl font-bold tabular-nums text-slate-900">
              {item.value}
            </p>

            <p className="mt-1 text-xs text-slate-400">
              On this page
            </p>
          </div>
        ))}
      </div>

      {/* Bed Directory */}

      <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">

        {/* Filters */}

        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:p-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-semibold text-slate-900">
                Bed Directory
              </h2>

              <p className="mt-1 text-xs text-slate-500">
                {total} records found
              </p>
            </div>

            {(search || wardId || bedType || status) && (
              <button
                type="button"
                onClick={resetFilters}
                className="text-xs font-semibold text-emerald-700 hover:text-emerald-800"
              >
                Clear filters
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-4">

            <input
              className={inputClass}
              placeholder="Search bed number or code..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />

            <WardFilter
              value={wardId}
              onChange={(value) => {
                setWardId(value);
                setPage(1);
              }}
            />

            <select
              className={inputClass}
              value={bedType}
              onChange={(e) => {
                setBedType(e.target.value as BedType | "");
                setPage(1);
              }}
            >
              <option value="">All bed types</option>

              {Object.entries(typeLabels).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>

            <select
              className={inputClass}
              value={status}
              onChange={(e) => {
                setStatus(e.target.value as BedStatus | "");
                setPage(1);
              }}
            >
              <option value="">All statuses</option>

              {Object.entries(statusLabels).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Table */}

        <div className="overflow-x-auto">
          <table className="w-full min-w-[1000px] text-left text-sm">

            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-3.5 font-semibold">Bed</th>
                <th className="px-5 py-3.5 font-semibold">Ward</th>
                <th className="px-5 py-3.5 font-semibold">Type</th>
                <th className="px-5 py-3.5 font-semibold">Room / Floor</th>
                <th className="px-5 py-3.5 font-semibold">Daily Charge</th>
                <th className="px-5 py-3.5 font-semibold">Status</th>
                <th className="px-5 py-3.5 text-right font-semibold">Actions</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">

              {loading ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-5 py-14 text-center text-slate-500"
                  >
                    Loading beds...
                  </td>
                </tr>
              ) : beds.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-5 py-14 text-center"
                  >
                    <div className="text-3xl">▤</div>

                    <p className="mt-2 font-medium text-slate-700">
                      No beds found
                    </p>

                    <p className="mt-1 text-xs text-slate-400">
                      Add a bed or change your filters.
                    </p>
                  </td>
                </tr>
              ) : (
                beds.map((bed) => (
                  <tr
                    key={bed._id}
                    className="transition hover:bg-slate-50/70"
                  >
                    <td className="px-5 py-4">
                      <div className="font-semibold text-slate-800">
                        {bed.bedNumber}
                      </div>

                      <div className="mt-1 text-xs text-slate-400">
                        {bed.bedCode}
                      </div>
                    </td>

                    <td className="px-5 py-4 text-slate-600">
                      {wardName(bed.wardId)}
                    </td>

                    <td className="px-5 py-4">
                      <span className="rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-medium text-slate-600">
                        {typeLabels[bed.bedType] || bed.bedType}
                      </span>
                    </td>

                    {/* Room ID / Room Number */}

                    <td className="px-5 py-4">
                      <div className="font-medium text-slate-700">
                        {getBedRoomNumber(bed)}
                      </div>

                      <div className="mt-1 text-xs text-slate-400">
                        {getBedRoomType(bed) !== "—"
                          ? `${getBedRoomType(bed)} · `
                          : ""}
                        Floor {bed.floor || "—"}
                      </div>
                    </td>

                    <td className="px-5 py-4 font-semibold tabular-nums text-slate-800">
                      ₹
                      {Number(bed.dailyCharge || 0).toLocaleString("en-IN")}
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${statusStyles[bed.status]
                          }`}
                      >
                        {statusLabels[bed.status] || bed.status}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-2">

                        <button
                          type="button"
                          onClick={() => openModal("details", bed)}
                          className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                        >
                          View
                        </button>

                        <button
                          type="button"
                          onClick={() => openModal("edit", bed)}
                          className="rounded-lg border border-emerald-200 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-50"
                        >
                          Edit
                        </button>

                        <button
                          type="button"
                          disabled={
                            bed.status === "OCCUPIED" ||
                            bed.status === "RESERVED"
                          }
                          onClick={() => void removeBed(bed)}
                          className="rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          Delete
                        </button>

                      </div>
                    </td>
                  </tr>
                ))
              )}

            </tbody>
          </table>
        </div>

        {/* Pagination */}

        <div className="flex flex-col gap-3 border-t border-slate-100 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">

          <p className="text-xs text-slate-500">
            Page {page} of {totalPages} · {total} total beds
          </p>

          <div className="flex gap-2">
            <button
              type="button"
              disabled={page <= 1 || loading}
              onClick={() => setPage((current) => current - 1)}
              className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 disabled:opacity-40"
            >
              Previous
            </button>

            <button
              type="button"
              disabled={page >= totalPages || loading}
              onClick={() => setPage((current) => current + 1)}
              className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      </section>

      {/* Modal */}

      {modal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-3 backdrop-blur-[2px]"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) {
              closeModal();
            }
          }}
        >
          <div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white shadow-2xl">

            {/* Modal Header */}

            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white px-5 py-4 sm:px-6">
              <div>
                <h3 className="font-semibold text-slate-900">
                  {modal === "create"
                    ? "Create New Bed"
                    : modal === "edit"
                      ? "Edit Bed"
                      : "Bed Details"}
                </h3>

                <p className="mt-1 text-xs text-slate-500">
                  {modal === "details"
                    ? "Bed information"
                    : "Enter the bed information below."}
                </p>
              </div>

              <button
                type="button"
                onClick={closeModal}
                disabled={submitting}
                className="rounded-lg p-2 text-xl text-slate-400 hover:bg-slate-100 disabled:opacity-40"
                aria-label="Close"
              >
                ×
              </button>
            </div>

            {/* Modal Content */}

            <div className="p-5 sm:p-6">

              {modal === "details" && selected ? (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">

                  {[
                    ["Bed Number", selected.bedNumber],
                    ["Bed Code", selected.bedCode],
                    ["Ward", wardName(selected.wardId)],
                    [
                      "Bed Type",
                      typeLabels[selected.bedType] || selected.bedType,
                    ],
                    ["Room Number", getBedRoomNumber(selected)],
                    ["Room ID", getBedRoomId(selected) || "Not linked"],
                    ["Room Type", getBedRoomType(selected)],
                    ["Floor", selected.floor || "—"],
                    [
                      "Daily Charge",
                      `₹${Number(selected.dailyCharge || 0).toLocaleString("en-IN")}`,
                    ],
                    [
                      "Status",
                      statusLabels[selected.status] || selected.status,
                    ],
                    ["Notes", selected.notes || "—"],
                  ].map(([label, value]) => (
                    <div
                      key={label}
                      className="rounded-xl bg-slate-50 p-4"
                    >
                      <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                        {label}
                      </p>

                      <p className="mt-1 break-all text-sm font-semibold text-slate-800">
                        {value}
                      </p>
                    </div>
                  ))}

                  <div className="flex justify-end sm:col-span-2">
                    <button
                      type="button"
                      onClick={closeModal}
                      className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
                    >
                      Close
                    </button>
                  </div>
                </div>
              ) : (
                <BedForm
                  initialData={
                    modal === "edit" ? selected : null
                  }
                  onSubmit={saveBed}
                  onCancel={closeModal}
                  submitting={submitting}
                />
              )}

            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// --------------------------------------------------
// Ward Filter
// --------------------------------------------------

function WardFilter({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  const [wards, setWards] = useState<WardOption[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    async function loadWards() {
      try {
        const result = await getWards({
          page: 1,
          limit: 100,
          status: "ACTIVE",
        });

        if (active) {
          setWards(result.wards || []);
        }
      } catch {
        if (active) {
          setWards([]);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void loadWards();

    return () => {
      active = false;
    };
  }, []);

  return (
    <select
      className={inputClass}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      disabled={loading}
    >
      <option value="">
        {loading ? "Loading wards..." : "All wards"}
      </option>

      {wards.map((ward) => (
        <option key={ward._id} value={ward._id}>
          {ward.wardName} ({ward.wardCode})
        </option>
      ))}
    </select>
  );
}
