
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";

import {
  deletePrescription,
  getPrescriptions,
  Prescription,
} from "@/lib/hospital-prescription-api";

// =====================================================
// STATUS STYLES
// =====================================================

const statusClass: Record<string, string> = {
  DRAFT: "bg-slate-100 text-slate-700",
  ACTIVE: "bg-emerald-50 text-emerald-700",
  COMPLETED: "bg-blue-50 text-blue-700",
  CANCELLED: "bg-rose-50 text-rose-700",
};

// =====================================================
// HELPERS
// =====================================================

const getPatientName = (patient: any): string => {
  if (!patient) return "—";

  return (
    [patient.firstName, patient.lastName]
      .filter(Boolean)
      .join(" ") ||
    patient.name ||
    patient.patientName ||
    "—"
  );
};

const getDoctorName = (doctor: any): string => {
  if (!doctor) return "—";

  const name = [doctor.firstName, doctor.lastName]
    .filter(Boolean)
    .join(" ");

  if (name) {
    return name.toLowerCase().startsWith("dr.")
      ? name
      : `Dr. ${name}`;
  }

  return doctor.name || doctor.doctorName || "—";
};

const formatDate = (date?: string) => {
  if (!date) return "—";

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) return "—";

  return parsed.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

// =====================================================
// MAIN PAGE
// =====================================================

