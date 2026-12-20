"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import {
  Plus,
  Search,
  RefreshCw,
  Building2,
  Hospital as HospitalIcon,
  BedDouble,
  Activity,
  Eye,
  Pencil,
  Trash2,
  X,
  Phone,
  Mail,
  MapPin,
  Globe,
  FileText,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import HospitalProfileForm from "@/components/hospital/profileForm";
import {
  getHospitals,
  createHospital,
  updateHospital,
  deleteHospital,
  type Hospital,
  type HospitalInput,
  type HospitalType,
  type HospitalStatus,
  type HospitalFilters,
  type HospitalPagination,
} from "@/lib/hospital-api";

// =====================================================
// CONSTANTS
// =====================================================

const initialPagination: HospitalPagination = {
  total: 0,
  page: 1,
  limit: 10,
  totalPages: 0,
};

const hospitalTypeLabels: Record<HospitalType, string> = {
  MULTI_SPECIALITY: "Multi Speciality",
  GENERAL: "General Hospital",
  SPECIALITY: "Speciality Hospital",
  SUPER_SPECIALITY: "Super Speciality",
  CLINIC: "Clinic",
};

const money = (value: number) => `₹${Number(value || 0).toLocaleString("en-IN")}`;

// =====================================================
// MAIN PAGE
// =====================================================

