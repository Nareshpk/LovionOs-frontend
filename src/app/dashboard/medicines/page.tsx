"use client";

import { useCallback, useEffect, useState } from "react";

import {
  Plus,
  Search,
  Package,
  AlertTriangle,
  CalendarClock,
  Edit,
  Trash2,
  RefreshCw,
  Pill,
  X,
} from "lucide-react";

import MedicineForm from "@/components/medicines/MedicineForm";

import { getMedicines, createMedicine, updateMedicine, deleteMedicine } from "@/lib/medicine-api";

const currency = (value: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(value);

export default function MedicinesPage() {
  const [medicines, setMedicines] = useState<any[]>([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");

  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  const [showForm, setShowForm] = useState(false);
  const [selectedMedicine, setSelectedMedicine] = useState<any | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<any | null>(null);

  const loadMedicines = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const result = await getMedicines();

      setMedicines(result.medicines || []);
      setTotal(result.pagination?.total || 0);
      setTotalPages(Math.max(1, result.pagination?.totalPages || 1));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load medicines");
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  // Load medicines (authentication is handled by dashboard/layout.tsx)
  useEffect(() => {
    void loadMedicines();
  }, [loadMedicines]);

  const handleSearch = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  };

  const handleCreate = async (data: any) => {
    setSaving(true);

    try {
      await createMedicine(data);
      setShowForm(false);
      setSelectedMedicine(null);
      await loadMedicines();
    } finally {
      setSaving(false);
    }
  };

  const handleUpdate = async (data: any) => {
    if (!selectedMedicine) return;

    setSaving(true);

    try {
      await updateMedicine(selectedMedicine._id, data);
      setShowForm(false);
      setSelectedMedicine(null);
      await loadMedicines();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;

    try {
      setSaving(true);

      await deleteMedicine(deleteTarget._id);

      setDeleteTarget(null);

      if (medicines.length === 1 && page > 1) {
        setPage((previous) => previous - 1);
      } else {
        await loadMedicines();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to delete medicine");
    } finally {
      setSaving(false);
    }
  };

  const openCreateForm = () => {
    setSelectedMedicine(null);
    setShowForm(true);
  };

  const openEditForm = (medicine: any) => {
    setSelectedMedicine(medicine);
    setShowForm(true);
  };

  const lowStockCount = medicines.filter(
    (medicine) => medicine.quantity <= medicine.reorderLevel,
  ).length;

  const expiredCount = medicines.filter(
    (medicine) => new Date(medicine.expiryDate).getTime() < Date.now(),
  ).length;

  const closeForm = () => {
    if (saving) return;

    setShowForm(false);
    setSelectedMedicine(null);
  };

  return (
    <>
      <div className="min-h-screen bg-slate-50 p-4 sm:p-6 lg:p-8">
        {/* PAGE HEADER */}
        <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="mb-2 flex items-center gap-2 text-sm text-slate-500">
              <span>Dashboard</span>
              <span>/</span>
              <span className="font-medium text-emerald-600">Medicines</span>
            </div>

            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Medicines
            </h1>

            <p className="mt-1 text-sm text-slate-500">Manage your pharmacy medicine inventory.</p>
          </div>

          <button
            onClick={openCreateForm}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-emerald-600/20 transition hover:bg-emerald-700"
          >
            <Plus size={18} />
            Add Medicine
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

        {/* STAT CARDS */}
        <div className="mb-7 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">Total Medicines</p>
                <h3 className="mt-2 text-2xl font-bold text-slate-900">{total}</h3>
              </div>
              <div className="rounded-xl bg-blue-50 p-3 text-blue-600">
                <Package size={23} />
              </div>
            </div>
            <p className="mt-3 text-xs text-slate-400">Total medicine records</p>
          </div>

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
            <p className="mt-3 text-xs text-slate-400">Medicines at reorder level or below</p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">Expired Medicines</p>
                <h3 className="mt-2 text-2xl font-bold text-red-600">{expiredCount}</h3>
              </div>
              <div className="rounded-xl bg-red-50 p-3 text-red-600">
                <CalendarClock size={23} />
              </div>
            </div>
            <p className="mt-3 text-xs text-slate-400">Based on medicines on this page</p>
          </div>
        </div>

        {/* TABLE CONTAINER */}
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col gap-4 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-bold text-slate-900">Medicine Inventory</h2>
              <p className="mt-1 text-xs text-slate-500">View and manage your medicine records</p>
            </div>

            <form onSubmit={handleSearch} className="flex w-full gap-2 sm:w-auto">
              <div className="relative flex-1 sm:w-72">
                <Search
                  size={17}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  value={searchInput}
                  onChange={(event) => setSearchInput(event.target.value)}
                  placeholder="Search medicines..."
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
          </div>

          {/* TABLE */}
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1050px] text-left">
              <thead className="bg-slate-50">
                <tr className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <th className="px-5 py-4">Medicine</th>
                  <th className="px-5 py-4">Category</th>
                  <th className="px-5 py-4">Batch No.</th>
                  <th className="px-5 py-4">Purchase</th>
                  <th className="px-5 py-4">Selling</th>
                  <th className="px-5 py-4">Quantity</th>
                  <th className="px-5 py-4">Expiry Date</th>
                  <th className="px-5 py-4">Status</th>
                  <th className="px-5 py-4 text-right">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan={9} className="px-5 py-16 text-center">
                      <RefreshCw size={24} className="mx-auto animate-spin text-emerald-600" />
                      <p className="mt-3 text-sm text-slate-500">Loading medicines...</p>
                    </td>
                  </tr>
                ) : medicines.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="px-5 py-16 text-center">
                      <Pill size={35} className="mx-auto text-slate-300" />
                      <p className="mt-3 font-semibold text-slate-700">No medicines found</p>
                      <p className="mt-1 text-sm text-slate-400">
                        Add your first medicine to get started.
                      </p>
                      <button
                        onClick={openCreateForm}
                        className="mt-4 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
                      >
                        Add Medicine
                      </button>
                    </td>
                  </tr>
                ) : (
                  medicines.map((medicine) => {
                    const isLowStock = medicine.quantity <= medicine.reorderLevel;

                    const isExpired = new Date(medicine.expiryDate).getTime() < Date.now();

                    return (
                      <tr key={medicine._id} className="transition hover:bg-slate-50/80">
                        <td className="px-5 py-4">
                          <p className="font-semibold text-slate-800">{medicine.name}</p>
                          <p className="mt-1 text-xs text-slate-400">
                            {medicine.brand || medicine.genericName || "—"}
                          </p>
                        </td>

                        <td className="px-5 py-4">
                          <span className="rounded-lg bg-blue-50 px-2.5 py-1.5 text-xs font-medium text-blue-700">
                            {medicine.category}
                          </span>
                        </td>

                        <td className="px-5 py-4 text-sm text-slate-600">{medicine.batchNumber}</td>

                        <td className="px-5 py-4 text-sm text-slate-600">
                          {currency(medicine.purchasePrice)}
                        </td>

                        <td className="px-5 py-4 text-sm font-semibold text-slate-800">
                          {currency(medicine.sellingPrice)}
                        </td>

                        <td className="px-5 py-4">
                          <span className="font-semibold text-slate-800">{medicine.quantity}</span>
                          <span className="ml-1 text-xs text-slate-400">{medicine.unit}</span>
                        </td>

                        <td className="px-5 py-4 text-sm text-slate-600">
                          {new Date(medicine.expiryDate).toLocaleDateString("en-IN")}
                        </td>

                        <td className="px-5 py-4">
                          {isExpired ? (
                            <span className="rounded-full bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-600">
                              Expired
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

                        <td className="px-5 py-4">
                          <div className="flex justify-end gap-2">
                            <button
                              onClick={() => openEditForm(medicine)}
                              title="Edit medicine"
                              className="rounded-lg border border-slate-200 p-2 text-blue-600 transition hover:bg-blue-50"
                            >
                              <Edit size={16} />
                            </button>

                            <button
                              onClick={() => setDeleteTarget(medicine)}
                              title="Delete medicine"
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
              Showing {medicines.length} of {total} medicines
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

        {/* ADD / EDIT MODAL */}
        {showForm && (
          <MedicineForm
            medicine={selectedMedicine}
            onClose={closeForm}
            onSubmit={selectedMedicine ? handleUpdate : handleCreate}
          />
        )}

        {/* DELETE CONFIRMATION */}
        {deleteTarget && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm">
            <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-red-50 text-red-600">
                <Trash2 size={23} />
              </div>

              <h3 className="text-lg font-bold text-slate-900">Delete Medicine?</h3>

              <p className="mt-2 text-sm leading-6 text-slate-500">
                Are you sure you want to delete{" "}
                <span className="font-semibold text-slate-800">{deleteTarget.name}</span>? This
                action cannot be undone.
              </p>

              <div className="mt-6 flex justify-end gap-3">
                <button
                  disabled={saving}
                  onClick={() => setDeleteTarget(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>

                <button
                  disabled={saving}
                  onClick={handleDelete}
                  className="rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50"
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
