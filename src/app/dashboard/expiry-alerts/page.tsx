"use client";

import { useCallback, useEffect, useState } from "react";

import {
  BellRing,
  Plus,
  RefreshCw,
  Search,
  Filter,
  AlertTriangle,
  ShieldAlert,
  CalendarClock,
  Clock3,
  CheckCircle2,
  XCircle,
  Package,
} from "lucide-react";

import ExpiryAlertForm from "@/components/expiry-alerts/ExpiryAlertForm";
import ExpiryAlertTable from "@/components/expiry-alerts/ExpiryAlertTable";
import ExpiryAlertDetails from "@/components/expiry-alerts/ExpiryAlertDetails";

import { API_URL } from "@/lib/api";

import {
  getExpiryAlerts,
  getExpiryAlertSummary,
  createExpiryAlert,
  updateExpiryAlert,
  deleteExpiryAlert,
  generateExpiryAlerts,
  type ExpiryAlert,
  type ExpiryAlertInput,
  type ExpiryAlertUpdateInput,
  type ExpiryAlertStatus,
  type ExpiryAlertLevel,
  type ExpiryAlertSummary,
  type ExpiryAlertPagination,
  type InventoryOption,
} from "@/lib/expiry-alert-api";

const emptySummary: ExpiryAlertSummary = {
  totalAlerts: 0,
  activeAlerts: 0,
  expired: 0,
  critical: 0,
  warning: 0,
  upcoming: 0,
};

const emptyPagination: ExpiryAlertPagination = {
  total: 0,
  page: 1,
  limit: 10,
  totalPages: 0,
};

const summaryCards = [
  {
    key: "totalAlerts",
    label: "Total Alerts",
    icon: BellRing,
    color: "bg-emerald-50 text-emerald-600",
    subtitle: "All expiry records",
  },
  {
    key: "expired",
    label: "Expired",
    icon: XCircle,
    color: "bg-red-50 text-red-600",
    subtitle: "Already expired",
  },
  {
    key: "critical",
    label: "Critical",
    icon: ShieldAlert,
    color: "bg-orange-50 text-orange-600",
    subtitle: "Within 7 days",
  },
  {
    key: "warning",
    label: "Warning",
    icon: AlertTriangle,
    color: "bg-amber-50 text-amber-600",
    subtitle: "Within 30 days",
  },
  {
    key: "upcoming",
    label: "Upcoming",
    icon: CalendarClock,
    color: "bg-blue-50 text-blue-600",
    subtitle: "Within 90 days",
  },
] as const;

