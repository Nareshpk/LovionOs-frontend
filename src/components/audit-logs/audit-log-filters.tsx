"use client";

import { Search, SlidersHorizontal, X } from "lucide-react";
import type { AuditFilters } from "@/lib/audit-logs-api";

interface Props {
  filters: AuditFilters;
  onChange: (filters: AuditFilters) => void;
  onReset: () => void;
}

const inputClass =
  "h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10";

export default function AuditLogFilters({ filters, onChange, onReset }: Props) {
  const update = (key: keyof AuditFilters, value: string) => {
    onChange({ ...filters, [key]: value, page: 1 });
  };

  const hasFilters = Boolean(
    filters.search || filters.action || filters.module ||
    filters.status || filters.startDate || filters.endDate
  );

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">
          <SlidersHorizontal className="h-4 w-4 text-emerald-700" />
          Filter activity
        </div>
        {hasFilters && (
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 transition hover:text-emerald-700"
          >
            <X className="h-3.5 w-3.5" /> Clear filters
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-6">
        <div className="relative sm:col-span-2 xl:col-span-2">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={filters.search || ""}
            onChange={(e) => update("search", e.target.value)}
            placeholder="Search user, activity, module..."
            className={`${inputClass} pl-9`}
          />
        </div>

        <select
          value={filters.action || ""}
          onChange={(e) => update("action", e.target.value)}
          className={inputClass}
          aria-label="Filter by action"
        >
          <option value="">All actions</option>
          {["CREATE", "UPDATE", "DELETE", "VIEW", "LOGIN", "LOGOUT", "EXPORT", "APPROVE", "REJECT", "OTHER"].map((item) => (
            <option key={item} value={item}>{item}</option>
          ))}
        </select>

        <select
          value={filters.module || ""}
          onChange={(e) => update("module", e.target.value)}
          className={inputClass}
          aria-label="Filter by module"
        >
          <option value="">All modules</option>
          {["PATIENTS", "STAFF", "PHARMACY", "MEDICINES", "BILLING", "PAYMENTS", "INSURANCE", "REFUNDS", "ACCOUNTS", "DEPARTMENTS", "AUTH"].map((item) => (
            <option key={item} value={item}>{item}</option>
          ))}
        </select>

        <select
          value={filters.status || ""}
          onChange={(e) => update("status", e.target.value)}
          className={inputClass}
          aria-label="Filter by status"
        >
          <option value="">All statuses</option>
          <option value="SUCCESS">Success</option>
          <option value="FAILED">Failed</option>
        </select>

        <div className="grid grid-cols-2 gap-2 sm:col-span-2 xl:col-span-6 xl:grid-cols-6">
          <label className="text-xs font-medium text-slate-500 xl:col-span-2">
            From
            <input
              type="date"
              value={filters.startDate || ""}
              onChange={(e) => update("startDate", e.target.value)}
              className={`${inputClass} mt-1`}
            />
          </label>
          <label className="text-xs font-medium text-slate-500 xl:col-span-2">
            To
            <input
              type="date"
              value={filters.endDate || ""}
              onChange={(e) => update("endDate", e.target.value)}
              className={`${inputClass} mt-1`}
            />
          </label>
        </div>
      </div>
    </section>
  );
}
