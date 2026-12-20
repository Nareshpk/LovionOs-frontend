
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clipboard,
  ClipboardCheck,
  Eye,
  FileText,
  Plus,
  Search,
  Stethoscope,
  UserRound,
  Users,
  X,
  Pencil,
  Ban,
  RefreshCw,
} from "lucide-react";

import DoctorForm from "@/components/hospital/doctorForm";

import {
  HospitalDoctor,
  DoctorPayload,
  DoctorStatus,
  DoctorCertificateType,
  getDoctors,
  createDoctor,
  updateDoctor,
  deactivateDoctor,
} from "@/lib/hospital-doctor-api";

import { getDepartments } from "@/lib/hospital-department-api";

// -----------------------------------------------------
// Types
// -----------------------------------------------------

interface DepartmentOption {
  _id: string;
  departmentName: string;
  departmentCode: string;
}

interface DoctorUploadOptions {
  profileImage?: File | null;
  certificates?: {
    certificateName: string;
    certificateType: DoctorCertificateType;
    file: File;
  }[];
}

interface DoctorCredentials {
  username: string;
  password: string;
  userId: string;
}

interface CreateDoctorResult {
  success: boolean;
  message: string;
  doctor: HospitalDoctor;
  credentials: DoctorCredentials;
}

// -----------------------------------------------------
// Backend URL
// -----------------------------------------------------

const BACKEND_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api"
).replace(/\/api\/?$/, "");

// -----------------------------------------------------
// Image URL Helper
// -----------------------------------------------------

function getDoctorImageUrl(
  profileImage?: string | null
): string | null {
  if (!profileImage) return null;

  if (
    profileImage.startsWith("http://") ||
    profileImage.startsWith("https://")
  ) {
    return profileImage;
  }

  const normalizedPath = profileImage
    .replace(/\\/g, "/")
    .replace(/^\/+/, "");

  return `${BACKEND_URL}/${normalizedPath}`;
}

// -----------------------------------------------------
// Constants
// -----------------------------------------------------

const statusLabels: Record<DoctorStatus, string> = {
  ACTIVE: "Active",
  INACTIVE: "Inactive",
  ON_LEAVE: "On Leave",
};

const statusStyles: Record<DoctorStatus, string> = {
  ACTIVE: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  INACTIVE: "bg-slate-100 text-slate-600 ring-slate-200",
  ON_LEAVE: "bg-amber-50 text-amber-700 ring-amber-200",
};

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10";

const buttonClass =
  "inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50";

// -----------------------------------------------------
// Helpers
// -----------------------------------------------------

function departmentName(
  value: HospitalDoctor["departmentId"]
): string {
  if (value && typeof value === "object") {
    return value.departmentName || "—";
  }

  return "—";
}

function formatDate(value?: string | Date | null): string {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleDateString("en-IN");
}

function formatCurrency(value?: number): string {
  return `₹${Number(value || 0).toLocaleString("en-IN")}`;
}

// -----------------------------------------------------
// Doctor Avatar
// -----------------------------------------------------

function DoctorAvatar({
  doctor,
  size = "md",
}: {
  doctor: HospitalDoctor;
  size?: "sm" | "md" | "lg";
}) {
  const [imageError, setImageError] = useState(false);

  const imageUrl = getDoctorImageUrl(doctor.profileImage);

  const sizeClass = {
    sm: "h-9 w-9",
    md: "h-12 w-12",
    lg: "h-20 w-20",
  }[size];

  const iconSize = {
    sm: 17,
    md: 21,
    lg: 32,
  }[size];

  return (
    <div
      className={`${sizeClass} flex shrink-0 items-center justify-center overflow-hidden rounded-full border border-slate-200 bg-emerald-50`}
    >
      {imageUrl && !imageError ? (
        <img
          src={imageUrl}
          alt={`Dr. ${doctor.firstName} ${doctor.lastName}`}
          className="h-full w-full object-cover"
          loading="lazy"
          onError={() => setImageError(true)}
        />
      ) : (
        <Stethoscope
          size={iconSize}
          className="text-emerald-700"
        />
      )}
    </div>
  );
}