export default function HospitalProfilePage() {
  const [hospitals, setHospitals] = useState<Hospital[]>([]);
  const [pagination, setPagination] = useState<HospitalPagination>(initialPagination);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<"" | HospitalStatus>("");
  const [hospitalType, setHospitalType] = useState<"" | HospitalType>("");
  const [page, setPage] = useState(1);

  const [showForm, setShowForm] = useState(false);
  const [selectedHospital, setSelectedHospital] = useState<Hospital | null>(null);
  const [viewHospital, setViewHospital] = useState<Hospital | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Hospital | null>(null);

  // ---------------------------------------------------
  // FETCH HOSPITALS
  // ---------------------------------------------------

  const fetchHospitals = useCallback(
    async (showLoader = true) => {
      if (showLoader) setLoading(true);
      setError("");

      try {
        const filters: HospitalFilters = {
          page,
          limit: 10,
          search: search.trim() || undefined,
          status: status || undefined,
          hospitalType: hospitalType || undefined,
        };

        const result = await getHospitals(filters);
        setHospitals(result.hospitals);
        setPagination(result.pagination);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Unable to load hospitals");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [page, search, status, hospitalType],
  );

  useEffect(() => {
    fetchHospitals();
  }, [fetchHospitals]);

  // ---------------------------------------------------
  // REFRESH / FORM OPEN
  // ---------------------------------------------------

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchHospitals(false);
  };

  const handleCreate = () => {
    setSelectedHospital(null);
    setShowForm(true);
    setError("");
    setSuccess("");
  };

  const handleEdit = (hospital: Hospital) => {
    setSelectedHospital(hospital);
    setShowForm(true);
    setError("");
    setSuccess("");
  };

  // ---------------------------------------------------
  // CREATE / UPDATE
  // ---------------------------------------------------

  const handleSubmit = async (data: HospitalInput) => {
    try {
      setError("");
      setSuccess("");
      setSaving(true);

      const isEditing = Boolean(selectedHospital);
      if (selectedHospital) {
        await updateHospital(selectedHospital._id, data);
      } else {
        await createHospital(data);
      }

      setSuccess(isEditing ? "Hospital updated successfully" : "Hospital created successfully");

      setShowForm(false);
      setSelectedHospital(null);

      if (page !== 1) {
        setPage(1);
      } else {
        await fetchHospitals(false);
      }
    } catch (err) {
      throw err;
    } finally {
      setSaving(false);
    }
  };

  // ---------------------------------------------------
  // DEACTIVATE HOSPITAL
  // ---------------------------------------------------

  const handleDelete = async () => {
    if (!deleteTarget) return;

    try {
      setDeleting(true);
      setError("");
      setSuccess("");

      await deleteHospital(deleteTarget._id);

      setDeleteTarget(null);
      setSuccess(result?.message || "Hospital deactivated successfully");
      await fetchHospitals(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to deactivate hospital");
    } finally {
      setDeleting(false);
    }
  };

  // ---------------------------------------------------
  // SUMMARY
  // ---------------------------------------------------

  const activeHospitals = hospitals.filter((hospital) => hospital.status === "ACTIVE");

  const inactiveHospitals = hospitals.filter((hospital) => hospital.status === "INACTIVE");

  const totalBeds = hospitals.reduce(
    (total, hospital) => total + Number(hospital.totalBeds || 0),
    0,
  );

  // ---------------------------------------------------
  // RENDER
  // ---------------------------------------------------

  return (
    <>
      <div className="space-y-6 p-4 sm:p-6">
        {/* PAGE HEADER */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="flex items-center gap-2 text-sm text-slate-500">
              <span>Dashboard</span>
              <span>/</span>
              <span>Hospital Management</span>
              <span>/</span>
              <span className="font-medium text-emerald-600">Hospital Profile</span>
            </div>

            <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
              Hospital Profile
            </h1>

            <p className="mt-1 text-sm text-slate-500">
              Manage hospital information, registration and facility details.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleRefresh}
              disabled={refreshing}
              className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 shadow-sm transition hover:bg-slate-50 disabled:opacity-50"
            >
              <RefreshCw size={16} className={refreshing ? "animate-spin" : ""} />
              Refresh
            </button>

            <button
              type="button"
              onClick={handleCreate}
              className="flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700"
            >
              <Plus size={17} />
              Add Hospital
            </button>
          </div>
        </div>

        {/* ERROR */}
        {error && !showForm && (
          <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <AlertCircle size={18} className="mt-0.5 shrink-0" />
            <p>{error}</p>
            <button
              type="button"
              onClick={() => setError("")}
              className="ml-auto"
              aria-label="Dismiss error"
            >
              <X size={17} />
            </button>
          </div>
        )}

        {/* SUCCESS */}
        {success && (
          <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-700">
            <span>{success}</span>
            <button
              type="button"
              onClick={() => setSuccess("")}
              aria-label="Dismiss success message"
            >
              <X size={17} />
            </button>
          </div>
        )}

        {/* STAT CARDS */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            title="Total Hospitals"
            value={pagination.total.toLocaleString("en-IN")}
            subtitle="Matching hospital records"
            icon={<Building2 size={20} />}
            color="blue"
          />

          <StatCard
            title="Active Hospitals"
            value={activeHospitals.length.toString()}
            subtitle="On current page"
            icon={<Activity size={20} />}
            color="emerald"
          />

          <StatCard
            title="Inactive Hospitals"
            value={inactiveHospitals.length.toString()}
            subtitle="On current page"
            icon={<HospitalIcon size={20} />}
            color="orange"
          />

          <StatCard
            title="Total Bed Capacity"
            value={totalBeds.toLocaleString("en-IN")}
            subtitle="On current page"
            icon={<BedDouble size={20} />}
            color="violet"
          />
        </div>

        {/* SEARCH AND FILTER */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-[1fr_190px_220px]">
            <div className="relative">
              <Search
                size={18}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <input
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setPage(1);
                }}
                placeholder="Search hospital name, code, phone, city..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-4 text-sm text-slate-800 outline-none transition focus:border-emerald-500 focus:bg-white"
              />
            </div>

            <select
              value={status}
              onChange={(event) => {
                setStatus(event.target.value as "" | HospitalStatus);
                setPage(1);
              }}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm text-slate-700 outline-none transition focus:border-emerald-500"
            >
              <option value="">All Status</option>
              <option value="ACTIVE">Active</option>
              <option value="INACTIVE">Inactive</option>
            </select>

            <select
              value={hospitalType}
              onChange={(event) => {
                setHospitalType(event.target.value as "" | HospitalType);
                setPage(1);
              }}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm text-slate-700 outline-none transition focus:border-emerald-500"
            >
              <option value="">All Hospital Types</option>
              {Object.entries(hospitalTypeLabels).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* HOSPITAL TABLE */}
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-5">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Hospital List</h2>
              <p className="mt-1 text-sm text-slate-500">{pagination.total} hospital records</p>
            </div>

            <span className="rounded-lg bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700">
              {hospitals.length} displayed
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[1050px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-4">Hospital</th>
                  <th className="px-5 py-4">Hospital Code</th>
                  <th className="px-5 py-4">Contact</th>
                  <th className="px-5 py-4">Location</th>
                  <th className="px-5 py-4">Beds</th>
                  <th className="px-5 py-4">Status</th>
                  <th className="px-5 py-4 text-right">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan={7} className="px-5 py-14 text-center text-slate-500">
                      <RefreshCw size={22} className="mx-auto animate-spin text-emerald-600" />
                      <p className="mt-3">Loading hospitals...</p>
                    </td>
                  </tr>
                ) : hospitals.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-5 py-16 text-center">
                      <Building2 size={40} className="mx-auto text-slate-300" />
                      <p className="mt-3 font-semibold text-slate-700">No hospitals found</p>
                      <p className="mt-1 text-sm text-slate-400">
                        Add your first hospital to get started.
                      </p>

                      <button
                        type="button"
                        onClick={handleCreate}
                        className="mt-4 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
                      >
                        <Plus size={16} />
                        Add Hospital
                      </button>
                    </td>
                  </tr>
                ) : (
                  hospitals.map((hospital) => (
                    <tr key={hospital._id} className="transition hover:bg-slate-50/70">
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-emerald-50 font-bold text-emerald-700">
                            {hospital.logo ? (
                              <img
                                src={hospital.logo}
                                alt={hospital.hospitalName}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              hospital.hospitalName.charAt(0).toUpperCase()
                            )}
                          </div>

                          <div className="min-w-0">
                            <p className="font-semibold text-slate-900">{hospital.hospitalName}</p>
                            <p className="mt-1 text-xs text-slate-400">
                              {hospital.registrationNumber}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-5 py-4 font-medium text-slate-700">
                        {hospital.hospitalCode}
                        <p className="mt-1 text-xs font-normal text-slate-400">
                          {hospitalTypeLabels[hospital.hospitalType] || hospital.hospitalType}
                        </p>
                      </td>

                      <td className="px-5 py-4">
                        <p className="flex items-center gap-2 font-medium text-slate-700">
                          <Phone size={14} className="text-slate-400" />
                          {hospital.phone}
                        </p>
                        <p className="mt-1 flex items-center gap-2 text-xs text-slate-400">
                          <Mail size={13} />
                          {hospital.email}
                        </p>
                      </td>

                      <td className="px-5 py-4">
                        <p className="flex items-center gap-2 text-slate-600">
                          <MapPin size={14} className="shrink-0 text-slate-400" />
                          {hospital.city || "-"}
                        </p>
                        <p className="mt-1 pl-5 text-xs text-slate-400">{hospital.state || ""}</p>
                      </td>

                      <td className="px-5 py-4 font-semibold text-slate-800">
                        <span className="inline-flex items-center gap-2">
                          <BedDouble size={15} className="text-slate-400" />
                          {Number(hospital.totalBeds || 0).toLocaleString("en-IN")}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <StatusBadge status={hospital.status} />
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex justify-end gap-1">
                          <ActionButton
                            title="View hospital"
                            onClick={() => setViewHospital(hospital)}
                          >
                            <Eye size={17} />
                          </ActionButton>

                          <ActionButton title="Edit hospital" onClick={() => handleEdit(hospital)}>
                            <Pencil size={16} />
                          </ActionButton>

                          <ActionButton
                            title="Deactivate hospital"
                            onClick={() => setDeleteTarget(hospital)}
                            danger
                            disabled={hospital.status === "INACTIVE"}
                          >
                            <Trash2 size={16} />
                          </ActionButton>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* PAGINATION */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-5 py-4">
            <p className="text-sm text-slate-500">
              Page {pagination.page} of {pagination.totalPages || 1}
              <span className="ml-2 text-slate-400">({pagination.total} records)</span>
            </p>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page <= 1 || loading}
                onClick={() => setPage((current) => current - 1)}
                className="flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft size={16} />
                Previous
              </button>

              <button
                type="button"
                disabled={page >= pagination.totalPages || loading || pagination.totalPages === 0}
                onClick={() => setPage((current) => current + 1)}
                className="flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* CREATE / EDIT FORM */}
      {showForm && (
        <HospitalProfileForm
          hospital={selectedHospital}
          saving={saving}
          onClose={() => {
            if (saving) return;
            setShowForm(false);
            setSelectedHospital(null);
          }}
          onSubmit={handleSubmit}
        />
      )}

      {/* VIEW HOSPITAL MODAL */}
      {viewHospital && (
        <HospitalDetails
          hospital={viewHospital}
          onClose={() => setViewHospital(null)}
          onEdit={() => {
            setViewHospital(null);
            handleEdit(viewHospital);
          }}
        />
      )}

      {/* DEACTIVATE CONFIRMATION */}
      {deleteTarget && (
        <DeactivateConfirmation
          hospital={deleteTarget}
          deleting={deleting}
          onClose={() => setDeleteTarget(null)}
          onConfirm={handleDelete}
        />
      )}
    </>
  );
}

// =====================================================
// STAT CARD
// =====================================================

function StatCard({
  title,
  value,
  subtitle,
  icon,
  color,
}: {
  title: string;
  value: string;
  subtitle: string;
  icon: ReactNode;
  color: "blue" | "emerald" | "orange" | "violet";
}) {
  const colors = {
    blue: "bg-blue-50 text-blue-600",
    emerald: "bg-emerald-50 text-emerald-600",
    orange: "bg-orange-50 text-orange-600",
    violet: "bg-violet-50 text-violet-600",
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-slate-500">{title}</p>
        <div className={`rounded-xl p-2.5 ${colors[color]}`}>{icon}</div>
      </div>
      <p className="mt-4 text-2xl font-bold tracking-tight text-slate-900">{value}</p>
      <p className="mt-1 text-xs text-slate-400">{subtitle}</p>
    </div>
  );
}

// =====================================================
// STATUS BADGE
// =====================================================

function StatusBadge({ status }: { status: HospitalStatus }) {
  return (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
        status === "ACTIVE" ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"
      }`}
    >
      {status}
    </span>
  );
}

// =====================================================
// ACTION BUTTON
// =====================================================

function ActionButton({
  children,
  title,
  onClick,
  danger = false,
  disabled = false,
}: {
  children: ReactNode;
  title: string;
  onClick: () => void;
  danger?: boolean;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      title={title}
      onClick={onClick}
      disabled={disabled}
      className={`rounded-lg p-2 transition disabled:cursor-not-allowed disabled:opacity-30 ${
        danger
          ? "text-slate-400 hover:bg-red-50 hover:text-red-600"
          : "text-slate-500 hover:bg-emerald-50 hover:text-emerald-600"
      }`}
    >
      {children}
    </button>
  );
}

// =====================================================
// HOSPITAL DETAILS
// =====================================================

function HospitalDetails({
  hospital,
  onClose,
  onEdit,
}: {
  hospital: Hospital;
  onClose: () => void;
  onEdit: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-3 backdrop-blur-sm">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 p-5">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Hospital Details</h2>
            <p className="mt-1 text-xs text-slate-500">Hospital profile and facility information</p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
          >
            <X size={20} />
          </button>
        </div>

        <div className="space-y-5 p-5">
          <div className="flex flex-wrap items-center gap-4 rounded-xl bg-slate-50 p-4">
            <div className="flex h-14 w-14 items-center justify-center overflow-hidden rounded-2xl bg-emerald-100 text-xl font-bold text-emerald-700">
              {hospital.logo ? (
                <img
                  src={hospital.logo}
                  alt={hospital.hospitalName}
                  className="h-full w-full object-cover"
                />
              ) : (
                hospital.hospitalName.charAt(0).toUpperCase()
              )}
            </div>

            <div className="min-w-0 flex-1">
              <h3 className="text-lg font-bold text-slate-900">{hospital.hospitalName}</h3>
              <p className="mt-1 text-sm text-slate-500">{hospital.hospitalCode}</p>
            </div>

            <StatusBadge status={hospital.status} />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <DetailItem
              label="Registration Number"
              value={hospital.registrationNumber}
              icon={<FileText size={16} />}
            />
            <DetailItem
              label="Hospital Type"
              value={hospitalTypeLabels[hospital.hospitalType] || hospital.hospitalType}
              icon={<Building2 size={16} />}
            />
            <DetailItem
              label="Total Beds"
              value={hospital.totalBeds.toLocaleString("en-IN")}
              icon={<BedDouble size={16} />}
            />
            <DetailItem label="Email" value={hospital.email} icon={<Mail size={16} />} />
            <DetailItem label="Phone" value={hospital.phone} icon={<Phone size={16} />} />
            <DetailItem label="Website" value={hospital.website} icon={<Globe size={16} />} />
            <DetailItem label="City" value={hospital.city} icon={<MapPin size={16} />} />
            <DetailItem label="State" value={hospital.state} icon={<MapPin size={16} />} />
            <DetailItem label="Country" value={hospital.country} icon={<MapPin size={16} />} />
            <DetailItem label="Pincode" value={hospital.pincode} icon={<MapPin size={16} />} />
          </div>

          <div className="rounded-xl border border-slate-100 p-4">
            <p className="text-xs font-semibold uppercase text-slate-400">Address</p>
            <p className="mt-2 text-sm leading-6 text-slate-700">
              {[hospital.address, hospital.city, hospital.state, hospital.pincode, hospital.country]
                .filter(Boolean)
                .join(", ") || "No address available"}
            </p>
          </div>

          <div className="rounded-xl border border-slate-100 p-4">
            <p className="text-xs font-semibold uppercase text-slate-400">Specialities</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {hospital.specialities?.length ? (
                hospital.specialities.map((speciality: any) => (
                  <span
                    key={speciality}
                    className="rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-700"
                  >
                    {speciality}
                  </span>
                ))
              ) : (
                <span className="text-sm text-slate-400">No specialities added</span>
              )}
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-3 border-t border-slate-100 p-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50"
          >
            Close
          </button>

          <button
            type="button"
            onClick={onEdit}
            className="flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
          >
            <Pencil size={15} />
            Edit Hospital
          </button>
        </div>
      </div>
    </div>
  );
}

// =====================================================
// DETAIL ITEM
// =====================================================

function DetailItem({ label, value, icon }: { label: string; value?: string; icon: ReactNode }) {
  return (
    <div className="rounded-xl border border-slate-100 p-3">
      <div className="flex items-center gap-2 text-xs font-medium text-slate-400">
        {icon}
        {label}
      </div>
      <p className="mt-2 break-words text-sm font-semibold text-slate-800">{value || "-"}</p>
    </div>
  );
}

// =====================================================
// DEACTIVATE CONFIRMATION
// =====================================================

function DeactivateConfirmation({
  hospital,
  deleting,
  onClose,
  onConfirm,
}: {
  hospital: Hospital;
  deleting: boolean;
  onClose: () => void;
  onConfirm: () => void;
}) {
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-600">
          <Trash2 size={22} />
        </div>

        <h2 className="mt-4 text-center text-lg font-bold text-slate-900">Deactivate Hospital?</h2>

        <p className="mt-2 text-center text-sm leading-6 text-slate-500">
          Are you sure you want to deactivate{" "}
          <span className="font-semibold text-slate-800">{hospital.hospitalName}</span>? The
          hospital record will be retained, but its status will become inactive.
        </p>

        <div className="mt-6 flex gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={deleting}
            className="flex-1 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={onConfirm}
            disabled={deleting}
            className="flex-1 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50"
          >
            {deleting ? "Deactivating..." : "Deactivate"}
          </button>
        </div>
      </div>
    </div>
  );
}
