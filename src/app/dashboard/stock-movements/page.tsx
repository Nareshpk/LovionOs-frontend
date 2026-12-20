"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  ArrowDownLeft,
  ArrowUpRight,
  RefreshCw,
  Search,
  Filter,
  CalendarDays,
  Package,
  TrendingUp,
  TrendingDown,
  Plus,
  X,
  Eye,
  ChevronLeft,
  ChevronRight,
  Loader2,
  AlertCircle,
  ClipboardList,
  Pill,
  FileText,
  Clock,
  ArrowLeftRight,
} from "lucide-react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

type MovementType =
  | "PURCHASE"
  | "SALE"
  | "SALE_RETURN"
  | "PURCHASE_RETURN"
  | "ADJUSTMENT_IN"
  | "ADJUSTMENT_OUT"
  | "DAMAGED"
  | "EXPIRED";

interface Medicine {
  _id: string;
  name?: string;
  genericName?: string;
  brand?: string;
  category?: string;
}

interface Inventory {
  _id: string;
  batchNumber?: string;
  expiryDate?: string;
  quantity?: number;
  medicineId?: Medicine | string;
}

interface StockMovement {
  _id: string;
  inventoryId: Inventory | string;
  medicineId: Medicine | string;
  movementType: MovementType;
  quantity: number;
  previousStock: number;
  newStock: number;
  referenceId?: string;
  referenceType?: string;
  notes?: string;
  createdBy?: {
    username?: string;
    email?: string;
  };
  createdAt: string;
}

interface InventoryOption {
  _id: string;
  batchNumber?: string;
  quantity: number;
  medicineName: string;
  expiryDate?: string;
}

interface Pagination {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

interface Summary {
  totalMovements: number;
  stockIn: number;
  stockOut: number;
  netStockChange: number;
  purchaseCount: number;
  salesCount: number;
}

const emptySummary: Summary = {
  totalMovements: 0,
  stockIn: 0,
  stockOut: 0,
  netStockChange: 0,
  purchaseCount: 0,
  salesCount: 0,
};

const movementLabels: Record<MovementType, string> = {
  PURCHASE: "Purchase",
  SALE: "Sale",
  SALE_RETURN: "Sale Return",
  PURCHASE_RETURN: "Purchase Return",
  ADJUSTMENT_IN: "Adjustment In",
  ADJUSTMENT_OUT: "Adjustment Out",
  DAMAGED: "Damaged",
  EXPIRED: "Expired",
};

const movementStyles: Record<MovementType, string> = {
  PURCHASE: "bg-emerald-50 text-emerald-700 border-emerald-200",
  SALE: "bg-blue-50 text-blue-700 border-blue-200",
  SALE_RETURN: "bg-cyan-50 text-cyan-700 border-cyan-200",
  PURCHASE_RETURN: "bg-orange-50 text-orange-700 border-orange-200",
  ADJUSTMENT_IN: "bg-violet-50 text-violet-700 border-violet-200",
  ADJUSTMENT_OUT: "bg-purple-50 text-purple-700 border-purple-200",
  DAMAGED: "bg-red-50 text-red-700 border-red-200",
  EXPIRED: "bg-rose-50 text-rose-700 border-rose-200",
};

const getMedicineName = (value: StockMovement["medicineId"]) => {
  if (value && typeof value === "object") {
    return value.name || value.genericName || "Unknown Medicine";
  }
  return "Medicine";
};

const getInventory = (value: StockMovement["inventoryId"]): Inventory | null => {
  return value && typeof value === "object" ? value : null;
};

const getMovementMedicineName = (movement: StockMovement) => {
  const directName = getMedicineName(movement.medicineId);
  if (directName !== "Medicine") return directName;

  const inventory = getInventory(movement.inventoryId);
  const medicine = inventory?.medicineId;

  if (medicine && typeof medicine === "object") {
    return medicine.name || medicine.genericName || "Unknown Medicine";
  }

  return "Unknown Medicine";
};

const formatDate = (value?: string) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const getToken = () => {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("pharmaos_token");
};

export default function StockMovementsPage() {
  const [movements, setMovements] = useState<StockMovement[]>([]);
  const [summary, setSummary] = useState<Summary>(emptySummary);
  const [pagination, setPagination] = useState<Pagination>({
    total: 0,
    page: 1,
    limit: 10,
    totalPages: 1,
  });

  const [inventory, setInventory] = useState<InventoryOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [movementType, setMovementType] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [page, setPage] = useState(1);

  const [showAdjustment, setShowAdjustment] = useState(false);
  const [selectedMovement, setSelectedMovement] = useState<StockMovement | null>(null);

  const [adjustment, setAdjustment] = useState({
    inventoryId: "",
    movementType: "ADJUSTMENT_IN" as "ADJUSTMENT_IN" | "ADJUSTMENT_OUT",
    quantity: "",
    notes: "",
  });

  const [adjustmentError, setAdjustmentError] = useState("");

  const selectedInventory = useMemo(
    () => inventory.find((item) => item._id === adjustment.inventoryId),
    [inventory, adjustment.inventoryId],
  );

  const requestHeaders = useCallback(() => {
    const token = getToken();

    return {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };
  }, []);

  const loadMovements = useCallback(async () => {
    const token = getToken();

    if (!token) {
      setError("Session expired. Please login again.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");

    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: "10",
      });

      if (search.trim()) params.set("search", search.trim());
      if (movementType) params.set("movementType", movementType);
      if (fromDate) params.set("fromDate", fromDate);
      if (toDate) params.set("toDate", toDate);

      const response = await fetch(`${API_URL}/stock-movements?${params.toString()}`, {
        headers: requestHeaders(),
        cache: "no-store",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to load stock movements");
      }

      setMovements(data.movements || []);
      setPagination(
        data.pagination || {
          total: 0,
          page: 1,
          limit: 10,
          totalPages: 1,
        },
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }, [page, search, movementType, fromDate, toDate, requestHeaders]);

  const loadSummary = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (fromDate) params.set("fromDate", fromDate);
      if (toDate) params.set("toDate", toDate);

      const response = await fetch(`${API_URL}/stock-movements/summary?${params.toString()}`, {
        headers: requestHeaders(),
        cache: "no-store",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to load summary");
      }

      setSummary({ ...emptySummary, ...(data.summary || {}) });
    } catch (err) {
      console.error("Stock movement summary:", err);
    }
  }, [fromDate, toDate, requestHeaders]);

