"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";

import {
  Plus,
  Search,
  Package,
  AlertTriangle,
  CalendarClock,
  Edit,
  Trash2,
  RefreshCw,
  X,
  Boxes,
} from "lucide-react";

import InventoryForm from "@/components/inventory/InventoryForm";

import {
  getInventory,
  createInventory,
  updateInventory,
  deleteInventory,
  type Inventory,
  type InventoryInput,
} from "@/lib/inventory-api";

// =====================================================
// HELPERS
// =====================================================

const currency = (value: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value || 0));

const getMedicineName = (inventory: Inventory) => {
  if (typeof inventory.medicineId === "string") {
    return "Medicine";
  }

  return inventory.medicineId?.name || "Medicine";
};

const getMedicineBrand = (inventory: Inventory) => {
  if (typeof inventory.medicineId === "string") return "";

  return inventory.medicineId?.brand || "";
};

// Convert a date into a local calendar date string.
// This prevents comparing expiry time with the current time.
const getDateOnly = (value: string | Date): string => {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

const getDaysRemaining = (expiryDate: string | Date, today: string): number => {
  const expiry = getDateOnly(expiryDate);

  if (!expiry || !today) {
    return Number.POSITIVE_INFINITY;
  }

  const [year, month, day] = today.split("-").map(Number);
  const [expiryYear, expiryMonth, expiryDay] = expiry.split("-").map(Number);

  const todayUTC = Date.UTC(year, month - 1, day);
  const expiryUTC = Date.UTC(expiryYear, expiryMonth - 1, expiryDay);

  return Math.round((expiryUTC - todayUTC) / (1000 * 60 * 60 * 24));
};

const formatExpiryDate = (value: string | Date) => {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

// =====================================================
// PAGE
// =====================================================

export default function InventoryPage() {
  const [inventory, setInventory] = useState<Inventory[]>([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");

  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  const [showForm, setShowForm] = useState(false);

  const [selectedInventory, setSelectedInventory] = useState<Inventory | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<Inventory | null>(null);

  // =====================================================
  // LOAD INVENTORY
  // =====================================================

  const loadInventory = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const result = await getInventory(page, 10, search, status);

      const records = Array.isArray(result.inventory) ? result.inventory : [];

      setInventory(records);

      setTotal(Number(result.pagination?.total || 0));

      setTotalPages(Math.max(1, Number(result.pagination?.totalPages || 1)));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load inventory");
    } finally {
      setLoading(false);
    }
  }, [page, search, status]);

  useEffect(() => {
    void loadInventory();
  }, [loadInventory]);

  // =====================================================
  // SEARCH
  // =====================================================

  const handleSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    setPage(1);
    setSearch(searchInput.trim());
  };

  // =====================================================
  // FILTER
  // =====================================================

  const handleStatusChange = (value: string) => {
    setPage(1);
    setStatus(value);
  };

  // =====================================================
  // CREATE
  // =====================================================

  const handleCreate = async (data: InventoryInput) => {
    try {
      setSaving(true);
      setError("");

      await createInventory(data);

      setShowForm(false);
      setSelectedInventory(null);

      await loadInventory();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to create inventory");
    } finally {
      setSaving(false);
    }
  };

  // =====================================================
  // UPDATE
  // =====================================================

  const handleUpdate = async (data: InventoryInput) => {
    if (!selectedInventory) return;

    try {
      setSaving(true);
      setError("");

      await updateInventory(selectedInventory._id, data);

      setShowForm(false);
      setSelectedInventory(null);

      await loadInventory();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to update inventory");
    } finally {
      setSaving(false);
    }
  };

  // =====================================================
  // DELETE
  // =====================================================

  const handleDelete = async () => {
    if (!deleteTarget) return;

    try {
      setSaving(true);
      setError("");

      await deleteInventory(deleteTarget._id);

      setDeleteTarget(null);

      if (inventory.length === 1 && page > 1) {
        setPage((previous) => previous - 1);
      } else {
        await loadInventory();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to delete inventory");
    } finally {
      setSaving(false);
    }
  };

  // =====================================================
  // FORM ACTIONS
  // =====================================================

  const openCreateForm = () => {
    setSelectedInventory(null);
    setShowForm(true);
  };

  const openEditForm = (item: Inventory) => {
    setSelectedInventory(item);
    setShowForm(true);
  };

  const closeForm = () => {
    if (saving) return;

    setShowForm(false);
    setSelectedInventory(null);
  };

  // =====================================================
  // INVENTORY SUMMARY
  // =====================================================

  const today = getDateOnly(new Date());

  // Low stock - only available, non-expired batches
  const lowStockCount = inventory.filter((item) => {
    const days = getDaysRemaining(item.expiryDate, today);

    return item.quantity > 0 && item.quantity <= item.reorderLevel && days >= 0;
  }).length;

  // Already expired
  const expiredCount = inventory.filter((item) => {
    return getDaysRemaining(item.expiryDate, today) < 0;
  }).length;

  // Expires today
  const expiringTodayCount = inventory.filter((item) => {
    return getDaysRemaining(item.expiryDate, today) === 0;
  }).length;

  // Expires within the next 30 days
  const expiringSoonCount = inventory.filter((item) => {
    const days = getDaysRemaining(item.expiryDate, today);

    return days > 0 && days <= 30;
  }).length;

  // Out of stock
  const outOfStockCount = inventory.filter((item) => Number(item.quantity) <= 0).length;

  // Total stock quantity
  const totalStockQuantity = inventory.reduce((sum, item) => sum + Number(item.quantity || 0), 0);

  // Debug
  console.log("Inventory Expiry Summary:", {
    expiredCount,
    expiringTodayCount,
    expiringSoonCount,
    lowStockCount,
    outOfStockCount,
    totalStockQuantity,
  });

  // =====================================================
  // MAIN UI
  // =====================================================

  return (
    <>
      <div className="min-h-screen bg-slate-50 p-4 sm:p-6 lg:p-8">
        {/* HEADER */}
        <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="mb-2 flex items-center gap-2 text-sm text-slate-500">
              <span>Dashboard</span>
              <span>/</span>
              <span className="font-medium text-emerald-600">Inventory</span>
            </div>

            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Inventory Management
            </h1>

            <p className="mt-1 text-sm text-slate-500">
              Manage batches, stock levels and expiry dates.
            </p>
          </div>

          <button
            onClick={openCreateForm}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-emerald-600/20 transition hover:bg-emerald-700"
          >
            <Plus size={18} />
            Add Stock
          </button>
        </div>

        {/* ERROR */}
        {error && (
          <div className="mb-5 flex items-center justify-between rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            <span>{error}</span>

            <button onClick={() => setError("")} className="rounded-lg p-1 hover:bg-red-100">
              <X size={16} />
            </button>
          </div>
        )}

        {/* SUMMARY CARDS */}
        <div className="mb-7 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
          {/* TOTAL BATCHES */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">Total Batches</p>

                <h3 className="mt-2 text-2xl font-bold text-slate-900">{total}</h3>
              </div>

              <div className="rounded-xl bg-blue-50 p-3 text-blue-600">
                <Package size={23} />
              </div>
            </div>

            <p className="mt-3 text-xs text-slate-400">Total inventory records</p>
          </div>

          {/* STOCK QUANTITY */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">Stock Quantity</p>

                <h3 className="mt-2 text-2xl font-bold text-slate-900">{totalStockQuantity}</h3>
              </div>

              <div className="rounded-xl bg-emerald-50 p-3 text-emerald-600">
                <Boxes size={23} />
              </div>
            </div>

            <p className="mt-3 text-xs text-slate-400">Quantity on current page</p>
          </div>

          {/* LOW STOCK */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">Low Stock</p>

                <h3 className="mt-2 text-2xl font-bold text-amber-600">{lowStockCount}</h3>
              </div>

              <div className="rounded-xl bg-amber-50 p-3 text-amber-600">
                <AlertTriangle size={23} />
              </div>
            </div>

            <p className="mt-3 text-xs text-slate-400">
              Available batches at reorder level or below
            </p>
          </div>

          {/* EXPIRING SOON */}
          <div className="rounded-2xl border border-orange-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">Expiring Soon</p>

                <h3 className="mt-2 text-2xl font-bold text-orange-600">{expiringSoonCount}</h3>
              </div>

              <div className="rounded-xl bg-orange-50 p-3 text-orange-600">
                <CalendarClock size={23} />
              </div>
            </div>

            <p className="mt-3 text-xs text-slate-400">Expiring within 30 days</p>
          </div>

          {/* EXPIRED */}
          <div className="rounded-2xl border border-red-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">Expired Batches</p>

                <h3 className="mt-2 text-2xl font-bold text-red-600">{expiredCount}</h3>
              </div>

              <div className="rounded-xl bg-red-50 p-3 text-red-600">
                <AlertTriangle size={23} />
              </div>
            </div>

            <p className="mt-3 text-xs text-slate-400">Already expired batches</p>
          </div>
        </div>

        {/* EXTRA INVENTORY INFO */}
        <div className="mb-7 flex flex-wrap items-center gap-3">
          <div className="rounded-xl border border-red-100 bg-red-50 px-4 py-2 text-sm">
            <span className="text-red-600">Expired:</span>{" "}
            <strong className="text-red-700">{expiredCount}</strong>
          </div>

          <div className="rounded-xl border border-orange-100 bg-orange-50 px-4 py-2 text-sm">
            <span className="text-orange-600">Expires Today:</span>{" "}
            <strong className="text-orange-700">{expiringTodayCount}</strong>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm">
            <span className="text-slate-500">Out of Stock:</span>{" "}
            <strong className="text-slate-800">{outOfStockCount}</strong>
          </div>
        </div>

        {/* INVENTORY TABLE */}
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          {/* TOOLBAR */}
          <div className="flex flex-col gap-4 border-b border-slate-100 p-5 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 className="font-bold text-slate-900">Inventory Records</h2>

              <p className="mt-1 text-xs text-slate-500">View and manage your medicine batches</p>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row">
              {/* SEARCH */}
              <form onSubmit={handleSearch} className="flex gap-2">
                <div className="relative flex-1 sm:w-64">
                  <Search
                    size={17}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                  />

                  <input
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                    placeholder="Search medicine or batch..."
                    className="w-full rounded-xl border border-slate-200 py-2.5 pl-10 pr-3 text-sm outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10"
                  />
                </div>

                <button
                  type="submit"
                  className="rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-700"
                >
                  Search
                </button>
              </form>

              {/* STATUS FILTER */}
              <select
                value={status}
                onChange={(e) => handleStatusChange(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-emerald-500"
              >
                <option value="">All Stock</option>
                <option value="in-stock">In Stock</option>
                <option value="low-stock">Low Stock</option>
                <option value="expired">Expired</option>
              </select>
            </div>
          </div>

          {/* TABLE */}
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1150px] text-left">
              <thead className="bg-slate-50">
                <tr className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <th className="px-5 py-4">Medicine</th>
                  <th className="px-5 py-4">Batch No.</th>
                  <th className="px-5 py-4">Quantity</th>
                  <th className="px-5 py-4">Purchase</th>
                  <th className="px-5 py-4">Selling</th>
                  <th className="px-5 py-4">MRP</th>
                  <th className="px-5 py-4">Expiry Date</th>
                  <th className="px-5 py-4">Supplier</th>
                  <th className="px-5 py-4">Status</th>
                  <th className="px-5 py-4 text-right">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan={10} className="px-5 py-16 text-center">
                      <RefreshCw size={24} className="mx-auto animate-spin text-emerald-600" />

                      <p className="mt-3 text-sm text-slate-500">Loading inventory...</p>
                    </td>
                  </tr>
                ) : inventory.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="px-5 py-16 text-center">
                      <Boxes size={36} className="mx-auto text-slate-300" />

                      <p className="mt-3 font-semibold text-slate-700">No inventory found</p>

                      <p className="mt-1 text-sm text-slate-400">
                        Add your first stock batch to get started.
                      </p>

                      <button
                        onClick={openCreateForm}
                        className="mt-4 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
                      >
                        Add Stock
                      </button>
                    </td>
                  </tr>
                ) : (
                  inventory.map((item) => {
                    const daysRemaining = getDaysRemaining(item.expiryDate, today);

                    const isExpired = daysRemaining < 0;

                    const isExpiringToday = daysRemaining === 0;

                    const isExpiringSoon = daysRemaining > 0 && daysRemaining <= 30;

                    const isOutOfStock = Number(item.quantity) <= 0;

                    const isLowStock =
                      !isOutOfStock &&
                      !isExpired &&
                      Number(item.quantity) <= Number(item.reorderLevel);

                    return (
                      <tr key={item._id} className="transition hover:bg-slate-50/80">
                        {/* MEDICINE */}
                        <td className="px-5 py-4">
                          <p className="font-semibold text-slate-800">{getMedicineName(item)}</p>

                          <p className="mt-1 text-xs text-slate-400">
                            {getMedicineBrand(item) || "—"}
                          </p>
                        </td>

                        {/* BATCH */}
                        <td className="px-5 py-4 text-sm text-slate-600">{item.batchNumber}</td>

                        {/* QUANTITY */}
                        <td className="px-5 py-4">
                          <span className="font-semibold text-slate-800">{item.quantity}</span>

                          <span className="ml-1 text-xs text-slate-400">units</span>
                        </td>

                        {/* PURCHASE */}
                        <td className="px-5 py-4 text-sm text-slate-600">
                          {currency(item.purchasePrice)}
                        </td>

                        {/* SELLING */}
                        <td className="px-5 py-4 text-sm font-semibold text-slate-800">
                          {currency(item.sellingPrice)}
                        </td>

                        {/* MRP */}
                        <td className="px-5 py-4 text-sm text-slate-600">{currency(item.mrp)}</td>

                        {/* EXPIRY DATE */}
                        <td className="px-5 py-4">
                          <p className="text-sm text-slate-700">
                            {formatExpiryDate(item.expiryDate)}
                          </p>

                          {isExpired ? (
                            <p className="mt-1 text-xs font-medium text-red-600">
                              Expired {Math.abs(daysRemaining)} days ago
                            </p>
                          ) : isExpiringToday ? (
                            <p className="mt-1 text-xs font-medium text-red-600">Expires today</p>
                          ) : isExpiringSoon ? (
                            <p className="mt-1 text-xs font-medium text-orange-600">
                              {daysRemaining} days remaining
                            </p>
                          ) : (
                            <p className="mt-1 text-xs text-slate-400">
                              {Number.isFinite(daysRemaining)
                                ? `${daysRemaining} days remaining`
                                : "Date unavailable"}
                            </p>
                          )}
                        </td>

                        {/* SUPPLIER */}
                        <td className="px-5 py-4 text-sm text-slate-600">
                          {item.supplierName || "—"}
                        </td>

                        {/* STATUS */}
                        <td className="px-5 py-4">
                          {isExpired ? (
                            <span className="rounded-full bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-600">
                              Expired
                            </span>
                          ) : isExpiringToday ? (
                            <span className="rounded-full bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-600">
                              Expires Today
                            </span>
                          ) : isExpiringSoon ? (
                            <span className="rounded-full bg-orange-50 px-3 py-1.5 text-xs font-semibold text-orange-700">
                              Expiring Soon
                            </span>
                          ) : isOutOfStock ? (
                            <span className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-600">
                              Out of Stock
                            </span>
                          ) : isLowStock ? (
                            <span className="rounded-full bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-700">
                              Low Stock
                            </span>
                          ) : (
                            <span className="rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700">
                              In Stock
                            </span>
                          )}
                        </td>

                        {/* ACTIONS */}
                        <td className="px-5 py-4">
                          <div className="flex justify-end gap-2">
                            <button
                              onClick={() => openEditForm(item)}
                              title="Edit inventory"
                              className="rounded-lg border border-slate-200 p-2 text-blue-600 transition hover:bg-blue-50"
                            >
                              <Edit size={16} />
                            </button>

                            <button
                              onClick={() => setDeleteTarget(item)}
                              title="Delete inventory"
                              className="rounded-lg border border-slate-200 p-2 text-red-600 transition hover:bg-red-50"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* PAGINATION */}
          <div className="flex flex-col gap-3 border-t border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-slate-500">
              Showing {inventory.length} of {total} batches
            </p>

            <div className="flex items-center gap-2">
              <button
                disabled={page <= 1 || loading}
                onClick={() => setPage((previous) => previous - 1)}
                className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Previous
              </button>

              <span className="px-2 text-sm font-medium text-slate-700">
                {page} / {totalPages}
              </span>

              <button
                disabled={page >= totalPages || loading}
                onClick={() => setPage((previous) => previous + 1)}
                className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        </div>

        {/* ADD / EDIT FORM */}
        {showForm && (
          <InventoryForm
            inventory={selectedInventory}
            onClose={closeForm}
            onSubmit={selectedInventory ? handleUpdate : handleCreate}
          />
        )}

        {/* DELETE CONFIRMATION */}
        {deleteTarget && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm">
            <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-red-50 text-red-600">
                <Trash2 size={23} />
              </div>

              <h3 className="text-lg font-bold text-slate-900">Delete Inventory?</h3>

              <p className="mt-2 text-sm leading-6 text-slate-500">
                Are you sure you want to delete batch{" "}
                <span className="font-semibold text-slate-800">{deleteTarget.batchNumber}</span> for{" "}
                <span className="font-semibold text-slate-800">
                  {getMedicineName(deleteTarget)}
                </span>
                ?
              </p>

              <div className="mt-6 flex justify-end gap-3">
                <button
                  disabled={saving}
                  onClick={() => setDeleteTarget(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  disabled={saving}
                  onClick={handleDelete}
                  className="rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {saving ? "Deleting..." : "Yes, Delete"}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
