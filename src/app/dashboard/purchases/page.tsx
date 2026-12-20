"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

import {
  Search,
  ShoppingCart,
  PackageCheck,
  Clock,
  Wallet,
  Edit,
  Trash2,
  RefreshCw,
  X,
  Truck,
  Eye,
  Plus,
} from "lucide-react";

import { getPurchases, deletePurchase, receivePurchase, type Purchase } from "@/lib/purchase-api";

const currency = (value: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value || 0));

const getStatusClass = (status: string) => {
  const styles: Record<string, string> = {
    draft: "bg-amber-50 text-amber-700",
    received: "bg-emerald-50 text-emerald-700",
    cancelled: "bg-red-50 text-red-600",
    paid: "bg-emerald-50 text-emerald-700",
    partial: "bg-amber-50 text-amber-700",
    unpaid: "bg-red-50 text-red-600",
  };

  return styles[status] || "bg-slate-100 text-slate-600";
};

export default function PurchasesPage() {
  const router = useRouter();

  const [purchases, setPurchases] = useState<Purchase[]>([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [paymentStatus, setPaymentStatus] = useState("");

  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  const [deleteTarget, setDeleteTarget] = useState<Purchase | null>(null);
  const [viewTarget, setViewTarget] = useState<Purchase | null>(null);

  // -----------------------------------------
  // LOAD PURCHASES
  // -----------------------------------------

  const loadPurchases = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const result = await getPurchases({
        page,
        limit: 10,
        search,
        status,
        paymentStatus,
      });

      setPurchases(Array.isArray(result.purchases) ? result.purchases : []);

      setTotal(result.pagination?.total || 0);
      setTotalPages(Math.max(1, result.pagination?.totalPages || 1));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load purchases");
    } finally {
      setLoading(false);
    }
  }, [page, search, status, paymentStatus]);

  useEffect(() => {
    void loadPurchases();
  }, [loadPurchases]);

  // -----------------------------------------
  // NAVIGATION
  // -----------------------------------------

  const openCreateForm = () => {
    router.push("/dashboard/purchases/new");
  };

  const openEditForm = (item: Purchase) => {
    router.push(`/dashboard/purchases/${item._id}/edit`);
  };

  // -----------------------------------------
  // SEARCH
  // -----------------------------------------

  const handleSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    setPage(1);
    setSearch(searchInput.trim());
  };

  // -----------------------------------------
  // FILTERS
  // -----------------------------------------

  const handleStatusChange = (value: string) => {
    setPage(1);
    setStatus(value);
  };

  const handlePaymentChange = (value: string) => {
    setPage(1);
    setPaymentStatus(value);
  };

  // -----------------------------------------
  // DELETE PURCHASE
  // -----------------------------------------

  const handleDelete = async () => {
    if (!deleteTarget) return;

    try {
      setSaving(true);
      setError("");

      await deletePurchase(deleteTarget._id);

      setDeleteTarget(null);

      if (purchases.length === 1 && page > 1) {
        setPage((previous) => previous - 1);
      } else {
        await loadPurchases();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to delete purchase");
    } finally {
      setSaving(false);
    }
  };

  // -----------------------------------------
  // RECEIVE PURCHASE
  // -----------------------------------------

  const handleReceive = async (purchase: Purchase) => {
    const confirmed = window.confirm(
      `Receive purchase ${purchase.purchaseNumber}?\n\nThe stock will be added to Inventory.`,
    );

    if (!confirmed) return;

    try {
      setSaving(true);
      setError("");

      await receivePurchase(purchase._id);

      await loadPurchases();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to receive purchase");
    } finally {
      setSaving(false);
    }
  };

  // -----------------------------------------
  // SUMMARY
  // -----------------------------------------

  const receivedCount = purchases.filter((item) => item.status === "received").length;

  const draftCount = purchases.filter((item) => item.status === "draft").length;

  const totalPurchaseAmount = purchases.reduce(
    (sum, item) => sum + Number(item.grandTotal || 0),
    0,
  );

  // -----------------------------------------
  // PAGE UI
  // -----------------------------------------

  return (
    <>
      <div className="min-h-screen bg-slate-50 p-4 sm:p-6 lg:p-8">
        {/* HEADER */}

        <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="mb-2 flex items-center gap-2 text-sm text-slate-500">
              <span>Dashboard</span>
              <span>/</span>
              <span className="font-medium text-emerald-600">Purchases</span>
            </div>

            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Purchase Management
            </h1>

            <p className="mt-1 text-sm text-slate-500">
              Manage supplier purchases, invoices and stock receiving.
            </p>
          </div>

          <button
            type="button"
            onClick={openCreateForm}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-emerald-600/20 transition hover:bg-emerald-700"
          >
            <Plus size={18} />
            New Purchase
          </button>
        </div>

        {/* ERROR */}

        {error && (
          <div className="mb-5 flex items-center justify-between rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            <span>{error}</span>

            <button
              type="button"
              onClick={() => setError("")}
              className="rounded-lg p-1 hover:bg-red-100"
            >
              <X size={16} />
            </button>
          </div>
        )}

        {/* SUMMARY CARDS */}

        <div className="mb-7 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">Total Purchases</p>

                <h3 className="mt-2 text-2xl font-bold text-slate-900">{total}</h3>
              </div>

              <div className="rounded-xl bg-blue-50 p-3 text-blue-600">
                <ShoppingCart size={23} />
              </div>
            </div>

            <p className="mt-3 text-xs text-slate-400">Total purchase records</p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">Received Purchases</p>

                <h3 className="mt-2 text-2xl font-bold text-emerald-600">{receivedCount}</h3>
              </div>

              <div className="rounded-xl bg-emerald-50 p-3 text-emerald-600">
                <PackageCheck size={23} />
              </div>
            </div>

            <p className="mt-3 text-xs text-slate-400">Received records on current page</p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">Draft Purchases</p>

                <h3 className="mt-2 text-2xl font-bold text-amber-600">{draftCount}</h3>
              </div>

              <div className="rounded-xl bg-amber-50 p-3 text-amber-600">
                <Clock size={23} />
              </div>
            </div>

            <p className="mt-3 text-xs text-slate-400">Pending receiving on current page</p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">Purchase Value</p>

                <h3 className="mt-2 text-xl font-bold text-slate-900">
                  {currency(totalPurchaseAmount)}
                </h3>
              </div>

              <div className="rounded-xl bg-violet-50 p-3 text-violet-600">
                <Wallet size={23} />
              </div>
            </div>

            <p className="mt-3 text-xs text-slate-400">Current page purchase value</p>
          </div>
        </div>

        {/* PURCHASE TABLE */}

        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          {/* TOOLBAR */}

          <div className="flex flex-col gap-4 border-b border-slate-100 p-5 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 className="font-bold text-slate-900">Purchase Records</h2>

              <p className="mt-1 text-xs text-slate-500">View and manage your supplier purchases</p>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row">
              <form onSubmit={handleSearch} className="flex gap-2">
                <div className="relative flex-1 sm:w-64">
                  <Search
                    size={17}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                  />

                  <input
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                    placeholder="Search purchase or supplier..."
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

              <select
                value={status}
                onChange={(e) => handleStatusChange(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-emerald-500"
              >
                <option value="">All Purchases</option>
                <option value="draft">Draft</option>
                <option value="received">Received</option>
                <option value="cancelled">Cancelled</option>
              </select>

              <select
                value={paymentStatus}
                onChange={(e) => handlePaymentChange(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-emerald-500"
              >
                <option value="">All Payments</option>
                <option value="paid">Paid</option>
                <option value="partial">Partial</option>
                <option value="unpaid">Unpaid</option>
              </select>

              <button
                type="button"
                onClick={loadPurchases}
                title="Refresh purchases"
                className="rounded-xl border border-slate-200 px-3 py-2.5 text-slate-600 transition hover:bg-slate-50"
              >
                <RefreshCw size={17} className={loading ? "animate-spin" : ""} />
              </button>
            </div>
          </div>

          {/* TABLE */}

          <div className="overflow-x-auto">
            <table className="w-full min-w-[1150px] text-left">
              <thead className="bg-slate-50">
                <tr className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <th className="px-5 py-4">Purchase No.</th>
                  <th className="px-5 py-4">Supplier</th>
                  <th className="px-5 py-4">Purchase Date</th>
                  <th className="px-5 py-4">Items</th>
                  <th className="px-5 py-4">Grand Total</th>
                  <th className="px-5 py-4">Paid</th>
                  <th className="px-5 py-4">Payment</th>
                  <th className="px-5 py-4">Status</th>
                  <th className="px-5 py-4 text-right">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan={9} className="px-5 py-16 text-center">
                      <RefreshCw size={24} className="mx-auto animate-spin text-emerald-600" />

                      <p className="mt-3 text-sm text-slate-500">Loading purchases...</p>
                    </td>
                  </tr>
                ) : purchases.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="px-5 py-16 text-center">
                      <ShoppingCart size={36} className="mx-auto text-slate-300" />

                      <p className="mt-3 font-semibold text-slate-700">No purchases found</p>

                      <p className="mt-1 text-sm text-slate-400">
                        Create your first purchase to get started.
                      </p>

                      <button
                        type="button"
                        onClick={openCreateForm}
                        className="mt-4 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
                      >
                        New Purchase
                      </button>
                    </td>
                  </tr>
                ) : (
                  purchases.map((item) => (
                    <tr key={item._id} className="transition hover:bg-slate-50/80">
                      <td className="px-5 py-4">
                        <p className="font-semibold text-slate-800">{item.purchaseNumber}</p>

                        <p className="mt-1 text-xs text-slate-400">
                          {item.supplierInvoiceNumber || "No invoice"}
                        </p>
                      </td>

                      <td className="px-5 py-4 text-sm text-slate-600">{item.supplierName}</td>

                      <td className="px-5 py-4 text-sm text-slate-600">
                        {new Date(item.purchaseDate).toLocaleDateString("en-IN")}
                      </td>

                      <td className="px-5 py-4">
                        <span className="font-semibold text-slate-800">
                          {item.items?.length || 0}
                        </span>

                        <span className="ml-1 text-xs text-slate-400">items</span>
                      </td>

                      <td className="px-5 py-4 text-sm font-semibold text-slate-800">
                        {currency(item.grandTotal)}
                      </td>

                      <td className="px-5 py-4 text-sm text-slate-600">
                        {currency(item.paidAmount)}
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`rounded-full px-3 py-1.5 text-xs font-semibold capitalize ${getStatusClass(
                            item.paymentStatus,
                          )}`}
                        >
                          {item.paymentStatus}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`rounded-full px-3 py-1.5 text-xs font-semibold capitalize ${getStatusClass(
                            item.status,
                          )}`}
                        >
                          {item.status}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setViewTarget(item)}
                            title="View purchase"
                            className="rounded-lg border border-slate-200 p-2 text-slate-600 transition hover:bg-slate-50"
                          >
                            <Eye size={16} />
                          </button>

                          {item.status === "draft" && (
                            <>
                              <button
                                type="button"
                                onClick={() => openEditForm(item)}
                                title="Edit purchase"
                                className="rounded-lg border border-slate-200 p-2 text-blue-600 transition hover:bg-blue-50"
                              >
                                <Edit size={16} />
                              </button>

                              <button
                                type="button"
                                onClick={() => handleReceive(item)}
                                disabled={saving}
                                title="Receive purchase"
                                className="rounded-lg border border-slate-200 p-2 text-emerald-600 transition hover:bg-emerald-50 disabled:opacity-50"
                              >
                                <Truck size={16} />
                              </button>

                              <button
                                type="button"
                                onClick={() => setDeleteTarget(item)}
                                disabled={saving}
                                title="Delete purchase"
                                className="rounded-lg border border-slate-200 p-2 text-red-600 transition hover:bg-red-50 disabled:opacity-50"
                              >
                                <Trash2 size={16} />
                              </button>
                            </>
                          )}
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
              Showing {purchases.length} of {total} purchases
            </p>

            <div className="flex items-center gap-2">
              <button
                type="button"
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
                type="button"
                disabled={page >= totalPages || loading}
                onClick={() => setPage((previous) => previous + 1)}
                className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        </div>

        {/* DELETE CONFIRMATION */}

        {deleteTarget && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm">
            <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-red-50 text-red-600">
                <Trash2 size={23} />
              </div>

              <h3 className="text-lg font-bold text-slate-900">Delete Purchase?</h3>

              <p className="mt-2 text-sm leading-6 text-slate-500">
                Are you sure you want to delete purchase{" "}
                <span className="font-semibold text-slate-800">{deleteTarget.purchaseNumber}</span>?
              </p>

              <div className="mt-6 flex justify-end gap-3">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setDeleteTarget(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>

                <button
                  type="button"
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

        {/* PURCHASE DETAILS */}

        {viewTarget && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/50 p-3 backdrop-blur-sm sm:p-5">
            <div className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
              <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 sm:px-7">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">Purchase Details</h2>

                  <p className="mt-1 text-xs text-slate-500">{viewTarget.purchaseNumber}</p>
                </div>

                <button
                  type="button"
                  onClick={() => setViewTarget(null)}
                  className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="flex-1 space-y-5 overflow-y-auto p-5 sm:p-7">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Detail label="Supplier" value={viewTarget.supplierName} />

                  <Detail label="Invoice Number" value={viewTarget.supplierInvoiceNumber || "—"} />

                  <Detail
                    label="Purchase Date"
                    value={new Date(viewTarget.purchaseDate).toLocaleDateString("en-IN")}
                  />

                  <Detail label="Purchase Status" value={viewTarget.status} />
                </div>

                {/* ITEMS TABLE */}

                <div className="overflow-x-auto rounded-xl border border-slate-200">
                  <table className="w-full min-w-[600px] text-left">
                    <thead className="bg-slate-50">
                      <tr className="text-xs font-semibold uppercase text-slate-500">
                        <th className="px-4 py-3">Medicine</th>
                        <th className="px-4 py-3">Batch</th>
                        <th className="px-4 py-3">Expiry</th>
                        <th className="px-4 py-3 text-right">Quantity</th>
                        <th className="px-4 py-3 text-right">Price</th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-slate-100">
                      {viewTarget.items?.map((item, index) => (
                        <tr key={item._id || index}>
                          <td className="px-4 py-3 text-sm font-medium text-slate-800">
                            {item.medicineName || "Medicine"}
                          </td>

                          <td className="px-4 py-3 text-sm text-slate-600">{item.batchNumber}</td>

                          <td className="px-4 py-3 text-sm text-slate-600">
                            {new Date(item.expiryDate).toLocaleDateString("en-IN")}
                          </td>

                          <td className="px-4 py-3 text-right text-sm text-slate-600">
                            {item.quantity} + {item.freeQuantity || 0}
                          </td>

                          <td className="px-4 py-3 text-right text-sm font-medium text-slate-800">
                            {currency(item.purchasePrice)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* TOTALS */}

                <div className="ml-auto max-w-sm space-y-3 rounded-xl bg-slate-50 p-4 text-sm">
                  <Detail label="Subtotal" value={currency(viewTarget.subtotal)} />

                  <Detail label="Tax Amount" value={currency(viewTarget.taxAmount)} />

                  <Detail label="Discount" value={currency(viewTarget.discountAmount)} />

                  <div className="border-t border-slate-200 pt-3">
                    <Detail label="Grand Total" value={currency(viewTarget.grandTotal)} bold />
                  </div>

                  <Detail label="Paid Amount" value={currency(viewTarget.paidAmount)} />

                  <Detail
                    label="Balance"
                    value={currency(Math.max(0, viewTarget.grandTotal - viewTarget.paidAmount))}
                    bold
                  />
                </div>

                {viewTarget.notes && (
                  <div>
                    <p className="text-sm font-semibold text-slate-700">Notes</p>

                    <p className="mt-1 text-sm text-slate-500">{viewTarget.notes}</p>
                  </div>
                )}
              </div>

              <div className="flex justify-end border-t border-slate-100 bg-slate-50 px-5 py-4 sm:px-7">
                <button
                  type="button"
                  onClick={() => setViewTarget(null)}
                  className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
}

// -----------------------------------------
// DETAIL COMPONENT
// -----------------------------------------

function Detail({ label, value, bold = false }: { label: string; value: string; bold?: boolean }) {
  return (
    <div>
      <p className="text-xs text-slate-500">{label}</p>

      <p
        className={`mt-1 text-sm ${
          bold ? "font-bold text-slate-900" : "font-medium text-slate-700"
        }`}
      >
        {value}
      </p>
    </div>
  );
}
