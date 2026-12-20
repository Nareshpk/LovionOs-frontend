"use client";

import { useMemo, useState, type FormEvent } from "react";
import {
  X,
  Search,
  Package,
  CalendarDays,
  Bell,
  CheckCircle2,
  AlertCircle,
  Loader2,
  FileText,
} from "lucide-react";

import type {
  ExpiryAlert,
  ExpiryAlertInput,
  ExpiryAlertUpdateInput,
  ExpiryAlertStatus,
  InventoryOption,
} from "@/lib/expiry-alert-api";

interface Props {
  alert?: ExpiryAlert | null;
  inventory: InventoryOption[];
  onClose: () => void;
  onSubmit: (data: ExpiryAlertInput | ExpiryAlertUpdateInput) => Promise<void>;
}

const getMedicineName = (item: InventoryOption) => {
  if (typeof item.medicineId === "object" && item.medicineId !== null) {
    return item.medicineId.name || "Unknown Medicine";
  }

  return item.medicineName || "Unknown Medicine";
};

const getDaysLeft = (date: string) => {
  const expiry = new Date(date);
  const today = new Date();
  expiry.setHours(0, 0, 0, 0);
  today.setHours(0, 0, 0, 0);

  return Math.round((expiry.getTime() - today.getTime()) / 86400000);
};