  const loadInventory = useCallback(async () => {
    setAdjustmentError("");
    try {
      const response = await fetch(`${API_URL}/inventory?limit=100`, {
        headers: requestHeaders(),
        cache: "no-store",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to load inventory");
      }

      const records = Array.isArray(data)
        ? data
        : data.inventory || data.inventories || data.data || [];

      const mapped: InventoryOption[] = records.map((item: any) => {
        const medicine =
          item.medicineId && typeof item.medicineId === "object" ? item.medicineId : {};

        return {
          _id: item._id,
          batchNumber: item.batchNumber || "",
          quantity: Number(item.quantity || 0),
          medicineName:
            medicine.name || medicine.medicineName || item.medicineName || "Unknown Medicine",
          expiryDate: item.expiryDate,
        };
      });

      setInventory(mapped);
    } catch (err) {
      console.error("Inventory loading:", err);
      setAdjustmentError(err instanceof Error ? err.message : "Unable to load inventory");
    }
  }, [requestHeaders]);

  useEffect(() => {
    loadMovements();
  }, [loadMovements]);

  useEffect(() => {
    loadSummary();
  }, [loadSummary]);

  const handleSearch = (value: string) => {
    setSearch(value);
    setPage(1);
  };

  const handleFilterChange = (setter: (value: string) => void, value: string) => {
    setter(value);
    setPage(1);
  };

  const clearFilters = () => {
    setSearch("");
    setMovementType("");
    setFromDate("");
    setToDate("");
    setPage(1);
  };

  const openAdjustment = async () => {
    setAdjustmentError("");
    setAdjustment({
      inventoryId: "",
      movementType: "ADJUSTMENT_IN",
      quantity: "",
      notes: "",
    });

    await loadInventory();
    setShowAdjustment(true);
  };

  const handleAdjustmentSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setAdjustmentError("");

    const quantity = Number(adjustment.quantity);

    if (!adjustment.inventoryId) {
      setAdjustmentError("Please select a medicine batch");
      return;
    }

    if (!Number.isInteger(quantity) || quantity <= 0) {
      setAdjustmentError("Enter a valid quantity");
      return;
    }

    if (
      adjustment.movementType === "ADJUSTMENT_OUT" &&
      selectedInventory &&
      quantity > selectedInventory.quantity
    ) {
      setAdjustmentError("Adjustment quantity exceeds available stock");
      return;
    }

    const token = getToken();

    if (!token) {
      setAdjustmentError("Session expired. Please login again.");
      return;
    }

    setSaving(true);

    try {
      const response = await fetch(`${API_URL}/stock-movements/adjustment`, {
        method: "POST",
        headers: requestHeaders(),
        body: JSON.stringify({
          inventoryId: adjustment.inventoryId,
          movementType: adjustment.movementType,
          quantity,
          notes: adjustment.notes.trim(),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Stock adjustment failed");
      }

      setShowAdjustment(false);
      setPage(1);

      await Promise.all([loadMovements(), loadSummary()]);
    } catch (err) {
      setAdjustmentError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setSaving(false);
    }
  };

  const summaryCards = [
    {
      title: "Total Movements",
      value: summary.totalMovements,
      icon: Activity,
      iconStyle: "bg-blue-50 text-blue-600",
      description: "Recorded transactions",
    },
    {
      title: "Stock In",
      value: summary.stockIn,
      icon: ArrowDownLeft,
      iconStyle: "bg-emerald-50 text-emerald-600",
      description: "Units received",
    },
    {
      title: "Stock Out",
      value: summary.stockOut,
      icon: ArrowUpRight,
      iconStyle: "bg-orange-50 text-orange-600",
      description: "Units deducted",
    },
    {
      title: "Net Stock Change",
      value: summary.netStockChange,
      icon: TrendingUp,
      iconStyle: "bg-violet-50 text-violet-600",
      description: "Stock in minus stock out",
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50/80 p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-[1600px] space-y-6">
        {/* Header */}
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <div className="mb-2 flex items-center gap-2 text-sm font-medium text-slate-500">
              <span>Dashboard</span>
              <span>/</span>
              <span className="text-emerald-600">Stock Movements</span>
            </div>

            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Stock Movements
            </h1>

            <p className="mt-1 text-sm text-slate-500">
              Monitor every stock transaction and inventory change.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={() => {
                loadMovements();
                loadSummary();
              }}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50"
            >
              <RefreshCw size={16} />
              Refresh
            </button>

            <button
              onClick={openAdjustment}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-emerald-600/20 transition hover:bg-emerald-700"
            >
              <Plus size={17} />
              Stock Adjustment
            </button>
          </div>
        </div>

        {/* Summary cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {summaryCards.map((card) => {
            const Icon = card.icon;

            return (
              <div
                key={card.title}
                className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm font-medium text-slate-500">{card.title}</p>
                    <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-900">
                      {Number(card.value || 0).toLocaleString("en-IN")}
                    </h2>
                    <p className="mt-2 text-xs text-slate-400">{card.description}</p>
                  </div>

                  <div
                    className={`flex h-11 w-11 items-center justify-center rounded-xl ${card.iconStyle}`}
                  >
                    <Icon size={21} />
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Quick stats */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-4">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-emerald-50 p-3 text-emerald-600">
                <Package size={20} />
              </div>
              <div>
                <p className="text-sm font-medium text-slate-500">Purchase Transactions</p>
                <p className="text-xl font-bold text-slate-900">{summary.purchaseCount}</p>
              </div>
            </div>
            <TrendingUp className="text-emerald-500" size={20} />
          </div>

          <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-4">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-blue-50 p-3 text-blue-600">
                <ArrowLeftRight size={20} />
              </div>
              <div>
                <p className="text-sm font-medium text-slate-500">Sales Transactions</p>
                <p className="text-xl font-bold text-slate-900">{summary.salesCount}</p>
              </div>
            </div>
            <TrendingDown className="text-blue-500" size={20} />
          </div>
        </div>

        {/* Filters */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center gap-2">
            <Filter size={18} className="text-emerald-600" />
            <h3 className="font-semibold text-slate-900">Filter Movements</h3>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-5">
            <div className="relative xl:col-span-2">
              <Search
                size={17}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="text"
                value={search}
                onChange={(e) => handleSearch(e.target.value)}
                placeholder="Search medicine, batch, reference..."
                className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-4 text-sm outline-none transition focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-100"
              />
            </div>

            <select
              value={movementType}
              onChange={(e) => handleFilterChange(setMovementType, e.target.value)}
              className="h-11 rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-700 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
            >
              <option value="">All Movement Types</option>
              {Object.entries(movementLabels).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>

            <div className="relative">
              <CalendarDays
                size={16}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="date"
                value={fromDate}
                onChange={(e) => handleFilterChange(setFromDate, e.target.value)}
                className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-2 text-sm text-slate-600 outline-none focus:border-emerald-500"
              />
            </div>

            <div className="relative">
              <CalendarDays
                size={16}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="date"
                value={toDate}
                onChange={(e) => handleFilterChange(setToDate, e.target.value)}
                className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-2 text-sm text-slate-600 outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          <div className="mt-3 flex justify-end">
            <button
              onClick={clearFilters}
              className="text-sm font-semibold text-emerald-600 transition hover:text-emerald-700"
            >
              Clear filters
            </button>
          </div>
        </div>

        {/* Movement Table */}
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col justify-between gap-2 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center">
            <div>
              <h3 className="font-bold text-slate-900">Movement History</h3>
              <p className="mt-1 text-xs text-slate-500">{pagination.total} total records found</p>
            </div>

            <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
              <Clock size={15} />
              Latest transactions first
            </div>
          </div>

          {error && (
            <div className="m-5 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
              <AlertCircle size={17} />
              {error}
              <button onClick={loadMovements} className="ml-auto font-semibold underline">
                Retry
              </button>
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full min-w-[1100px] text-left">
              <thead>
                <tr className="bg-slate-50/80 text-xs uppercase tracking-wide text-slate-500">
                  <th className="px-5 py-4 font-semibold">Medicine</th>
                  <th className="px-5 py-4 font-semibold">Batch</th>
                  <th className="px-5 py-4 font-semibold">Movement Type</th>
                  <th className="px-5 py-4 text-right font-semibold">Quantity</th>
                  <th className="px-5 py-4 text-right font-semibold">Previous</th>
                  <th className="px-5 py-4 text-right font-semibold">New Stock</th>
                  <th className="px-5 py-4 font-semibold">Reference</th>
                  <th className="px-5 py-4 font-semibold">Date</th>
                  <th className="px-5 py-4 text-center font-semibold">Action</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan={9} className="px-5 py-16 text-center">
                      <div className="flex flex-col items-center gap-3 text-slate-400">
                        <Loader2 size={28} className="animate-spin text-emerald-600" />
                        <span className="text-sm">Loading movements...</span>
                      </div>
                    </td>
                  </tr>
                ) : movements.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="px-5 py-16 text-center">
                      <div className="flex flex-col items-center">
                        <div className="mb-3 rounded-2xl bg-slate-100 p-4 text-slate-400">
                          <ClipboardList size={28} />
                        </div>
                        <p className="font-semibold text-slate-700">No stock movements found</p>
                        <p className="mt-1 text-sm text-slate-400">
                          Transactions will appear here when stock changes.
                        </p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  movements.map((item) => {
                    const batch = getInventory(item.inventoryId);
                    const isIn = ["PURCHASE", "SALE_RETURN", "ADJUSTMENT_IN"].includes(
                      item.movementType,
                    );

                    return (
                      <tr key={item._id} className="transition hover:bg-slate-50/80">
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                              <Pill size={19} />
                            </div>
                            <div>
                              <p className="max-w-[210px] truncate text-sm font-semibold text-slate-800">
                                {getMovementMedicineName(item)}
                              </p>
                              <p className="mt-1 text-xs text-slate-400">
                                {item.createdBy?.username || "System"}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="px-5 py-4">
                          <span className="rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-semibold text-slate-600">
                            {batch?.batchNumber || "—"}
                          </span>
                        </td>

                        <td className="px-5 py-4">
                          <span
                            className={`inline-flex whitespace-nowrap rounded-full border px-2.5 py-1 text-xs font-semibold ${movementStyles[item.movementType]}`}
                          >
                            {movementLabels[item.movementType] || item.movementType}
                          </span>
                        </td>

                        <td className="px-5 py-4 text-right">
                          <span
                            className={`inline-flex items-center justify-end gap-1 text-sm font-bold ${
                              isIn ? "text-emerald-600" : "text-red-600"
                            }`}
                          >
                            {isIn ? "+" : "-"}
                            {item.quantity}
                          </span>
                        </td>

                        <td className="px-5 py-4 text-right text-sm font-medium text-slate-600">
                          {item.previousStock}
                        </td>

                        <td className="px-5 py-4 text-right">
                          <span className="text-sm font-bold text-slate-900">{item.newStock}</span>
                        </td>

                        <td className="px-5 py-4">
                          <span className="text-sm text-slate-600">{item.referenceId || "—"}</span>
                        </td>

                        <td className="px-5 py-4">
                          <span className="whitespace-nowrap text-xs text-slate-500">
                            {formatDate(item.createdAt)}
                          </span>
                        </td>

                        <td className="px-5 py-4 text-center">
                          <button
                            onClick={() => setSelectedMovement(item)}
                            title="View details"
                            className="rounded-lg border border-slate-200 p-2 text-slate-500 transition hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-600"
                          >
                            <Eye size={16} />
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="flex flex-col justify-between gap-3 border-t border-slate-100 px-5 py-4 sm:flex-row sm:items-center">
            <p className="text-sm text-slate-500">
              Showing{" "}
              <span className="font-semibold text-slate-800">
                {movements.length ? (page - 1) * 10 + 1 : 0}
              </span>
              {" - "}
              <span className="font-semibold text-slate-800">
                {(page - 1) * 10 + movements.length}
              </span>
              {" of "}
              <span className="font-semibold text-slate-800">{pagination.total}</span>
            </p>

            <div className="flex items-center gap-2">
              <button
                disabled={page <= 1 || loading}
                onClick={() => setPage((current) => Math.max(1, current - 1))}
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft size={17} />
              </button>

              <span className="px-2 text-sm font-semibold text-slate-700">
                {page} / {Math.max(1, pagination.totalPages)}
              </span>

              <button
                disabled={page >= pagination.totalPages || loading}
                onClick={() => setPage((current) => Math.min(pagination.totalPages, current + 1))}
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronRight size={17} />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Stock Adjustment Modal */}
      {showAdjustment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4 backdrop-blur-sm">
          <div className="my-auto w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-5">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Stock Adjustment</h2>
                <p className="mt-1 text-sm text-slate-500">Manually update inventory quantity.</p>
              </div>

              <button
                onClick={() => setShowAdjustment(false)}
                className="rounded-xl p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleAdjustmentSubmit} className="space-y-5 p-6">
              {adjustmentError && (
                <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                  <AlertCircle size={17} className="mt-0.5 shrink-0" />
                  {adjustmentError}
                </div>
              )}

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Select Medicine Batch
                </label>

                <select
                  value={adjustment.inventoryId}
                  onChange={(e) =>
                    setAdjustment((prev) => ({
                      ...prev,
                      inventoryId: e.target.value,
                    }))
                  }
                  required
                  className="h-12 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                >
                  <option value="">Choose medicine batch</option>
                  {inventory.map((item) => (
                    <option key={item._id} value={item._id}>
                      {item.medicineName} — {item.batchNumber || "No Batch"} ({item.quantity} units)
                    </option>
                  ))}
                </select>
              </div>

              {selectedInventory && (
                <div className="rounded-xl border border-emerald-100 bg-emerald-50/70 p-4">
                  <p className="text-sm font-semibold text-emerald-900">
                    {selectedInventory.medicineName}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-x-5 gap-y-2 text-xs text-emerald-800">
                    <span>Batch: {selectedInventory.batchNumber || "—"}</span>
                    <span>Current Stock: {selectedInventory.quantity}</span>
                  </div>
                </div>
              )}

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Adjustment Type
                </label>

                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      setAdjustment((prev) => ({
                        ...prev,
                        movementType: "ADJUSTMENT_IN",
                      }))
                    }
                    className={`flex items-center justify-center gap-2 rounded-xl border p-3 text-sm font-semibold transition ${
                      adjustment.movementType === "ADJUSTMENT_IN"
                        ? "border-emerald-500 bg-emerald-50 text-emerald-700 ring-2 ring-emerald-100"
                        : "border-slate-200 text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    <ArrowDownLeft size={17} />
                    Stock In
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setAdjustment((prev) => ({
                        ...prev,
                        movementType: "ADJUSTMENT_OUT",
                      }))
                    }
                    className={`flex items-center justify-center gap-2 rounded-xl border p-3 text-sm font-semibold transition ${
                      adjustment.movementType === "ADJUSTMENT_OUT"
                        ? "border-red-500 bg-red-50 text-red-700 ring-2 ring-red-100"
                        : "border-slate-200 text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    <ArrowUpRight size={17} />
                    Stock Out
                  </button>
                </div>
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">Quantity</label>
                <input
                  type="number"
                  min="1"
                  step="1"
                  value={adjustment.quantity}
                  onChange={(e) =>
                    setAdjustment((prev) => ({
                      ...prev,
                      quantity: e.target.value,
                    }))
                  }
                  placeholder="Enter quantity"
                  required
                  className="h-12 w-full rounded-xl border border-slate-200 px-4 text-sm outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Notes <span className="font-normal text-slate-400">(Optional)</span>
                </label>
                <textarea
                  rows={3}
                  maxLength={1000}
                  value={adjustment.notes}
                  onChange={(e) =>
                    setAdjustment((prev) => ({
                      ...prev,
                      notes: e.target.value,
                    }))
                  }
                  placeholder="Enter adjustment reason..."
                  className="w-full resize-none rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                />
              </div>

              <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => setShowAdjustment(false)}
                  disabled={saving}
                  className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving || !adjustment.inventoryId}
                  className="flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-emerald-600/20 transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {saving ? (
                    <>
                      <Loader2 size={17} className="animate-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Plus size={17} />
                      Save Adjustment
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Movement Details Modal */}
      {selectedMovement && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4 backdrop-blur-sm">
          <div className="my-auto w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-5">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Movement Details</h2>
                <p className="mt-1 text-xs text-slate-400">
                  Transaction ID: {selectedMovement._id}
                </p>
              </div>
              <button
                onClick={() => setSelectedMovement(null)}
                className="rounded-xl p-2 text-slate-400 hover:bg-slate-100"
              >
                <X size={20} />
              </button>
            </div>

            <div className="space-y-4 p-6">
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                  Medicine
                </p>
                <p className="mt-1 text-base font-bold text-slate-900">
                  {getMovementMedicineName(selectedMovement)}
                </p>
              </div>

              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                  Movement Type
                </p>
                <span
                  className={`mt-2 inline-flex rounded-full border px-3 py-1 text-xs font-semibold ${movementStyles[selectedMovement.movementType]}`}
                >
                  {movementLabels[selectedMovement.movementType]}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                {[
                  ["Quantity", selectedMovement.quantity],
                  ["Previous Stock", selectedMovement.previousStock],
                  ["New Stock", selectedMovement.newStock],
                  ["Batch Number", getInventory(selectedMovement.inventoryId)?.batchNumber || "—"],
                ].map(([label, value]) => (
                  <div key={label} className="rounded-xl border border-slate-100 bg-slate-50 p-4">
                    <p className="text-xs text-slate-500">{label}</p>
                    <p className="mt-1 text-lg font-bold text-slate-900">{value}</p>
                  </div>
                ))}
              </div>

              <div className="space-y-3 border-t border-slate-100 pt-4">
                <div className="flex items-start gap-3">
                  <FileText size={17} className="mt-0.5 text-slate-400" />
                  <div>
                    <p className="text-xs text-slate-400">Reference</p>
                    <p className="mt-1 text-sm font-medium text-slate-700">
                      {selectedMovement.referenceId || "No reference"}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Clock size={17} className="mt-0.5 text-slate-400" />
                  <div>
                    <p className="text-xs text-slate-400">Created At</p>
                    <p className="mt-1 text-sm font-medium text-slate-700">
                      {formatDate(selectedMovement.createdAt)}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <FileText size={17} className="mt-0.5 text-slate-400" />
                  <div>
                    <p className="text-xs text-slate-400">Notes</p>
                    <p className="mt-1 whitespace-pre-wrap text-sm text-slate-700">
                      {selectedMovement.notes || "No notes added"}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="border-t border-slate-100 px-6 py-4">
              <button
                onClick={() => setSelectedMovement(null)}
                className="w-full rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white transition hover:bg-slate-800"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
