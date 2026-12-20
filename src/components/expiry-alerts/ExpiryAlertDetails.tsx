"use client";

import { X, Package, CalendarDays, Clock3, Bell, FileText, Hash, Pencil } from "lucide-react";

import type { ExpiryAlert } from "@/lib/expiry-alert-api";

interface Props {
  alert: ExpiryAlert;
  onClose: () => void;
  onEdit?: (alert: ExpiryAlert) => void;
}

const formatDate = (date?: string) =>
  date
    ? new Date(date).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "long",
        year: "numeric",
      })
    : "Not scheduled";

export default function ExpiryAlertDetails({ alert, onClose, onEdit }: Props) {
  const details = [
    {
      label: "Batch Number",
      value: alert.batchNumber,
      icon: Hash,
    },
    {
      label: "Expiry Date",
      value: formatDate(alert.expiryDate),
      icon: CalendarDays,
    },
    {
      label: "Available Stock",
      value: `${alert.availableQuantity} Units`,
      icon: Package,
    },
    {
      label: "Days Remaining",
      value:
        alert.daysRemaining < 0
          ? `${Math.abs(alert.daysRemaining)} days overdue`
          : `${alert.daysRemaining} days`,
      icon: Clock3,
    },
    {
      label: "Reminder Date",
      value: formatDate(alert.reminderDate),
      icon: Bell,
    },
    {
      label: "Created Date",
      value: formatDate(alert.createdAt),
      icon: CalendarDays,
    },
  ];

  const levelColors = {
    expired: "bg-red-50 text-red-700",
    critical: "bg-orange-50 text-orange-700",
    warning: "bg-amber-50 text-amber-700",
    upcoming: "bg-blue-50 text-blue-700",
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-3 backdrop-blur-sm">
      <div className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-emerald-50 p-2.5 text-emerald-600">
              <Bell size={21} />
            </div>
            <div>
              <h2 className="font-bold text-slate-900">Expiry Alert Details</h2>
              <p className="text-xs text-slate-500">{alert.batchNumber}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X size={20} />
          </button>
        </div>

        <div className="overflow-y-auto p-5">
          <div className="rounded-xl border border-slate-100 bg-slate-50 p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="rounded-xl bg-emerald-50 p-3 text-emerald-600">
                  <Package size={24} />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900">{alert.medicineName}</h3>
                  <p className="mt-1 text-sm text-slate-500">Batch: {alert.batchNumber}</p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${levelColors[alert.alertLevel]}`}
                >
                  {alert.alertLevel}
                </span>
                <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold capitalize text-slate-600">
                  {alert.status}
                </span>
              </div>
            </div>
          </div>

          <h3 className="mb-3 mt-6 font-bold text-slate-900">Batch Information</h3>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {details.map(({ label, value, icon: Icon }) => (
              <div key={label} className="rounded-xl border border-slate-100 bg-slate-50 p-4">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase text-slate-500">
                  <Icon size={15} />
                  {label}
                </div>
                <p className="mt-2 font-bold text-slate-900">{value}</p>
              </div>
            ))}
          </div>

          <div className="mt-6 rounded-xl border border-slate-100 p-4">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase text-slate-500">
              <FileText size={15} />
              Notes
            </div>
            <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-700">
              {alert.notes || "No additional notes available."}
            </p>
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

          {onEdit && (
            <button
              type="button"
              onClick={() => onEdit(alert)}
              className="flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
            >
              <Pencil size={16} />
              Edit Alert
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