export default function ExpiryAlertForm({ alert, inventory, onClose, onSubmit }: Props) {
  const isEdit = Boolean(alert);
  console.log(alert);

  const [inventoryId, setInventoryId] = useState(alert?.inventoryId || "");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<ExpiryAlertStatus>(alert?.status || "active");
  const [notes, setNotes] = useState(alert?.notes || "");
  const [reminderDate, setReminderDate] = useState(
    alert?.reminderDate ? alert.reminderDate.slice(0, 10) : "",
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const eligibleInventory = useMemo(
    () =>
      inventory.filter((item) => {
        if (!item.expiryDate || Number(item.quantity) <= 0) {
          return false;
        }
        const days = getDaysLeft(item.expiryDate);
        return Number.isFinite(days) && days <= 90;
      }),
    [inventory],
  );

  const filteredInventory = useMemo(() => {
    const term = search.trim().toLowerCase();

    if (!term) return eligibleInventory;

    return eligibleInventory.filter(
      (item) =>
        getMedicineName(item).toLowerCase().includes(term) ||
        (item.batchNumber || "").toLowerCase().includes(term),
    );
  }, [eligibleInventory, search]);

  const selectedInventory = eligibleInventory.find((item) => item._id === inventoryId);

  const inputClass =
    "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100";

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");

    if (!isEdit && !inventoryId) {
      setError("Please select an inventory batch.");
      return;
    }

    try {
      setLoading(true);

      if (isEdit) {
        await onSubmit({
          status,
          notes: notes.trim(),
          reminderDate: reminderDate || null,
        });
      } else {
        await onSubmit({
          inventoryId,
          notes: notes.trim(),
          reminderDate: reminderDate || null,
        });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to save alert");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-3 backdrop-blur-sm">
      <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-emerald-50 p-2.5 text-emerald-600">
              <Bell size={21} />
            </div>
            <div>
              <h2 className="font-bold text-slate-900">
                {isEdit ? "Edit Expiry Alert" : "Create Expiry Alert"}
              </h2>
              <p className="text-xs text-slate-500">
                {isEdit
                  ? "Update alert information"
                  : "Select an inventory batch to create an alert"}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto p-5">
          {!isEdit ? (
            <>
              <div className="mb-4">
                <h3 className="text-lg font-bold text-slate-900">Select Medicine Batch</h3>
                <p className="mt-1 text-sm text-slate-500">
                  Search and select a batch expiring within 90 days
                </p>
              </div>

              <div className="relative">
                <Search
                  size={19}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search medicine or batch number..."
                  className={`${inputClass} bg-slate-50 pl-10`}
                />
              </div>

              <div className="mt-4 grid max-h-64 grid-cols-1 gap-3 overflow-y-auto sm:grid-cols-2 lg:grid-cols-3">
                {filteredInventory.map((item) => {
                  const selected = inventoryId === item._id;
                  const days = getDaysLeft(item.expiryDate);

                  return (
                    <button
                      key={item._id}
                      type="button"
                      onClick={() => setInventoryId(item._id)}
                      className={`rounded-xl border p-4 text-left transition ${
                        selected
                          ? "border-emerald-500 bg-emerald-50 shadow-sm"
                          : "border-slate-200 hover:border-emerald-300 hover:shadow-sm"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <h4 className="line-clamp-2 text-sm font-semibold text-slate-900">
                          {getMedicineName(item)}
                        </h4>

                        {selected && (
                          <CheckCircle2 size={18} className="shrink-0 text-emerald-600" />
                        )}
                      </div>

                      <p className="mt-2 text-xs text-slate-500">
                        Batch: {item.batchNumber || "N/A"}
                      </p>

                      <p className="mt-1 text-xs text-slate-500">
                        Expiry: {new Date(item.expiryDate).toLocaleDateString("en-IN")}
                      </p>

                      <div className="mt-4 flex items-center justify-between">
                        <span className="rounded-lg bg-slate-100 px-2 py-1 text-xs font-bold text-slate-700">
                          {item.quantity} left
                        </span>

                        <span
                          className={`text-xs font-bold ${
                            days < 0
                              ? "text-red-600"
                              : days <= 7
                                ? "text-orange-600"
                                : "text-amber-600"
                          }`}
                        >
                          {days < 0 ? "Expired" : `${days} days left`}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>

              {filteredInventory.length === 0 && (
                <div className="py-10 text-center">
                  <Package size={36} className="mx-auto text-slate-300" />
                  <p className="mt-3 text-sm font-semibold text-slate-700">
                    No eligible inventory batches found
                  </p>
                </div>
              )}

              {selectedInventory && (
                <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
                  <p className="text-xs font-semibold text-emerald-700">Selected Batch</p>
                  <p className="mt-1 font-bold text-slate-900">
                    {getMedicineName(selectedInventory)}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">{selectedInventory.batchNumber}</p>
                </div>
              )}
            </>
          ) : (
            <div className="rounded-xl border border-slate-100 bg-slate-50 p-4">
              <div className="flex items-center gap-3">
                <Package className="text-emerald-600" size={22} />
                <div>
                  <p className="font-bold text-slate-900">{alert?.medicineName}</p>
                  <p className="mt-1 text-xs text-slate-500">Batch: {alert?.batchNumber}</p>
                </div>
              </div>
            </div>
          )}

          <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2">
            {isEdit && (
              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Alert Status
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as ExpiryAlertStatus)}
                  className={inputClass}
                >
                  <option value="active">Active</option>
                  <option value="dismissed">Dismissed</option>
                  <option value="resolved">Resolved</option>
                </select>
              </div>
            )}

            <div>
              <label className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-700">
                <CalendarDays size={16} />
                Reminder Date
              </label>
              <input
                type="date"
                value={reminderDate}
                onChange={(e) => setReminderDate(e.target.value)}
                className={inputClass}
              />
            </div>
          </div>

          <div className="mt-5">
            <label className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-700">
              <FileText size={16} />
              Notes
            </label>
            <textarea
              rows={3}
              maxLength={1000}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Additional notes (optional)"
              className={`${inputClass} resize-none`}
            />
          </div>

          {error && (
            <div className="mt-4 flex items-start gap-2 rounded-xl bg-red-50 p-3 text-sm text-red-700">
              <AlertCircle size={18} className="shrink-0" />
              {error}
            </div>
          )}

          <div className="mt-6 flex justify-end gap-3 border-t border-slate-100 pt-5">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={loading || (!isEdit && !inventoryId)}
              className="flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-slate-300"
            >
              {loading ? (
                <Loader2 size={17} className="animate-spin" />
              ) : (
                <CheckCircle2 size={17} />
              )}
              {loading ? "Saving..." : isEdit ? "Update Alert" : "Create Alert"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