export default function ExpiryAlertsPage() {
  const [alerts, setAlerts] = useState<ExpiryAlert[]>([]);
  const [inventory, setInventory] = useState<InventoryOption[]>([]);
  const [summary, setSummary] = useState<ExpiryAlertSummary>(emptySummary);
  const [pagination, setPagination] = useState<ExpiryAlertPagination>(emptyPagination);

  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<ExpiryAlertStatus | "">("");
  const [levelFilter, setLevelFilter] = useState<ExpiryAlertLevel | "">("");
  const [page, setPage] = useState(1);

  const [showForm, setShowForm] = useState(false);
  const [selectedAlert, setSelectedAlert] = useState<ExpiryAlert | null>(null);
  const [viewAlert, setViewAlert] = useState<ExpiryAlert | null>(null);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadAlerts = useCallback(async () => {
    try {
      setLoading(true);

      const result = await getExpiryAlerts({
        page,
        limit: 10,
        search,
        status: statusFilter,
        alertLevel: levelFilter,
      });

      setAlerts(result.alerts);
      setPagination(result.pagination);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load expiry alerts");
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter, levelFilter]);

  const loadSummary = useCallback(async () => {
    try {
      const result = await getExpiryAlertSummary();
      setSummary(result);
    } catch (err) {
      console.error("Expiry summary error:", err);
    }
  }, []);

  const loadInventory = useCallback(async () => {
    try {
      const token = localStorage.getItem("pharmaos_token");

      const response = await fetch(`${API_URL}/inventory?limit=100`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
        cache: "no-store",
      });

      const data = await response.json();

      if (!response.ok || data.success === false) {
        throw new Error(data.message || "Unable to load inventory");
      }

      const records: any[] = Array.isArray(data)
        ? data
        : data.inventory || data.inventories || data.data || [];

      const mapped: InventoryOption[] = records.map((item) => {
        const medicine =
          typeof item.medicineId === "object" ? item.medicineId : item.medicine || {};

        return {
          _id: item._id,
          medicineId: item.medicineId,
          medicineName:
            item.medicineName ||
            medicine?.medicineName ||
            medicine?.name ||
            medicine?.productName ||
            "Unknown Medicine",
          batchNumber: item.batchNumber || "",
          quantity: Number(item.quantity || 0),
          expiryDate: item.expiryDate,
        };
      });

      setInventory(mapped);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load inventory");
    }
  }, []);

  useEffect(() => {
    void loadAlerts();
  }, [loadAlerts]);

  useEffect(() => {
    void loadSummary();
    void loadInventory();
  }, [loadSummary, loadInventory]);

  const refreshData = async () => {
    await Promise.all([loadAlerts(), loadSummary()]);
  };

  const handleSave = async (data: ExpiryAlertInput | ExpiryAlertUpdateInput) => {
    if (selectedAlert) {
      await updateExpiryAlert(selectedAlert._id, data as ExpiryAlertUpdateInput);
      setSuccess("Expiry alert updated successfully");
    } else {
      await createExpiryAlert(data as ExpiryAlertInput);
      setSuccess("Expiry alert created successfully");
    }

    setError("");
    setShowForm(false);
    setSelectedAlert(null);

    if (page !== 1) {
      setPage(1);
    } else {
      await refreshData();
    }

    await loadSummary();
  };

  const handleDelete = async (alert: ExpiryAlert) => {
    if (!window.confirm(`Delete expiry alert for ${alert.medicineName}?`)) {
      return;
    }

    try {
      await deleteExpiryAlert(alert._id);
      setSuccess("Expiry alert deleted successfully");
      setError("");

      if (alerts.length === 1 && page > 1) {
        setPage(page - 1);
      } else {
        await refreshData();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to delete alert");
    }
  };

  const handleDismiss = async (alert: ExpiryAlert) => {
    try {
      await updateExpiryAlert(alert._id, {
        status: "dismissed",
      });
      setSuccess("Expiry alert dismissed successfully");
      setError("");
      await refreshData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to dismiss alert");
    }
  };

  const handleGenerate = async () => {
    try {
      setGenerating(true);
      setError("");
      setSuccess("");

      const result = await generateExpiryAlerts();

      setSuccess(`${result.created} created, ${result.updated} updated, ${result.skipped} skipped`);

      await refreshData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to generate expiry alerts");
    } finally {
      setGenerating(false);
    }
  };

  return (
    <>
      <div className="space-y-6 p-4 sm:p-6">
        {/* HEADER */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-emerald-50 p-3 text-emerald-600">
                <BellRing size={23} />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-slate-900">Expiry Alerts</h1>
                <p className="mt-1 text-sm text-slate-500">
                  Monitor medicine expiry dates and inventory batches.
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={handleGenerate}
              disabled={generating}
              className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
            >
              <RefreshCw size={16} className={generating ? "animate-spin" : ""} />
              {generating ? "Generating..." : "Generate Alerts"}
            </button>

            <button
              type="button"
              onClick={() => {
                setSelectedAlert(null);
                setShowForm(true);
              }}
              className="flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
            >
              <Plus size={17} />
              Create Alert
            </button>
          </div>
        </div>

        {/* SUCCESS */}
        {success && (
          <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">
            <span className="flex items-center gap-2">
              <CheckCircle2 size={18} />
              {success}
            </span>
            <button onClick={() => setSuccess("")}>✕</button>
          </div>
        )}

        {/* ERROR */}
        {error && (
          <div className="flex items-center justify-between rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <span className="flex items-center gap-2">
              <AlertTriangle size={18} />
              {error}
            </span>
            <button onClick={() => setError("")}>✕</button>
          </div>
        )}

        {/* SUMMARY CARDS */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
          {summaryCards.map((card) => {
            const Icon = card.icon;

            return (
              <div
                key={card.key}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:shadow-md"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm font-medium text-slate-500">{card.label}</p>
                    <h3 className="mt-3 text-3xl font-bold text-slate-900">{summary[card.key]}</h3>
                  </div>

                  <div className={`rounded-xl p-3 ${card.color}`}>
                    <Icon size={21} />
                  </div>
                </div>

                <p className="mt-3 text-xs text-slate-400">{card.subtitle}</p>
              </div>
            );
          })}
        </div>

        {/* ACTIVE ALERTS */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-100 bg-emerald-50 p-5">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-white p-3 text-emerald-600">
              <Clock3 size={21} />
            </div>
            <div>
              <h3 className="font-bold text-slate-900">Active Expiry Alerts</h3>
              <p className="mt-1 text-sm text-slate-500">Medicine batches requiring attention</p>
            </div>
          </div>

          <span className="text-3xl font-bold text-emerald-700">{summary.activeAlerts}</span>
        </div>

        {/* SEARCH AND FILTERS */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center gap-2">
            <Filter size={18} className="text-emerald-600" />
            <h2 className="font-bold text-slate-900">Search & Filters</h2>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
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
                placeholder="Search medicine or batch..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-4 text-sm outline-none focus:border-emerald-500 focus:bg-white"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as ExpiryAlertStatus | "");
                setPage(1);
              }}
              className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none focus:border-emerald-500"
            >
              <option value="">All Statuses</option>
              <option value="active">Active</option>
              <option value="dismissed">Dismissed</option>
              <option value="resolved">Resolved</option>
            </select>

            <select
              value={levelFilter}
              onChange={(e) => {
                setLevelFilter(e.target.value as ExpiryAlertLevel | "");
                setPage(1);
              }}
              className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none focus:border-emerald-500"
            >
              <option value="">All Alert Levels</option>
              <option value="expired">Expired</option>
              <option value="critical">Critical</option>
              <option value="warning">Warning</option>
              <option value="upcoming">Upcoming</option>
            </select>
          </div>
        </div>

        {/* TABLE */}
        <ExpiryAlertTable
          alerts={alerts}
          pagination={pagination}
          loading={loading}
          onPageChange={setPage}
          onView={setViewAlert}
          onEdit={(alert) => {
            setSelectedAlert(alert);
            setShowForm(true);
          }}
          onDismiss={handleDismiss}
          onDelete={handleDelete}
        />

        {/* INFORMATION */}
        <div className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-4">
          <Package size={19} className="mt-0.5 shrink-0 text-emerald-600" />
          <p className="text-sm leading-6 text-slate-500">
            Expiry alerts are generated from inventory batch expiry dates. Use Generate Alerts to
            detect newly expiring medicines and refresh existing alert information.
          </p>
        </div>
      </div>

      {/* CREATE / EDIT */}
      {showForm && (
        <ExpiryAlertForm
          key={selectedAlert?._id || "new"}
          alert={selectedAlert}
          inventory={inventory}
          onClose={() => {
            setShowForm(false);
            setSelectedAlert(null);
          }}
          onSubmit={handleSave}
        />
      )}

      {/* DETAILS */}
      {viewAlert && (
        <ExpiryAlertDetails
          alert={viewAlert}
          onClose={() => setViewAlert(null)}
          onEdit={(alert) => {
            setViewAlert(null);
            setSelectedAlert(alert);
            setShowForm(true);
          }}
        />
      )}
    </>
  );
}
