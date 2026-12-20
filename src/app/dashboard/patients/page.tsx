
"use client";

import { useCallback, useEffect, useState } from "react";
import PatientForm from "@/components/hospital/patientForm";

import {
  createPatient,
  deactivatePatient,
  getPatients,
  updatePatient,
  type Patient,
  type PatientInput,
  type PatientStatus,
  type PatientGender,
} from "@/lib/hospital-patient-api";

// --------------------------------------------------
// Constants
// --------------------------------------------------

const PAGE_SIZE = 10;

const statusStyles: Record<PatientStatus, string> = {
  ACTIVE: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  INACTIVE: "bg-slate-100 text-slate-600 ring-slate-500/20",
  DECEASED: "bg-rose-50 text-rose-700 ring-rose-600/20",
};

const bloodLabels: Record<string, string> = {
  A_POSITIVE: "A+",
  A_NEGATIVE: "A-",
  B_POSITIVE: "B+",
  B_NEGATIVE: "B-",
  AB_POSITIVE: "AB+",
  AB_NEGATIVE: "AB-",
  O_POSITIVE: "O+",
  O_NEGATIVE: "O-",
  UNKNOWN: "—",
};

// --------------------------------------------------
// Main Page
// --------------------------------------------------

export default function PatientsPage() {
  const [patients, setPatients] = useState<Patient[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<PatientStatus | "">("");
  const [gender, setGender] = useState<PatientGender | "">("");

  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  const [formOpen, setFormOpen] = useState(false);
  const [selected, setSelected] = useState<Patient | null>(null);
  const [viewPatient, setViewPatient] = useState<Patient | null>(null);

  const [actionId, setActionId] = useState("");

  // --------------------------------------------------
  // Load Patients
  // --------------------------------------------------

  const loadPatients = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await getPatients({
        page,
        limit: PAGE_SIZE,
        search: search.trim(),
        status: status || undefined,
        gender: gender || undefined,
      });

      setPatients(response.patients || []);

      setTotal(response.pagination?.total || 0);

      setTotalPages(
        Math.max(1, response.pagination?.totalPages || 1)
      );
    } catch (err) {
      setPatients([]);
      setTotal(0);
      setTotalPages(1);

      setError(
        err instanceof Error
          ? err.message
          : "Unable to load patients."
      );
    } finally {
      setLoading(false);
    }
  }, [page, search, status, gender]);

  useEffect(() => {
    void loadPatients();
  }, [loadPatients]);

  // --------------------------------------------------
  // Create / Update Patient
  // --------------------------------------------------

  async function handleSave(data: PatientInput) {
    setError("");
    setNotice("");

    if (selected) {
      await updatePatient(selected._id, data);
      setNotice("Patient details updated successfully.");
    } else {
      await createPatient(data);
      setNotice("Patient registered successfully.");
    }

    setFormOpen(false);
    setSelected(null);

    // After saving, return to first page
    if (page !== 1) {
      setPage(1);
    } else {
      await loadPatients();
    }
  }

  // --------------------------------------------------
  // Open Create Form
  // --------------------------------------------------

  function openCreate() {
    setSelected(null);
    setError("");
    setFormOpen(true);
  }

  // --------------------------------------------------
  // Open Edit Form
  // --------------------------------------------------

  function openEdit(patient: Patient) {
    setSelected(patient);
    setError("");
    setFormOpen(true);
  }

  // --------------------------------------------------
  // Close Form
  // --------------------------------------------------

  function closeForm() {
    if (formOpen) {
      setFormOpen(false);
      setSelected(null);
    }
  }

  // --------------------------------------------------
  // Deactivate Patient
  // --------------------------------------------------

  async function handleDeactivate(patient: Patient) {
    const confirmed = window.confirm(
      `Are you sure you want to deactivate ${patient.firstName} ${patient.lastName}?`
    );

    if (!confirmed) return;

    setActionId(patient._id);
    setError("");
    setNotice("");

    try {
      await deactivatePatient(patient._id);

      setNotice("Patient deactivated successfully.");

      await loadPatients();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to deactivate patient."
      );
    } finally {
      setActionId("");
    }
  }

  // --------------------------------------------------
  // Search / Filters
  // --------------------------------------------------

  function handleSearch(value: string) {
    setPage(1);
    setSearch(value);
  }

  function handleStatusFilter(value: string) {
    setPage(1);
    setStatus(value as PatientStatus | "");
  }

  function handleGenderFilter(value: string) {
    setPage(1);
    setGender(value as PatientGender | "");
  }

  // --------------------------------------------------
  // Statistics
  // --------------------------------------------------

  const activeCount = patients.filter(
    (patient) => patient.status === "ACTIVE"
  ).length;

  const inactiveCount = patients.filter(
    (patient) => patient.status === "INACTIVE"
  ).length;

  const deceasedCount = patients.filter(
    (patient) => patient.status === "DECEASED"
  ).length;

  // --------------------------------------------------
  // Render
  // --------------------------------------------------

  return (
    <div className="min-h-screen space-y-6 bg-slate-50/70 p-4 sm:p-6 lg:p-8">

      {/* Header */}

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-emerald-600">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            People management
          </div>

          <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Patients
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Register and manage hospital patient profiles.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700"
        >
          <span className="text-lg leading-none">＋</span>
          Register patient
        </button>
      </div>

      {/* Success Message */}

      {notice && (
        <div
          role="status"
          className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
        >
          <span>{notice}</span>

          <button
            type="button"
            onClick={() => setNotice("")}
            aria-label="Dismiss message"
          >
            ✕
          </button>
        </div>
      )}

      {/* Error Message */}

      {error && (
        <div
          role="alert"
          className="flex items-center justify-between rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
        >
          <span>{error}</span>

          <button
            type="button"
            onClick={() => setError("")}
            aria-label="Dismiss error"
          >
            ✕
          </button>
        </div>
      )}

      {/* Statistics */}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total patients"
          value={total.toLocaleString()}
          helper="Matching current filters"
          icon="♙"
        />

        <StatCard
          label="Active on this page"
          value={activeCount.toString()}
          helper="Currently active"
          icon="✓"
        />

        <StatCard
          label="Inactive on this page"
          value={inactiveCount.toString()}
          helper={`${deceasedCount} deceased on this page`}
          icon="—"
        />

        <StatCard
          label="Current page"
          value={`${page} / ${totalPages}`}
          helper="Patient directory"
          icon="▤"
        />
      </div>

      {/* Patient Directory */}

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

        {/* Search and Filters */}

        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="font-bold text-slate-900">
              Patient directory
            </h2>

            <p className="mt-1 text-xs text-slate-500">
              Search by UHID, name, phone or email.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 lg:w-auto lg:min-w-[620px]">

            {/* Search */}

            <div className="relative">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
                ⌕
              </span>

              <input
                type="search"
                value={search}
                onChange={(e) => handleSearch(e.target.value)}
                placeholder="Search patients..."
                className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-sm outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10"
              />
            </div>

            {/* Status Filter */}

            <select
              value={status}
              onChange={(e) => handleStatusFilter(e.target.value)}
              className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm text-slate-600 outline-none focus:border-emerald-500"
            >
              <option value="">All statuses</option>
              <option value="ACTIVE">Active</option>
              <option value="INACTIVE">Inactive</option>
              <option value="DECEASED">Deceased</option>
            </select>

            {/* Gender Filter */}

            <select
              value={gender}
              onChange={(e) => handleGenderFilter(e.target.value)}
              className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm text-slate-600 outline-none focus:border-emerald-500"
            >
              <option value="">All genders</option>
              <option value="MALE">Male</option>
              <option value="FEMALE">Female</option>
              <option value="OTHER">Other</option>
            </select>
          </div>
        </div>

        {/* Table */}

        <div className="overflow-x-auto">
          <table className="w-full min-w-[850px] text-left">

            <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-5 py-3 font-semibold">Patient</th>
                <th className="px-5 py-3 font-semibold">UHID</th>
                <th className="px-5 py-3 font-semibold">Contact</th>
                <th className="px-5 py-3 font-semibold">Gender / Age</th>
                <th className="px-5 py-3 font-semibold">Blood group</th>
                <th className="px-5 py-3 font-semibold">Status</th>
                <th className="px-5 py-3 text-right font-semibold">Actions</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">

              {/* Loading */}

              {loading ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-5 py-14 text-center text-sm text-slate-500"
                  >
                    <div className="flex items-center justify-center gap-2">
                      <span className="h-5 w-5 animate-spin rounded-full border-2 border-emerald-500 border-t-transparent" />
                      Loading patients...
                    </div>
                  </td>
                </tr>
              ) : patients.length === 0 ? (

                /* Empty State */

                <tr>
                  <td colSpan={7} className="px-5 py-14 text-center">
                    <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-xl text-emerald-600">
                      ♙
                    </div>

                    <p className="font-semibold text-slate-800">
                      No patients found
                    </p>

                    <p className="mt-1 text-sm text-slate-500">
                      Try changing your search or register a new patient.
                    </p>
                  </td>
                </tr>

              ) : (

                /* Patient Rows */

                patients.map((patient) => (
                  <tr
                    key={patient._id}
                    className="transition hover:bg-slate-50/80"
                  >

                    {/* Patient Name */}

                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-sm font-bold uppercase text-emerald-700">
                          {patient.firstName?.[0] || ""}
                          {patient.lastName?.[0] || ""}
                        </div>

                        <div>
                          <p className="font-semibold text-slate-800">
                            {patient.firstName} {patient.lastName}
                          </p>

                          <p className="mt-0.5 text-xs text-slate-400">
                            {patient.email || "No email provided"}
                          </p>
                        </div>
                      </div>
                    </td>

                    {/* UHID */}

                    <td className="px-5 py-4">
                      <span className="rounded-lg bg-slate-100 px-2.5 py-1.5 font-mono text-xs font-semibold text-slate-700">
                        {patient.uhid}
                      </span>
                    </td>

                    {/* Phone */}

                    <td className="px-5 py-4 text-sm text-slate-600">
                      {patient.phone}
                    </td>

                    {/* Gender / Age */}

                    <td className="px-5 py-4 text-sm text-slate-600">
                      {patient.gender?.toLowerCase()}

                      <p className="mt-0.5 text-xs text-slate-400">
                        {getAge(patient.dateOfBirth)}
                      </p>
                    </td>

                    {/* Blood Group */}

                    <td className="px-5 py-4">
                      <span className="font-semibold text-slate-700">
                        {bloodLabels[patient.bloodGroup || "UNKNOWN"] || "—"}
                      </span>
                    </td>

                    {/* Status */}

                    <td className="px-5 py-4">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${statusStyles[patient.status] ||
                          statusStyles.INACTIVE
                          }`}
                      >
                        {patient.status}
                      </span>
                    </td>

                    {/* Actions */}

                    <td className="px-5 py-4">
                      <div className="flex items-center justify-end gap-1.5">

                        <button
                          type="button"
                          onClick={() => setViewPatient(patient)}
                          className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-100"
                        >
                          View
                        </button>

                        <button
                          type="button"
                          onClick={() => openEdit(patient)}
                          className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-100"
                        >
                          Edit
                        </button>

                        {patient.status === "ACTIVE" && (
                          <button
                            type="button"
                            disabled={actionId === patient._id}
                            onClick={() => void handleDeactivate(patient)}
                            className="rounded-lg border border-rose-100 px-2.5 py-1.5 text-xs font-semibold text-rose-600 transition hover:bg-rose-50 disabled:opacity-50"
                          >
                            {actionId === patient._id
                              ? "..."
                              : "Deactivate"}
                          </button>
                        )}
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
            Showing{" "}
            {patients.length > 0 ? (page - 1) * PAGE_SIZE + 1 : 0}
            {"–"}
            {Math.min(page * PAGE_SIZE, total)}
            {" "}of {total} patients
          </p>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1 || loading}
              onClick={() => setPage((previous) => previous - 1)}
              className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-40"
            >
              Previous
            </button>

            <span className="px-2 text-xs font-medium text-slate-500">
              {page} / {totalPages}
            </span>

            <button
              type="button"
              disabled={page >= totalPages || loading}
              onClick={() => setPage((previous) => previous + 1)}
              className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {/* Create / Edit Form */}

      <PatientForm
        open={formOpen}
        patient={selected}
        onClose={closeForm}
        onSubmit={handleSave}
      />

      {/* Patient Details */}

      {viewPatient && (
        <PatientDetails
          patient={viewPatient}
          onClose={() => setViewPatient(null)}
        />
      )}
    </div>
  );
}

// --------------------------------------------------
// Statistics Card
// --------------------------------------------------

function StatCard({
  label,
  value,
  helper,
  icon,
}: {
  label: string;
  value: string;
  helper: string;
  icon: string;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-semibold text-slate-500">
            {label}
          </p>

          <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
            {value}
          </p>

          <p className="mt-1 text-xs text-slate-400">
            {helper}
          </p>
        </div>

        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-lg font-bold text-emerald-600">
          {icon}
        </div>
      </div>
    </div>
  );
}

// --------------------------------------------------
// Calculate Patient Age
// --------------------------------------------------

function getAge(date?: string | null): string {
  if (!date) return "DOB not provided";

  const birth = new Date(date);

  if (Number.isNaN(birth.getTime())) {
    return "—";
  }

  const now = new Date();

  let age = now.getFullYear() - birth.getFullYear();

  const month = now.getMonth() - birth.getMonth();

  if (
    month < 0 ||
    (month === 0 && now.getDate() < birth.getDate())
  ) {
    age--;
  }

  if (age < 0) return "Invalid DOB";

  return `${age} years`;
}

// --------------------------------------------------
// Patient Details Modal
// --------------------------------------------------

function PatientDetails({
  patient,
  onClose,
}: {
  patient: Patient;
  onClose: () => void;
}) {
  const rows: [string, string][] = [
    ["UHID", patient.uhid],

    [
      "Full name",
      `${patient.firstName} ${patient.lastName}`,
    ],

    ["Gender", patient.gender],

    [
      "Date of birth",
      patient.dateOfBirth
        ? new Date(patient.dateOfBirth).toLocaleDateString()
        : "—",
    ],

    [
      "Blood group",
      bloodLabels[patient.bloodGroup || "UNKNOWN"] || "—",
    ],

    ["Phone", patient.phone],

    ["Alternate phone", patient.alternatePhone || "—"],

    ["Email", patient.email || "—"],

    [
      "Address",
      [
        patient.address,
        patient.city,
        patient.state,
        patient.pincode,
        patient.country,
      ]
        .filter(Boolean)
        .join(", ") || "—",
    ],

    [
      "Emergency contact",
      [
        patient.emergencyContact?.name,
        patient.emergencyContact?.relationship,
        patient.emergencyContact?.phone,
      ]
        .filter(Boolean)
        .join(" · ") || "—",
    ],

    ["Allergies", patient.allergies?.join(", ") || "—"],

    [
      "Medical conditions",
      patient.medicalConditions?.join(", ") || "—",
    ],

    [
      "Current medications",
      patient.currentMedications?.join(", ") || "—",
    ],

    [
      "Insurance",
      [
        patient.insurance?.provider,
        patient.insurance?.policyNumber,
      ]
        .filter(Boolean)
        .join(" · ") || "—",
    ],

    [
      "Insurance valid until",
      patient.insurance?.validUntil
        ? new Date(patient.insurance.validUntil).toLocaleDateString()
        : "—",
    ],

    ["Status", patient.status],
  ];

  return (
    <div
      className="fixed inset-0 z-[65] flex items-center justify-center bg-slate-950/50 p-3 backdrop-blur-sm"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="patient-details-title"
        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl"
      >
        {/* Header */}

        <div className="sticky top-0 flex items-center justify-between border-b border-slate-100 bg-white px-6 py-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-emerald-600">
              Patient profile
            </p>

            <h2
              id="patient-details-title"
              className="mt-1 text-lg font-bold text-slate-900"
            >
              {patient.firstName} {patient.lastName}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100"
            aria-label="Close patient details"
          >
            ✕
          </button>
        </div>

        {/* Patient Information */}

        <div className="grid grid-cols-1 gap-x-8 sm:grid-cols-2">
          {rows.map(([label, value]) => (
            <div
              key={label}
              className="border-b border-slate-100 px-6 py-3"
            >
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                {label}
              </p>

              <p className="mt-1 break-words text-sm font-medium text-slate-800">
                {value}
              </p>
            </div>
          ))}
        </div>

        {/* Footer */}

        <div className="flex justify-end p-5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-700"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
