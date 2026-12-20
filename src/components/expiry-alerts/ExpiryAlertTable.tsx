"use client";

import {
  Eye,
  Pencil,
  Trash2,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  AlertTriangle,
  Clock3,
  Package,
} from "lucide-react";

import type { ExpiryAlert, ExpiryAlertPagination, ExpiryAlertLevel } from "@/lib/expiry-alert-api";

interface ExpiryAlertTableProps {
  alerts: ExpiryAlert[];
  pagination: ExpiryAlertPagination;
  loading?: boolean;
  onPageChange: (page: number) => void;
  onView: (alert: ExpiryAlert) => void;
  onEdit: (alert: ExpiryAlert) => void;
  onDismiss: (alert: ExpiryAlert) => void;
  onDelete: (alert: ExpiryAlert) => void;
}

const levelStyles: Record<ExpiryAlertLevel, string> = {
  expired: "bg-red-50 text-red-700",
  critical: "bg-orange-50 text-orange-700",
  warning: "bg-amber-50 text-amber-700",
  upcoming: "bg-blue-50 text-blue-700",
};

const statusStyles = {
  active: "bg-emerald-50 text-emerald-700",
  dismissed: "bg-slate-100 text-slate-600",
  resolved: "bg-blue-50 text-blue-700",
};

const formatDate = (value: string) =>
  new Date(value).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

export default function ExpiryAlertTable({
  alerts,
  pagination,
  loading = false,
  onPageChange,
  onView,
  onEdit,
  onDismiss,
  onDelete,
}: ExpiryAlertTableProps) {
  const page = pagination.page || 1;
  const totalPages = pagination.totalPages || 0;

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-5">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Expiry Alerts</h2>
          <p className="mt-1 text-sm text-slate-500">{pagination.total} total expiry records</p>
        </div>

        <div className="rounded-lg bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700">
          {pagination.total} Alerts
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[900px] text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-5 py-4">Medicine</th>
              <th className="px-5 py-4">Batch</th>
              <th className="px-5 py-4">Expiry Date</th>
              <th className="px-5 py-4">Stock</th>
              <th className="px-5 py-4">Days Left</th>
              <th className="px-5 py-4">Alert Level</th>
              <th className="px-5 py-4">Status</th>
              <th className="px-5 py-4 text-right">Actions</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr>
                <td colSpan={8} className="px-5 py-12 text-center text-slate-500">
                  Loading expiry alerts...
                </td>
              </tr>
            ) : alerts.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-5 py-14 text-center">
                  <Package size={38} className="mx-auto text-slate-300" />
                  <p className="mt-3 font-semibold text-slate-700">No expiry alerts found</p>
                  <p className="mt-1 text-sm text-slate-400">
                    Expiry alert records will appear here
                  </p>
                </td>
              </tr>
            ) : (
              alerts.map((alert) => (
                <tr key={alert._id} className="transition hover:bg-slate-50/70">
                  <td className="px-5 py-4">
                    <p className="font-bold text-slate-900">{alert.medicineName}</p>
                    <p className="mt-1 text-xs text-slate-400">{formatDate(alert.createdAt)}</p>
                  </td>

                  <td className="px-5 py-4 font-medium text-slate-600">{alert.batchNumber}</td>

                  <td className="px-5 py-4 text-slate-600">{formatDate(alert.expiryDate)}</td>

                  <td className="px-5 py-4">
                    <span className="rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-semibold text-slate-700">
                      {alert.availableQuantity} Qty
                    </span>
                  </td>

                  <td className="px-5 py-4">
                    <span
                      className={`font-semibold ${
                        alert.daysRemaining < 0
                          ? "text-red-600"
                          : alert.daysRemaining <= 7
                            ? "text-orange-600"
                            : "text-slate-700"
                      }`}
                    >
                      {alert.daysRemaining < 0
                        ? `${Math.abs(alert.daysRemaining)} overdue`
                        : `${alert.daysRemaining} days`}
                    </span>
                  </td>

                  <td className="px-5 py-4">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${levelStyles[alert.alertLevel]}`}
                    >
                      {alert.alertLevel === "expired" || alert.alertLevel === "critical" ? (
                        <AlertTriangle size={13} />
                      ) : (
                        <Clock3 size={13} />
                      )}
                      {alert.alertLevel}
                    </span>
                  </td>

                  <td className="px-5 py-4">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${statusStyles[alert.status]}`}
                    >
                      {alert.status}
                    </span>
                  </td>

                  <td className="px-5 py-4">
                    <div className="flex justify-end gap-1">
                      <button
                        type="button"
                        title="View alert"
                        onClick={() => onView(alert)}
                        className="rounded-lg p-2 text-slate-500 hover:bg-blue-50 hover:text-blue-600"
                      >
                        <Eye size={17} />
                      </button>

                      <button
                        type="button"
                        title="Edit alert"
                        onClick={() => onEdit(alert)}
                        className="rounded-lg p-2 text-slate-500 hover:bg-emerald-50 hover:text-emerald-600"
                      >
                        <Pencil size={17} />
                      </button>

                      {alert.status === "active" && (
                        <button
                          type="button"
                          title="Dismiss alert"
                          onClick={() => onDismiss(alert)}
                          className="rounded-lg p-2 text-slate-500 hover:bg-orange-50 hover:text-orange-600"
                        >
                          <CheckCircle2 size={17} />
                        </button>
                      )}

                      <button
                        type="button"
                        title="Delete alert"
                        onClick={() => onDelete(alert)}
                        className="rounded-lg p-2 text-slate-500 hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 size={17} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-5 py-4">
        <p className="text-sm text-slate-500">
          Page {page} of {totalPages || 1}
        </p>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={page <= 1 || loading}
            onClick={() => onPageChange(page - 1)}
            className="flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronLeft size={16} />
            Previous
          </button>

          <button
            type="button"
            disabled={page >= totalPages || loading || totalPages === 0}
            onClick={() => onPageChange(page + 1)}
            className="flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Next
            <ChevronRight size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}
