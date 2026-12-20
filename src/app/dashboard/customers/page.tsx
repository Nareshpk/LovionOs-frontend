"use client";

import { useCallback, useEffect, useState } from "react";

import {
  Plus,
  Search,
  RefreshCw,
  Users,
  UserCheck,
  UserX,
  Wallet,
  Eye,
  Pencil,
  Trash2,
  X,
  Phone,
  Mail,
  MapPin,
  FileText,
  AlertCircle,
} from "lucide-react";

import CustomerForm from "@/components/customers/CustomerForm";

import {
  getCustomers,
  createCustomer,
  updateCustomer,
  deleteCustomer,
  type Customer,
  type CustomerInput,
  type CustomerFilters,
  type CustomerStatus,
  type CustomerPagination,
} from "@/lib/customer-api";

const initialPagination: CustomerPagination = {
  total: 0,
  page: 1,
  limit: 10,
  totalPages: 0,
};

const money = (value: number) =>
  `₹${Number(value || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

export default function CustomersPage() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [pagination, setPagination] = useState<CustomerPagination>(initialPagination);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<"" | CustomerStatus>("");

  const [page, setPage] = useState(1);

  const [showForm, setShowForm] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);

  const [viewCustomer, setViewCustomer] = useState<Customer | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<Customer | null>(null);

  const [deleting, setDeleting] = useState(false);

  // FETCH CUSTOMERS
  const fetchCustomers = useCallback(
    async (showLoader = true) => {
      if (showLoader) setLoading(true);

      setError("");

      try {
        const filters: CustomerFilters = {
          page,
          limit: 10,
          search: search.trim() || undefined,
          status: status || undefined,
        };

        const result = await getCustomers(filters);

        setCustomers(result.customers);
        setPagination(result.pagination);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Unable to load customers");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [page, search, status],
  );

  useEffect(() => {
    fetchCustomers();
  }, [fetchCustomers]);

  // REFRESH
  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchCustomers(false);
  };

  // OPEN CREATE FORM
  const handleCreate = () => {
    setSelectedCustomer(null);
    setShowForm(true);
    setSuccess("");
    setError("");
  };

  // OPEN EDIT FORM
  const handleEdit = (customer: Customer) => {
    setSelectedCustomer(customer);
    setShowForm(true);
    setSuccess("");
    setError("");
  };

  // CREATE / UPDATE
  const handleSubmit = async (data: CustomerInput) => {
    try {
      setError("");
      setSuccess("");

      if (selectedCustomer) {
        await updateCustomer(selectedCustomer._id, data);
        setSuccess("Customer updated successfully");
      } else {
        await createCustomer(data);
        setSuccess("Customer created successfully");
      }

      setShowForm(false);
      setSelectedCustomer(null);

      // Reload from first page after creating or updating.
      setPage(1);

      // If already on page 1, explicitly reload.
      if (page === 1) {
        await fetchCustomers(false);
      }
    } catch (err) {
      throw err;
    }
  };

  // DELETE CUSTOMER
  const handleDelete = async () => {
    if (!deleteTarget) return;

    try {
      setDeleting(true);
      setError("");
      setSuccess("");

      await deleteCustomer(deleteTarget._id);

      setDeleteTarget(null);
      setSuccess("Customer deleted successfully");

      await fetchCustomers(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to delete customer");
    } finally {
      setDeleting(false);
    }
  };

  // SUMMARY
  const activeCustomers = customers.filter((customer) => customer.status === "active");

  const inactiveCustomers = customers.filter((customer) => customer.status === "inactive");

  const openingBalance = customers.reduce(
    (total, customer) => total + Number(customer.openingBalance || 0),
    0,
  );

  return (
    <>
      <div className="space-y-6 p-4 sm:p-6">
        {/* PAGE HEADER */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="flex items-center gap-2 text-sm text-slate-500">
              <span>Dashboard</span>
              <span>/</span>
              <span className="font-medium text-emerald-600">Customers</span>
            </div>

            <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">Customers</h1>

            <p className="mt-1 text-sm text-slate-500">
              Manage customer profiles, contact information and balances.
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
              Add Customer
            </button>
          </div>
        </div>

        {/* ERROR */}
        {error && (
          <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <AlertCircle size={18} className="mt-0.5 shrink-0" />
            <p>{error}</p>
            <button type="button" onClick={() => setError("")} className="ml-auto">
              <X size={17} />
            </button>
          </div>
        )}

        {/* SUCCESS */}
        {success && (
          <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-700">
            <span>{success}</span>
            <button type="button" onClick={() => setSuccess("")}>
              <X size={17} />
            </button>
          </div>
        )}

        {/* STAT CARDS */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            title="Total Customers"
            value={pagination.total.toLocaleString("en-IN")}
            subtitle="Matching customer records"
            icon={<Users size={20} />}
            color="blue"
          />

          <StatCard
            title="Active Customers"
            value={activeCustomers.length.toString()}
            subtitle="On current page"
            icon={<UserCheck size={20} />}
            color="emerald"
          />

          <StatCard
            title="Inactive Customers"
            value={inactiveCustomers.length.toString()}
            subtitle="On current page"
            icon={<UserX size={20} />}
            color="orange"
          />

          <StatCard
            title="Opening Balance"
            value={money(openingBalance)}
            subtitle="On current page"
            icon={<Wallet size={20} />}
            color="violet"
          />
        </div>

        {/* SEARCH AND FILTER */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-[1fr_200px]">
            <div className="relative">
              <Search
                size={18}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <input
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search customer name, phone, email or GST..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-4 text-sm outline-none transition focus:border-emerald-500 focus:bg-white"
              />
            </div>

            <select
              value={status}
              onChange={(e) => {
                setStatus(e.target.value as "" | CustomerStatus);
                setPage(1);
              }}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm outline-none transition focus:border-emerald-500"
            >
              <option value="">All Customers</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>
        </div>

        {/* CUSTOMER TABLE */}
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-5">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Customer List</h2>
              <p className="mt-1 text-sm text-slate-500">{pagination.total} customer records</p>
            </div>

            <span className="rounded-lg bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700">
              {customers.length} displayed
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-4">Customer</th>
                  <th className="px-5 py-4">Contact</th>
                  <th className="px-5 py-4">Location</th>
                  <th className="px-5 py-4">Opening Balance</th>
                  <th className="px-5 py-4">Status</th>
                  <th className="px-5 py-4 text-right">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-14 text-center text-slate-500">
                      <RefreshCw size={22} className="mx-auto animate-spin text-emerald-600" />
                      <p className="mt-3">Loading customers...</p>
                    </td>
                  </tr>
                ) : customers.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-16 text-center">
                      <Users size={40} className="mx-auto text-slate-300" />
                      <p className="mt-3 font-semibold text-slate-700">No customers found</p>
                      <p className="mt-1 text-sm text-slate-400">
                        Add your first customer to get started.
                      </p>

                      <button
                        type="button"
                        onClick={handleCreate}
                        className="mt-4 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
                      >
                        <Plus size={16} />
                        Add Customer
                      </button>
                    </td>
                  </tr>
                ) : (
                  customers.map((customer) => (
                    <tr key={customer._id} className="transition hover:bg-slate-50/70">
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 font-bold text-emerald-700">
                            {customer.customerName.charAt(0).toUpperCase()}
                          </div>

                          <div>
                            <p className="font-semibold text-slate-900">{customer.customerName}</p>
                            <p className="mt-1 text-xs text-slate-400">
                              {customer.gstNumber || "No GST"}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-5 py-4">
                        <p className="flex items-center gap-2 font-medium text-slate-700">
                          <Phone size={14} className="text-slate-400" />
                          {customer.phone}
                        </p>

                        <p className="mt-1 flex items-center gap-2 text-xs text-slate-400">
                          <Mail size={13} />
                          {customer.email || "No email"}
                        </p>
                      </td>

                      <td className="px-5 py-4">
                        <p className="flex items-center gap-2 text-slate-600">
                          <MapPin size={14} className="shrink-0 text-slate-400" />
                          {customer.city || "-"}
                        </p>

                        <p className="mt-1 pl-5 text-xs text-slate-400">{customer.state || ""}</p>
                      </td>

                      <td className="px-5 py-4 font-semibold text-slate-800">
                        {money(customer.openingBalance)}
                      </td>

                      <td className="px-5 py-4">
                        <StatusBadge status={customer.status} />
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex justify-end gap-1">
                          <ActionButton
                            title="View customer"
                            onClick={() => setViewCustomer(customer)}
                          >
                            <Eye size={17} />
                          </ActionButton>

                          <ActionButton title="Edit customer" onClick={() => handleEdit(customer)}>
                            <Pencil size={16} />
                          </ActionButton>

                          <ActionButton
                            title="Delete customer"
                            onClick={() => setDeleteTarget(customer)}
                            danger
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
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Previous
              </button>

              <button
                type="button"
                disabled={page >= pagination.totalPages || loading || pagination.totalPages === 0}
                onClick={() => setPage((current) => current + 1)}
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* CREATE / EDIT FORM */}
      {showForm && (
        <CustomerForm
          customer={selectedCustomer}
          onClose={() => {
            setShowForm(false);
            setSelectedCustomer(null);
          }}
          onSubmit={handleSubmit}
        />
      )}

      {/* VIEW CUSTOMER MODAL */}
      {viewCustomer && (
        <CustomerDetails
          customer={viewCustomer}
          onClose={() => setViewCustomer(null)}
          onEdit={() => {
            setViewCustomer(null);
            handleEdit(viewCustomer);
          }}
        />
      )}

      {/* DELETE CONFIRMATION */}
      {deleteTarget && (
        <DeleteConfirmation
          customer={deleteTarget}
          deleting={deleting}
          onClose={() => setDeleteTarget(null)}
          onConfirm={handleDelete}
        />
      )}
    </>
  );
}

// STAT CARD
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
  icon: React.ReactNode;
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

// STATUS BADGE
function StatusBadge({ status }: { status: CustomerStatus }) {
  return (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold capitalize ${
        status === "active" ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"
      }`}
    >
      {status}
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
          : "text-slate-500 hover:bg-emerald-50 hover:text-emerald-600"
      }`}
    >
      {children}
    </button>
  );
}

// CUSTOMER DETAILS
function CustomerDetails({
  customer,
  onClose,
  onEdit,
}: {
  customer: Customer;
  onClose: () => void;
  onEdit: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-3 backdrop-blur-sm">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 p-5">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Customer Details</h2>
            <p className="mt-1 text-xs text-slate-500">Customer profile and account information</p>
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
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-100 text-xl font-bold text-emerald-700">
              {customer.customerName.charAt(0).toUpperCase()}
            </div>

            <div className="min-w-0 flex-1">
              <h3 className="text-lg font-bold text-slate-900">{customer.customerName}</h3>
              <p className="mt-1 text-sm text-slate-500">{customer.phone}</p>
            </div>

            <StatusBadge status={customer.status} />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <DetailItem label="Phone" value={customer.phone} icon={<Phone size={16} />} />

            <DetailItem
              label="Alternate Phone"
              value={customer.alternatePhone}
              icon={<Phone size={16} />}
            />

            <DetailItem label="Email" value={customer.email} icon={<Mail size={16} />} />

            <DetailItem
              label="GST Number"
              value={customer.gstNumber}
              icon={<FileText size={16} />}
            />

            <DetailItem label="City" value={customer.city} icon={<MapPin size={16} />} />

            <DetailItem label="State" value={customer.state} icon={<MapPin size={16} />} />

            <DetailItem label="Pincode" value={customer.pincode} icon={<MapPin size={16} />} />

            <DetailItem
              label="Opening Balance"
              value={money(customer.openingBalance)}
              icon={<Wallet size={16} />}
            />
          </div>

          <div className="rounded-xl border border-slate-100 p-4">
            <p className="text-xs font-semibold uppercase text-slate-400">Address</p>
            <p className="mt-2 text-sm leading-6 text-slate-700">
              {[customer.address, customer.city, customer.state, customer.pincode]
                .filter(Boolean)
                .join(", ") || "No address available"}
            </p>
          </div>

          {customer.notes && (
            <div className="rounded-xl border border-slate-100 p-4">
              <p className="text-xs font-semibold uppercase text-slate-400">Notes</p>
              <p className="mt-2 text-sm text-slate-700">{customer.notes}</p>
            </div>
          )}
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
            Edit Customer
          </button>
        </div>
      </div>
    </div>
  );
}

// DETAIL ITEM
function DetailItem({
  label,
  value,
  icon,
}: {
  label: string;
  value?: string;
  icon: React.ReactNode;
}) {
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

// DELETE CONFIRMATION
function DeleteConfirmation({
  customer,
  deleting,
  onClose,
  onConfirm,
}: {
  customer: Customer;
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

        <h2 className="mt-4 text-center text-lg font-bold text-slate-900">Delete Customer?</h2>

        <p className="mt-2 text-center text-sm leading-6 text-slate-500">
          Are you sure you want to delete{" "}
          <span className="font-semibold text-slate-800">{customer.customerName}</span>? This action
          cannot be undone.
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
            {deleting ? "Deleting..." : "Delete Customer"}
          </button>
        </div>
      </div>
    </div>
  );
}