// -----------------------------------------------------
// Main Page
// -----------------------------------------------------

export default function DoctorsPage() {
  const [doctors, setDoctors] = useState<HospitalDoctor[]>([]);
  const [departments, setDepartments] = useState<DepartmentOption[]>([]);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [search, setSearch] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const [status, setStatus] = useState<DoctorStatus | "">("");

  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  const [modal, setModal] = useState<
    "create" | "edit" | "details" | null
  >(null);

  const [selected, setSelected] = useState<HospitalDoctor | null>(null);

  const [credentials, setCredentials] =
    useState<DoctorCredentials | null>(null);

  const [copied, setCopied] = useState(false);

  // ---------------------------------------------------
  // Load Departments
  // ---------------------------------------------------

  useEffect(() => {
    let active = true;

    async function loadDepartments() {
      try {
        const result = await getDepartments({
          page: 1,
          limit: 100,
        });

        if (active) {
          setDepartments(result.departments || []);
        }
      } catch (err) {
        console.error("Department loading error:", err);

        if (active) {
          setDepartments([]);
        }
      }
    }

    void loadDepartments();

    return () => {
      active = false;
    };
  }, []);

  // ---------------------------------------------------
  // Load Doctors
  // ---------------------------------------------------

  const load = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const result = await getDoctors({
        page,
        limit: 10,
        search: search.trim() || undefined,
        departmentId: departmentId || undefined,
        status: status || undefined,
      });

      setDoctors(result.doctors || []);

      setTotal(
        result.pagination?.total ??
        result.doctors?.length ??
        0
      );

      setTotalPages(
        result.pagination?.totalPages ?? 1
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load doctors."
      );
    } finally {
      setLoading(false);
    }
  }, [page, search, departmentId, status]);

  useEffect(() => {
    void load();
  }, [load]);

  // ---------------------------------------------------
  // Statistics
  // ---------------------------------------------------

  const stats = useMemo(
    () => ({
      total,
      active: doctors.filter(
        (doctor) => doctor.status === "ACTIVE"
      ).length,
      inactive: doctors.filter(
        (doctor) => doctor.status === "INACTIVE"
      ).length,
      onLeave: doctors.filter(
        (doctor) => doctor.status === "ON_LEAVE"
      ).length,
    }),
    [doctors, total]
  );

  // ---------------------------------------------------
  // Modal
  // ---------------------------------------------------

  function openModal(
    kind: "create" | "edit" | "details",
    doctor?: HospitalDoctor
  ) {
    setError("");
    setSelected(doctor || null);
    setModal(kind);
  }

  function closeModal() {
    if (submitting) return;

    setModal(null);
    setSelected(null);
  }

  // ---------------------------------------------------
  // Save Doctor
  // ---------------------------------------------------

  async function saveDoctor(
    payload: DoctorPayload,
    uploads: DoctorUploadOptions
  ) {
    setSubmitting(true);
    setError("");
    setNotice("");

    try {
      if (modal === "edit" && selected) {
        await updateDoctor(
          selected._id,
          payload,
          uploads
        );

        setNotice("Doctor updated successfully.");
      } else {
        const result = (await createDoctor(
          payload,
          uploads
        )) as CreateDoctorResult;

        if (result.credentials) {
          setCredentials(result.credentials);
        }

        setNotice("Doctor created successfully.");
      }

      setModal(null);
      setSelected(null);

      await load();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to save doctor."
      );

      throw err;
    } finally {
      setSubmitting(false);
    }
  }

  // ---------------------------------------------------
  // Deactivate Doctor
  // ---------------------------------------------------

  async function handleDeactivate(
    doctor: HospitalDoctor
  ) {
    const confirmed = window.confirm(
      `Deactivate Dr. ${doctor.firstName} ${doctor.lastName}?`
    );

    if (!confirmed) return;

    setError("");
    setNotice("");

    try {
      await deactivateDoctor(doctor._id);

      setNotice("Doctor deactivated successfully.");

      await load();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to deactivate doctor."
      );
    }
  }

  // ---------------------------------------------------
  // Copy Credentials
  // ---------------------------------------------------

  async function copyCredentials() {
    if (!credentials) return;

    const text = [
      `Username: ${credentials.username}`,
      `Password: ${credentials.password}`,
    ].join("\n");

    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      setError("Unable to copy credentials.");
    }
  }

  function closeCredentials() {
    setCredentials(null);
    setCopied(false);
  }

  // ---------------------------------------------------
  // Render
  // ---------------------------------------------------

  return (
    <div className="min-h-screen space-y-6 bg-slate-50/70 p-4 sm:p-6 lg:p-8">

      {/* Header */}

      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-emerald-700">
            <Activity size={16} />
            People Management
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Doctors
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Manage doctor profiles, qualifications, departments and consultation fees.
          </p>
        </div>

        <button
          onClick={() => openModal("create")}
          className={`${buttonClass} bg-emerald-600 text-white shadow-sm hover:bg-emerald-700`}
        >
          <Plus size={18} />
          Add New Doctor
        </button>
      </div>

      {/* Success Message */}

      {notice && (
        <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          <div className="flex items-center gap-2">
            <CheckCircle2 size={18} />
            {notice}
          </div>

          <button
            onClick={() => setNotice("")}
            aria-label="Dismiss"
          >
            <X size={18} />
          </button>
        </div>
      )}

      {/* Error Message */}

      {error && (
        <div className="flex items-center justify-between rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          <div className="flex items-center gap-2">
            <AlertCircle size={18} />
            {error}
          </div>

          <button
            onClick={() => setError("")}
            aria-label="Dismiss"
          >
            <X size={18} />
          </button>
        </div>
      )}

      {/* Statistics */}

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">

        <StatCard
          label="Total Doctors"
          value={stats.total}
          hint="Total records"
          icon={<Users size={20} />}
          color="emerald"
        />

        <StatCard
          label="Active"
          value={stats.active}
          hint="On current page"
          icon={<CheckCircle2 size={20} />}
          color="emerald"
        />

        <StatCard
          label="On Leave"
          value={stats.onLeave}
          hint="On current page"
          icon={<Activity size={20} />}
          color="amber"
        />

        <StatCard
          label="Inactive"
          value={stats.inactive}
          hint="On current page"
          icon={<UserRound size={20} />}
          color="slate"
        />

      </div>

      {/* Doctor Directory */}

      <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">

        {/* Filters */}

        <div className="flex flex-col gap-4 border-b border-slate-100 p-4 sm:p-5">

          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-semibold text-slate-900">
                Doctor Directory
              </h2>

              <p className="mt-1 text-xs text-slate-500">
                {total} records found
              </p>
            </div>

            <button
              onClick={() => void load()}
              disabled={loading}
              className="rounded-lg border border-slate-200 p-2 text-slate-500 transition hover:bg-slate-50 disabled:opacity-50"
              title="Refresh"
            >
              <RefreshCw
                size={17}
                className={loading ? "animate-spin" : ""}
              />
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">

            <div className="relative">
              <Search
                size={17}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <input
                className={`${inputClass} pl-10`}
                placeholder="Search doctor, code, email..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
              />
            </div>

            <select
              className={inputClass}
              value={departmentId}
              onChange={(e) => {
                setDepartmentId(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All Departments</option>

              {departments.map((department) => (
                <option
                  key={department._id}
                  value={department._id}
                >
                  {department.departmentName}
                </option>
              ))}
            </select>

            <select
              className={inputClass}
              value={status}
              onChange={(e) => {
                setStatus(
                  e.target.value as DoctorStatus | ""
                );
                setPage(1);
              }}
            >
              <option value="">All Statuses</option>
              <option value="ACTIVE">Active</option>
              <option value="ON_LEAVE">On Leave</option>
              <option value="INACTIVE">Inactive</option>
            </select>

          </div>
        </div>

        {/* Table */}

        <div className="overflow-x-auto">
          <table className="w-full min-w-[1150px] text-left text-sm">

            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-4 font-semibold">Doctor</th>
                <th className="px-5 py-4 font-semibold">Registration</th>
                <th className="px-5 py-4 font-semibold">Specialization</th>
                <th className="px-5 py-4 font-semibold">Department</th>
                <th className="px-5 py-4 font-semibold">Experience</th>
                <th className="px-5 py-4 font-semibold">Consultation Fee</th>
                <th className="px-5 py-4 font-semibold">Status</th>
                <th className="px-5 py-4 text-right font-semibold">Actions</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">

              {loading ? (
                <tr>
                  <td
                    colSpan={8}
                    className="px-5 py-16 text-center text-slate-500"
                  >
                    <RefreshCw
                      size={22}
                      className="mx-auto mb-3 animate-spin text-emerald-600"
                    />
                    Loading doctors...
                  </td>
                </tr>
              ) : doctors.length === 0 ? (
                <tr>
                  <td
                    colSpan={8}
                    className="px-5 py-16 text-center"
                  >
                    <Stethoscope
                      size={34}
                      className="mx-auto text-slate-300"
                    />

                    <p className="mt-3 font-semibold text-slate-700">
                      No doctors found
                    </p>

                    <p className="mt-1 text-xs text-slate-400">
                      Add a doctor or change your filters.
                    </p>
                  </td>
                </tr>
              ) : (
                doctors.map((doctor) => (
                  <tr
                    key={doctor._id}
                    className="transition hover:bg-slate-50/70"
                  >

                    {/* Doctor Image + Name */}

                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">

                        <DoctorAvatar
                          doctor={doctor}
                          size="md"
                        />

                        <div className="min-w-0">
                          <p className="truncate font-semibold text-slate-800">
                            Dr. {doctor.firstName} {doctor.lastName}
                          </p>

                          <p className="mt-1 truncate text-xs text-slate-400">
                            {doctor.doctorCode} · {doctor.email}
                          </p>
                        </div>

                      </div>
                    </td>

                    <td className="px-5 py-4 text-slate-600">
                      {doctor.registrationNumber}
                    </td>

                    <td className="px-5 py-4 text-slate-600">
                      {doctor.specialization}
                    </td>

                    <td className="px-5 py-4 text-slate-600">
                      {departmentName(doctor.departmentId)}
                    </td>

                    <td className="px-5 py-4 text-slate-600">
                      {doctor.experienceYears} years
                    </td>

                    <td className="px-5 py-4 font-semibold tabular-nums text-slate-800">
                      {formatCurrency(doctor.consultationFee)}
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ring-1 ring-inset ${statusStyles[doctor.status]}`}
                      >
                        {statusLabels[doctor.status]}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-2">

                        <button
                          onClick={() => openModal("details", doctor)}
                          className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50"
                          title="View"
                        >
                          <Eye size={16} />
                        </button>

                        <button
                          onClick={() => openModal("edit", doctor)}
                          className="rounded-lg border border-emerald-200 p-2 text-emerald-700 hover:bg-emerald-50"
                          title="Edit"
                        >
                          <Pencil size={16} />
                        </button>

                        {doctor.status !== "INACTIVE" && (
                          <button
                            onClick={() => void handleDeactivate(doctor)}
                            className="rounded-lg border border-rose-200 p-2 text-rose-600 hover:bg-rose-50"
                            title="Deactivate"
                          >
                            <Ban size={16} />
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
            Page {page} of {Math.max(1, totalPages)} · {total} total doctors
          </p>

          <div className="flex gap-2">

            <button
              disabled={page <= 1 || loading}
              onClick={() => setPage((p) => p - 1)}
              className={`${buttonClass} border border-slate-200 text-slate-600 hover:bg-slate-50`}
            >
              <ChevronLeft size={16} />
              Previous
            </button>

            <button
              disabled={page >= totalPages || loading}
              onClick={() => setPage((p) => p + 1)}
              className={`${buttonClass} border border-slate-200 text-slate-600 hover:bg-slate-50`}
            >
              Next
              <ChevronRight size={16} />
            </button>

          </div>
        </div>

      </section>

      {/* Doctor Create / Edit / Details Modal */}

      {modal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-3 backdrop-blur-sm"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) {
              closeModal();
            }
          }}
        >
          <div className="flex max-h-[94vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">

            <div className="flex shrink-0 items-center justify-between border-b border-slate-100 px-5 py-4 sm:px-6">

              <div>
                <h3 className="font-semibold text-slate-900">
                  {modal === "create"
                    ? "Register New Doctor"
                    : modal === "edit"
                      ? "Edit Doctor Profile"
                      : "Doctor Profile"}
                </h3>

                <p className="mt-1 text-xs text-slate-500">
                  {modal === "details"
                    ? "Doctor professional and contact information."
                    : "Complete all required doctor information."}
                </p>
              </div>

              <button
                onClick={closeModal}
                disabled={submitting}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 disabled:opacity-40"
                aria-label="Close"
              >
                <X size={20} />
              </button>

            </div>

            <div className="overflow-y-auto p-5 sm:p-6">

              {modal === "details" && selected ? (
                <DoctorDetails doctor={selected} />
              ) : (
                <DoctorForm
                  initialData={
                    modal === "edit" ? selected : null
                  }
                  onSubmit={saveDoctor}
                  onCancel={closeModal}
                  submitting={submitting}
                />
              )}

            </div>
          </div>
        </div>
      )}

      {/* Doctor Login Credentials Modal */}

      {credentials && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm">

          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">

            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
              <CheckCircle2 size={30} />
            </div>

            <h3 className="mt-4 text-center text-xl font-bold text-slate-900">
              Doctor Created Successfully
            </h3>

            <p className="mt-2 text-center text-sm text-slate-500">
              Share these temporary login credentials with the doctor.
              The doctor should change the password after the first login.
            </p>

            <div className="mt-6 space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4">

              <div>
                <p className="text-xs font-medium text-slate-500">
                  Username / Email
                </p>

                <p className="mt-1 break-all font-semibold text-slate-900">
                  {credentials.username}
                </p>
              </div>

              <div className="border-t border-slate-200 pt-3">
                <p className="text-xs font-medium text-slate-500">
                  Temporary Password
                </p>

                <p className="mt-1 break-all font-semibold text-slate-900">
                  {credentials.password}
                </p>
              </div>

              <div className="border-t border-slate-200 pt-3">
                <p className="text-xs font-medium text-slate-500">
                  User ID
                </p>

                <p className="mt-1 break-all text-xs text-slate-600">
                  {credentials.userId}
                </p>
              </div>

            </div>

            <div className="mt-5 flex flex-col gap-2 sm:flex-row">

              <button
                onClick={() => void copyCredentials()}
                className={`${buttonClass} flex-1 bg-emerald-600 text-white hover:bg-emerald-700`}
              >
                {copied ? (
                  <>
                    <ClipboardCheck size={17} />
                    Copied
                  </>
                ) : (
                  <>
                    <Clipboard size={17} />
                    Copy Credentials
                  </>
                )}
              </button>

              <button
                onClick={() => {
                  setCredentials(null);
                  setCopied(false);
                }}
                className={`${buttonClass} flex-1 border border-slate-200 text-slate-700 hover:bg-slate-50`}
              >
                Done
              </button>

            </div>

            <p className="mt-4 text-center text-xs text-amber-700">
              Important: This password is shown only once. Store or share it securely.
            </p>

          </div>
        </div>
      )}

    </div>
  );
}

// -----------------------------------------------------
// Statistics Card
// -----------------------------------------------------

function StatCard({
  label,
  value,
  hint,
  icon,
  color,
}: {
  label: string;
  value: number;
  hint: string;
  icon: React.ReactNode;
  color: "emerald" | "amber" | "slate";
}) {
  const colors = {
    emerald: "bg-emerald-50 text-emerald-700",
    amber: "bg-amber-50 text-amber-700",
    slate: "bg-slate-100 text-slate-600",
  };

  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:p-5">

      <div className="flex items-start justify-between gap-2">

        <p className="text-sm font-medium text-slate-500">
          {label}
        </p>

        <span
          className={`flex h-9 w-9 items-center justify-center rounded-xl ${colors[color]}`}
        >
          {icon}
        </span>

      </div>

      <p className="mt-3 text-2xl font-bold tabular-nums text-slate-900">
        {value}
      </p>

      <p className="mt-1 text-xs text-slate-400">
        {hint}
      </p>

    </div>
  );
}

// -----------------------------------------------------
// Doctor Details View
// -----------------------------------------------------

function DoctorDetails({
  doctor,
}: {
  doctor: HospitalDoctor;
}) {
  const details: [string, string][] = [
    ["Doctor", `Dr. ${doctor.firstName} ${doctor.lastName}`],
    ["Doctor Code", doctor.doctorCode || "—"],
    ["Registration Number", doctor.registrationNumber || "—"],
    ["License Number", doctor.licenseNumber || "—"],
    ["Gender", doctor.gender || "—"],
    ["Date of Birth", formatDate(doctor.dateOfBirth)],
    ["Email", doctor.email || "—"],
    ["Phone", doctor.phone || "—"],
    ["Alternate Phone", doctor.alternatePhone || "—"],
    ["Department", departmentName(doctor.departmentId)],
    ["Specialization", doctor.specialization || "—"],
    ["Qualifications", doctor.qualification?.join(", ") || "—"],
    ["Experience", `${doctor.experienceYears ?? 0} years`],
    ["Consultation Fee", formatCurrency(doctor.consultationFee)],
    ["Joining Date", formatDate(doctor.joiningDate)],
    ["Address", doctor.address || "—"],
    ["City", doctor.city || "—"],
    ["State", doctor.state || "—"],
    ["Pincode", doctor.pincode || "—"],
    ["Status", statusLabels[doctor.status]],
  ];

  return (
    <div className="space-y-5">

      {/* Profile Header */}

      <div className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-5">

        <DoctorAvatar doctor={doctor} size="lg" />

        <div>
          <h3 className="text-lg font-bold text-slate-900">
            Dr. {doctor.firstName} {doctor.lastName}
          </h3>

          <p className="mt-1 text-sm text-slate-500">
            {doctor.specialization}
          </p>

          <span
            className={`mt-2 inline-flex rounded-full px-3 py-1 text-xs font-semibold ring-1 ring-inset ${statusStyles[doctor.status]}`}
          >
            {statusLabels[doctor.status]}
          </span>
        </div>

      </div>

      {/* Doctor Information */}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">

        {details.map(([label, value]) => (
          <div
            key={label}
            className="rounded-xl border border-slate-100 bg-slate-50 p-4"
          >
            <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
              {label}
            </p>

            <p className="mt-1 break-words text-sm font-semibold text-slate-800">
              {value}
            </p>
          </div>
        ))}

      </div>

      {/* Certificates */}

      <div className="rounded-xl border border-slate-200 p-4">

        <div className="mb-3 flex items-center gap-2">
          <FileText size={18} className="text-emerald-600" />

          <h4 className="font-semibold text-slate-800">
            Certificates
          </h4>
        </div>

        {doctor.certificates?.length ? (
          <div className="space-y-2">
            {doctor.certificates.map((certificate, index) => (
              <div
                key={certificate._id || index}
                className="flex items-center gap-3 rounded-lg bg-slate-50 p-3"
              >
                <FileText
                  size={18}
                  className="shrink-0 text-slate-500"
                />

                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-800">
                    {certificate.certificateName}
                  </p>

                  <p className="text-xs text-slate-500">
                    {certificate.certificateType}
                  </p>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-slate-400">
            No certificates uploaded.
          </p>
        )}

      </div>

    </div>
  );
}