export default function PrescriptionsPage() {
  const [items, setItems] = useState<Prescription[]>([]);

  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalRecords, setTotalRecords] = useState(0);

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [deletingId, setDeletingId] = useState<string | null>(null);

  // ===================================================
  // LOAD PRESCRIPTIONS
  // ===================================================

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const result = await getPrescriptions({
        page,
        limit: 10,
        search: search.trim(),
        status,
      });

      setItems(result.data || []);

      // API response uses pagination.total
      setTotalRecords(result.pagination?.total ?? 0);

      setTotalPages(
        Math.max(1, result.pagination?.totalPages ?? 1)
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load prescriptions"
      );
    } finally {
      setLoading(false);
    }
  }, [page, search, status]);

  useEffect(() => {
    load();
  }, [load]);

  // ===================================================
  // DELETE PRESCRIPTION
  // ===================================================

  const remove = async (id: string) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this prescription?"
    );

    if (!confirmed) return;

    try {
      setDeletingId(id);
      setError("");

      await deletePrescription(id);

      // Reload list after deletion
      await load();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to delete prescription"
      );
    } finally {
      setDeletingId(null);
    }
  };

  // ===================================================
  // RENDER
  // ===================================================

  return (
    <main className="space-y-6 p-4 md:p-6">

      {/* ===============================================
          HEADER
      =============================================== */}

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-emerald-700">
            Hospital / Clinical Management
          </p>

          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
            Prescriptions
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Create and manage patient prescriptions.
          </p>
        </div>

        <Link
          href="/dashboard/hospital/prescriptions/create"
          className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700"
        >
          + New prescription
        </Link>
      </div>

      {/* ===============================================
          SUMMARY CARDS
      =============================================== */}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-medium text-slate-500">
            Total prescriptions
          </p>

          <p className="mt-2 text-2xl font-bold text-slate-900">
            {totalRecords}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-medium text-slate-500">
            On this page
          </p>

          <p className="mt-2 text-2xl font-bold text-slate-900">
            {items.length}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-medium text-slate-500">
            Current page
          </p>

          <p className="mt-2 text-2xl font-bold text-slate-900">
            {page}
            <span className="text-sm font-medium text-slate-400">
              {" "}/ {totalPages}
            </span>
          </p>
        </div>

      </div>

      {/* ===============================================
          PRESCRIPTION TABLE
      =============================================== */}

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

        {/* SEARCH AND FILTER */}

        <div className="flex flex-col gap-3 border-b border-slate-200 p-4 md:flex-row">

          <input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search prescription number..."
            className="min-w-0 flex-1 rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10"
          />

          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-emerald-500"
          >
            <option value="">All statuses</option>
            <option value="DRAFT">Draft</option>
            <option value="ACTIVE">Active</option>
            <option value="COMPLETED">Completed</option>
            <option value="CANCELLED">Cancelled</option>
          </select>

          <button
            type="button"
            onClick={load}
            disabled={loading}
            className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
          >
            {loading ? "Loading..." : "Refresh"}
          </button>

        </div>

        {/* ERROR */}

        {error && (
          <div className="m-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {error}
          </div>
        )}

        {/* LOADING */}

        {loading ? (
          <div className="p-12 text-center">
            <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-emerald-100 border-t-emerald-600" />

            <p className="mt-3 text-sm text-slate-500">
              Loading prescriptions...
            </p>
          </div>

        ) : items.length === 0 ? (

          /* EMPTY STATE */

          <div className="p-12 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-2xl">
              Rx
            </div>

            <p className="mt-4 font-semibold text-slate-800">
              No prescriptions found
            </p>

            <p className="mt-1 text-sm text-slate-500">
              Create a prescription to get started.
            </p>

            <Link
              href="/dashboard/hospital/prescriptions/create"
              className="mt-4 inline-flex rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
            >
              Create Prescription
            </Link>
          </div>

        ) : (

          /* DATA TABLE */

          <div className="overflow-x-auto">

            <table className="w-full min-w-[950px] text-left text-sm">

              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3">Prescription</th>
                  <th className="px-5 py-3">Patient</th>
                  <th className="px-5 py-3">Doctor</th>
                  <th className="px-5 py-3">Medicines</th>
                  <th className="px-5 py-3">Date</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">

                {items.map((item) => {
                  const patient = item.patientId as any;
                  const doctor = item.doctorId as any;

                  const medicineNames =
                    item.medicines?.map(
                      (medicine) => medicine.medicineName
                    ) || [];

                  return (
                    <tr
                      key={item._id}
                      className="transition hover:bg-slate-50/70"
                    >

                      {/* PRESCRIPTION NUMBER */}

                      <td className="px-5 py-4">
                        <p className="font-semibold text-slate-900">
                          {item.prescriptionNumber || "—"}
                        </p>

                        <p className="mt-1 text-xs text-slate-400">
                          ID: {item._id.slice(-8)}
                        </p>
                      </td>

                      {/* PATIENT */}

                      <td className="px-5 py-4">
                        <p className="font-medium text-slate-800">
                          {getPatientName(patient)}
                        </p>

                        <p className="mt-1 text-xs text-slate-500">
                          {patient?.uhid || ""}
                        </p>

                        {patient?.phone && (
                          <p className="mt-1 text-xs text-slate-400">
                            {patient.phone}
                          </p>
                        )}
                      </td>

                      {/* DOCTOR */}

                      <td className="px-5 py-4">
                        <p className="font-medium text-slate-800">
                          {getDoctorName(doctor)}
                        </p>

                        <p className="mt-1 text-xs text-slate-500">
                          {doctor?.specialization || ""}
                        </p>
                      </td>

                      {/* MEDICINES */}

                      <td className="px-5 py-4">
                        <p className="font-medium text-slate-800">
                          {medicineNames.length} item(s)
                        </p>

                        <p
                          className="mt-1 max-w-[180px] truncate text-xs text-slate-500"
                          title={medicineNames.join(", ")}
                        >
                          {medicineNames.join(", ") || "—"}
                        </p>
                      </td>

                      {/* DATE */}

                      <td className="whitespace-nowrap px-5 py-4 text-slate-600">
                        {formatDate(item.prescriptionDate)}
                      </td>

                      {/* STATUS */}

                      <td className="px-5 py-4">
                        <span
                          className={`rounded-full px-2.5 py-1 text-xs font-semibold ${statusClass[item.status] ||
                            statusClass.DRAFT
                            }`}
                        >
                          {item.status}
                        </span>
                      </td>

                      {/* ACTIONS */}

                      <td className="px-5 py-4">
                        <div className="flex justify-end gap-3">

                          <Link
                            className="font-semibold text-emerald-700 hover:text-emerald-800"
                            href={`/dashboard/hospital/prescriptions/${item._id}`}
                          >
                            View
                          </Link>

                          {item.status !== "COMPLETED" &&
                            item.status !== "CANCELLED" && (
                              <Link
                                className="font-semibold text-slate-600 hover:text-slate-900"
                                href={`/dashboard/hospital/prescriptions/${item._id}?edit=true`}
                              >
                                Edit
                              </Link>
                            )}

                          {item.status !== "COMPLETED" && (
                            <button
                              type="button"
                              disabled={deletingId === item._id}
                              onClick={() => remove(item._id)}
                              className="font-semibold text-rose-600 hover:text-rose-700 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              {deletingId === item._id
                                ? "Deleting..."
                                : "Delete"}
                            </button>
                          )}

                        </div>
                      </td>

                    </tr>
                  );
                })}

              </tbody>
            </table>

          </div>
        )}

        {/* =============================================
            PAGINATION
        ============================================= */}

        <div className="flex items-center justify-between border-t border-slate-200 px-4 py-3">

          <p className="text-xs text-slate-500">
            Showing {items.length} of {totalRecords} prescriptions
          </p>

          <div className="flex items-center gap-2">

            <button
              type="button"
              disabled={page <= 1 || loading}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Previous
            </button>

            <span className="px-2 text-xs font-medium text-slate-600">
              {page} / {totalPages}
            </span>

            <button
              type="button"
              disabled={page >= totalPages || loading}
              onClick={() =>
                setPage((p) => Math.min(totalPages, p + 1))
              }
              className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Next
            </button>

          </div>
        </div>

      </section>
    </main>
  );
}
