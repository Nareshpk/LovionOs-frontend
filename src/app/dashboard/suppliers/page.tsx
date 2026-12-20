"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Plus,
  Search,
  Building2,
  Users,
  CheckCircle2,
  XCircle,
  Edit,
  Trash2,
  Eye,
  RefreshCw,
  X,
  Phone,
  Mail,
  MapPin,
  FileText,
  Wallet,
  Loader2,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

import {
  Supplier,
  SupplierInput,
  getSuppliers,
  createSupplier,
  updateSupplier,
  deleteSupplier,
} from "@/lib/supplier-api";

import SupplierForm from "@/components/suppliers/SupplierForm";

const formatCurrency = (amount: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(amount || 0);

export default function SuppliersPage() {
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  const [showForm, setShowForm] = useState(false);
  const [selectedSupplier, setSelectedSupplier] = useState<Supplier | null>(null);

  const [viewSupplier, setViewSupplier] = useState<Supplier | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<Supplier | null>(null);

  const [deleting, setDeleting] = useState(false);
  const [actionError, setActionError] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  // FETCH SUPPLIERS
  const fetchSuppliers = useCallback(async () => {
    setLoading(true);

    try {
      const result = await getSuppliers({
        page,
        limit: 10,
        search,
        status: statusFilter,
      });

      setSuppliers(result.suppliers || []);
      setTotal(result.pagination?.total || 0);
      setTotalPages(result.pagination?.totalPages || 1);
    } catch (error) {
      console.error("Suppliers Error:", error);
      setActionError(error instanceof Error ? error.message : "Unable to load suppliers");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [page, search, statusFilter]);

  useEffect(() => {
    fetchSuppliers();
  }, [fetchSuppliers]);

  // SEARCH
  const handleSearch = (value: string) => {
    setSearch(value);
    setPage(1);
  };

  // FILTER
  const handleStatusFilter = (value: string) => {
    setStatusFilter(value);
    setPage(1);
  };

  // REFRESH
  const handleRefresh = () => {
    setRefreshing(true);
    fetchSuppliers();
  };

  // OPEN CREATE FORM
  const openCreateForm = () => {
    setSelectedSupplier(null);
    setShowForm(true);
  };

  // OPEN EDIT FORM
  const openEditForm = (supplier: Supplier) => {
    setSelectedSupplier(supplier);
    setShowForm(true);
    setViewSupplier(null);
  };

  // CREATE / UPDATE
  const handleSubmit = async (data: SupplierInput) => {
    try {
      if (selectedSupplier) {
        await updateSupplier(selectedSupplier._id, data);
      } else {
        await createSupplier(data);
      }

      setShowForm(false);
      setSelectedSupplier(null);
      setActionError("");

      if (!selectedSupplier) {
        setPage(1);
      } else {
        await fetchSuppliers();
      }

      if (!selectedSupplier) {
        await getSuppliers({
          page: 1,
          limit: 10,
          search,
          status: statusFilter,
        }).then((result) => {
          setSuppliers(result.suppliers || []);
          setTotal(result.pagination?.total || 0);
          setTotalPages(result.pagination?.totalPages || 1);
        });
      }
    } catch (error) {
      throw error;
    }
  };

  // DELETE
  const handleDelete = async () => {
    if (!deleteTarget) return;

    setDeleting(true);
    setActionError("");

    try {
      await deleteSupplier(deleteTarget._id);

      setDeleteTarget(null);

      if (suppliers.length === 1 && page > 1) {
        setPage((prev) => prev - 1);
      } else {
        await fetchSuppliers();
      }
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Failed to delete supplier");
    } finally {
      setDeleting(false);
    }
  };

  const activeCount = suppliers.filter((supplier) => supplier.status === "active").length;

  const inactiveCount = suppliers.filter((supplier) => supplier.status === "inactive").length;

  const openingBalanceTotal = suppliers.reduce(
    (sum, supplier) => sum + Number(supplier.openingBalance || 0),
    0,
  );

  return (
    <div className="min-h-screen space-y-6 bg-slate-50/60 p-4 sm:p-6 lg:p-8">
      {/* PAGE HEADER */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="mb-2 flex items-center gap-2 text-sm text-slate-500">
            <span>Dashboard</span>
            <span>/</span>
            <span className="font-medium text-emerald-600">Suppliers</span>
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Suppliers
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Manage your medicine suppliers and business contacts.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handleRefresh}
            disabled={refreshing || loading}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 shadow-sm transition hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw size={17} className={refreshing ? "animate-spin" : ""} />
            Refresh
          </button>

          <button
            onClick={openCreateForm}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700"
          >
            <Plus size={18} />
            Add Supplier
          </button>
        </div>
      </div>

      {/* ERROR MESSAGE */}
      {actionError && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <span>{actionError}</span>
          <button onClick={() => setActionError("")} className="rounded-lg p-1 hover:bg-red-100">
            <X size={17} />
          </button>
        </div>
      )}

      {/* STATISTICS */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Suppliers"
          value={total.toString()}
          icon={<Building2 size={21} />}
          color="emerald"
          description="Matching suppliers"
        />

        <StatCard
          title="Active Suppliers"
          value={activeCount.toString()}
          icon={<CheckCircle2 size={21} />}
          color="blue"
          description="On current page"
        />

        <StatCard
          title="Inactive Suppliers"
          value={inactiveCount.toString()}
          icon={<XCircle size={21} />}
          color="orange"
          description="On current page"
        />

        <StatCard
          title="Opening Balance"
          value={formatCurrency(openingBalanceTotal)}
          icon={<Wallet size={21} />}
          color="purple"
          description="On current page"
        />
      </div>

      {/* FILTERS */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative w-full lg:max-w-md">
            <Search
              size={18}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
            />

            <input
              type="text"
              value={search}
              onChange={(e) => handleSearch(e.target.value)}
              placeholder="Search supplier, phone, GST..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-4 text-sm outline-none transition focus:border-emerald-500 focus:bg-white focus:ring-4 focus:ring-emerald-500/10"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <select
              value={statusFilter}
              onChange={(e) => handleStatusFilter(e.target.value)}
              className="min-w-36 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none focus:border-emerald-500"
            >
              <option value="">All Status</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>

            <span className="text-sm text-slate-500">{total} suppliers found</span>
          </div>
        </div>
      </div>

      {/* SUPPLIER TABLE */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div>
            <h2 className="font-bold text-slate-900">Supplier Directory</h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Supplier details and contact information
            </p>
          </div>

          <span className="rounded-lg bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700">
            {total} Records
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[850px] text-left">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/80">
                <th className="px-5 py-4 text-xs font-bold uppercase tracking-wider text-slate-500">
                  Supplier
                </th>
                <th className="px-5 py-4 text-xs font-bold uppercase tracking-wider text-slate-500">
                  Contact
                </th>
                <th className="px-5 py-4 text-xs font-bold uppercase tracking-wider text-slate-500">
                  GST Number
                </th>
                <th className="px-5 py-4 text-xs font-bold uppercase tracking-wider text-slate-500">
                  Opening Balance
                </th>
                <th className="px-5 py-4 text-xs font-bold uppercase tracking-wider text-slate-500">
                  Status
                </th>
                <th className="px-5 py-4 text-right text-xs font-bold uppercase tracking-wider text-slate-500">
                  Actions
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-5 py-16 text-center">
                    <Loader2 size={28} className="mx-auto animate-spin text-emerald-600" />
                    <p className="mt-3 text-sm text-slate-500">Loading suppliers...</p>
                  </td>
                </tr>
              ) : suppliers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-16 text-center">
                    <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                      <Building2 size={26} />
                    </div>
                    <h3 className="mt-4 font-semibold text-slate-800">No suppliers found</h3>
                    <p className="mt-1 text-sm text-slate-500">
                      Add a supplier or change your search filters.
                    </p>
                    <button
                      onClick={openCreateForm}
                      className="mt-4 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
                    >
                      <Plus size={16} />
                      Add Supplier
                    </button>
                  </td>
                </tr>
              ) : (
                suppliers.map((supplier) => (
                  <tr key={supplier._id} className="transition hover:bg-slate-50/80">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 font-bold text-emerald-700">
                          {supplier.supplierName.charAt(0).toUpperCase()}
                        </div>

                        <div>
                          <p className="font-semibold text-slate-800">{supplier.supplierName}</p>
                          <p className="mt-0.5 text-xs text-slate-500">
                            {supplier.contactPerson || "No contact person"}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-5 py-4">
                      <p className="flex items-center gap-2 text-sm text-slate-700">
                        <Phone size={14} className="text-slate-400" />
                        {supplier.phone}
                      </p>
                      {supplier.email && (
                        <p className="mt-1 flex items-center gap-2 text-xs text-slate-500">
                          <Mail size={13} />
                          {supplier.email}
                        </p>
                      )}
                    </td>

                    <td className="px-5 py-4">
                      <span className="text-sm text-slate-600">{supplier.gstNumber || "—"}</span>
                    </td>

                    <td className="px-5 py-4">
                      <span className="text-sm font-semibold text-slate-800">
                        {formatCurrency(supplier.openingBalance)}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <StatusBadge status={supplier.status} />
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-1.5">
                        <ActionButton title="View" onClick={() => setViewSupplier(supplier)}>
                          <Eye size={16} />
                        </ActionButton>

                        <ActionButton title="Edit" onClick={() => openEditForm(supplier)}>
                          <Edit size={16} />
                        </ActionButton>

                        <ActionButton
                          title="Delete"
                          danger
                          onClick={() => setDeleteTarget(supplier)}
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
        <div className="flex flex-col gap-3 border-t border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-slate-500">
            Showing{" "}
            <span className="font-semibold text-slate-800">
              {total === 0 ? 0 : (page - 1) * 10 + 1}
            </span>{" "}
            to <span className="font-semibold text-slate-800">{Math.min(page * 10, total)}</span> of{" "}
            <span className="font-semibold text-slate-800">{total}</span>
          </p>

          <div className="flex items-center gap-2">
            <button
              disabled={page <= 1 || loading}
              onClick={() => setPage((prev) => Math.max(1, prev - 1))}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft size={16} />
              Previous
            </button>

            <span className="rounded-lg bg-emerald-50 px-3 py-2 text-sm font-bold text-emerald-700">
              {page} / {Math.max(totalPages, 1)}
            </span>

            <button
              disabled={page >= totalPages || loading}
              onClick={() => setPage((prev) => prev + 1)}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Next
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      </div>

      {/* CREATE / EDIT FORM */}
      {showForm && (
        <SupplierForm
          supplier={selectedSupplier}
          onClose={() => {
            setShowForm(false);
            setSelectedSupplier(null);
          }}
          onSubmit={handleSubmit}
        />
      )}

      {/* VIEW DETAILS */}
      {viewSupplier && (
        <SupplierDetails
          supplier={viewSupplier}
          onClose={() => setViewSupplier(null)}
          onEdit={() => openEditForm(viewSupplier)}
        />
      )}

      {/* DELETE CONFIRMATION */}
      {deleteTarget && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-red-50 text-red-600">
              <Trash2 size={23} />
            </div>

            <h3 className="mt-4 text-lg font-bold text-slate-900">Delete Supplier?</h3>

            <p className="mt-2 text-sm leading-6 text-slate-500">
              Are you sure you want to delete{" "}
              <strong className="text-slate-800">{deleteTarget.supplierName}</strong>? This action
              cannot be undone.
            </p>

            <div className="mt-6 flex justify-end gap-3">
              <button
                onClick={() => setDeleteTarget(null)}
                disabled={deleting}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>

              <button
                onClick={handleDelete}
                disabled={deleting}
                className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60"
              >
                {deleting && <Loader2 size={16} className="animate-spin" />}
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// STAT CARD
function StatCard({
  title,
  value,
  icon,
  color,
  description,
}: {
  title: string;
  value: string;
  icon: React.ReactNode;
  color: "emerald" | "blue" | "orange" | "purple";
  description: string;
}) {
  const colors = {
    emerald: "bg-emerald-50 text-emerald-600",
    blue: "bg-blue-50 text-blue-600",
    orange: "bg-orange-50 text-orange-600",
    purple: "bg-purple-50 text-purple-600",
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-slate-500">{title}</p>
        <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${colors[color]}`}>
          {icon}
        </div>
      </div>

      <h3 className="mt-4 text-2xl font-bold tracking-tight text-slate-900">{value}</h3>

      <p className="mt-1 text-xs text-slate-400">{description}</p>
    </div>
  );
}

// STATUS BADGE
function StatusBadge({ status }: { status: string }) {
  const active = status === "active";

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ${
        active ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"
      }`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${active ? "bg-emerald-500" : "bg-slate-400"}`} />
      {active ? "Active" : "Inactive"}
    </span>
  );
}

// ACTION BUTTON
function ActionButton({
  children,
  title,
  onClick,
  danger = false,
}: {
  children: React.ReactNode;
  title: string;
  onClick: () => void;
  danger?: boolean;
}) {
  return (
    <button
      type="button"
      title={title}
      onClick={onClick}
      className={`rounded-lg p-2 transition ${
        danger
          ? "text-slate-400 hover:bg-red-50 hover:text-red-600"
          : "text-slate-400 hover:bg-emerald-50 hover:text-emerald-600"
      }`}
    >
      {children}
    </button>
  );
}

// SUPPLIER DETAILS
function SupplierDetails({
  supplier,
  onClose,
  onEdit,
}: {
  supplier: Supplier;
  onClose: () => void;
  onEdit: () => void;
}) {
  const detailRows = [
    { label: "Contact Person", value: supplier.contactPerson },
    { label: "Phone Number", value: supplier.phone },
    { label: "Alternate Phone", value: supplier.alternatePhone },
    { label: "Email", value: supplier.email },
    { label: "GST Number", value: supplier.gstNumber },
    { label: "Drug License", value: supplier.drugLicenseNumber },
    { label: "Address", value: supplier.address },
    { label: "City", value: supplier.city },
    { label: "State", value: supplier.state },
    { label: "Pincode", value: supplier.pincode },
    {
      label: "Opening Balance",
      value: formatCurrency(supplier.openingBalance),
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-3 backdrop-blur-sm">
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 p-5">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <Building2 size={22} />
            </div>

            <div>
              <h2 className="font-bold text-slate-900">Supplier Details</h2>
              <p className="text-xs text-slate-500">Complete supplier information</p>
            </div>
          </div>

          <button onClick={onClose} className="rounded-xl p-2 text-slate-400 hover:bg-slate-100">
            <X size={20} />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto p-5 sm:p-6">
          <div className="flex items-center justify-between rounded-xl bg-slate-50 p-4">
            <div>
              <h3 className="font-bold text-slate-900">{supplier.supplierName}</h3>
              <p className="mt-1 text-xs text-slate-500">{supplier.email || supplier.phone}</p>
            </div>

            <StatusBadge status={supplier.status} />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {detailRows.map((item) => (
              <div key={item.label} className="rounded-xl border border-slate-100 p-3.5">
                <p className="text-xs font-medium text-slate-400">{item.label}</p>
                <p className="mt-1 break-words text-sm font-semibold text-slate-800">
                  {item.value || "—"}
                </p>
              </div>
            ))}
          </div>

          {supplier.notes && (
            <div className="rounded-xl border border-slate-100 p-4">
              <p className="text-xs font-semibold text-slate-400">Notes</p>
              <p className="mt-2 whitespace-pre-wrap text-sm text-slate-700">{supplier.notes}</p>
            </div>
          )}
        </div>

        <div className="flex justify-end gap-3 border-t border-slate-100 bg-slate-50/70 p-4">
          <button
            onClick={onClose}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50"
          >
            Close
          </button>

          <button
            onClick={onEdit}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
          >
            <Edit size={16} />
            Edit Supplier
          </button>
        </div>
      </div>
    </div>
  );
}
