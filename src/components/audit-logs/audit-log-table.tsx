"use client";

import {
  Activity, ArrowDownRight, ArrowUpRight, CheckCircle2,
  ChevronLeft, ChevronRight, CircleAlert, Eye, FileSearch,
} from "lucide-react";
import type { AuditLog, AuditPagination } from "@/lib/audit-logs-api";

interface Props {
  logs: AuditLog[];
  pagination: AuditPagination | null;
  loading: boolean;
  onPageChange: (page: number) => void;
  onSelect: (log: AuditLog) => void;
}

const actionStyles: Record<string, string> = {
  CREATE: "bg-emerald-50 text-emerald-700 ring-emerald-600/15",
  UPDATE: "bg-blue-50 text-blue-700 ring-blue-600/15",
  DELETE: "bg-rose-50 text-rose-700 ring-rose-600/15",
  VIEW: "bg-slate-100 text-slate-700 ring-slate-500/15",
  LOGIN: "bg-violet-50 text-violet-700 ring-violet-600/15",
  LOGOUT: "bg-amber-50 text-amber-700 ring-amber-600/15",
  EXPORT: "bg-cyan-50 text-cyan-700 ring-cyan-600/15",
  APPROVE: "bg-teal-50 text-teal-700 ring-teal-600/15",
  REJECT: "bg-orange-50 text-orange-700 ring-orange-600/15",
};

function formatDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit", month: "short", year: "numeric",
    hour: "2-digit", minute: "2-digit",
  }).format(date);
}

function initials(name?: string) {
  if (!name) return "U";
  return name.split(" ").filter(Boolean).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
}

export default function AuditLogTable({
  logs, pagination, loading, onPageChange, onSelect,
}: Props) {
  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
        <div>
          <h2 className="text-sm font-bold text-slate-900">Activity history</h2>
          <p className="mt-1 text-xs text-slate-500">A chronological record of actions performed in your hospital</p>
        </div>
        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
          {pagination?.total ?? logs.length} records
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[900px] text-left">
          <thead className="bg-slate-50/80">
            <tr className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              <th className="px-5 py-3">Activity</th>
              <th className="px-5 py-3">User</th>
              <th className="px-5 py-3">Module</th>
              <th className="px-5 py-3">Status</th>
              <th className="px-5 py-3">Date & time</th>
              <th className="px-5 py-3 text-right">Details</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              Array.from({ length: 6 }).map((_, index) => (
                <tr key={index}>
                  {Array.from({ length: 6 }).map((__, cell) => (
                    <td key={cell} className="px-5 py-5">
                      <div className="h-4 animate-pulse rounded bg-slate-100" />
                    </td>
                  ))}
                </tr>
              ))
            ) : logs.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-5 py-16 text-center">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                    <FileSearch className="h-6 w-6" />
                  </div>
                  <p className="mt-3 text-sm font-semibold text-slate-700">No activity found</p>
                  <p className="mt-1 text-xs text-slate-500">Try changing your filters or date range.</p>
                </td>
              </tr>
            ) : logs.map((log) => (
              <tr key={log._id} className="group transition hover:bg-emerald-50/30">
                <td className="px-5 py-4">
                  <div className="flex items-start gap-3">
                    <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
                      <Activity className="h-4 w-4" />
                    </div>
                    <div className="max-w-[340px]">
                      <span className={`inline-flex rounded-md px-2 py-1 text-[10px] font-bold tracking-wide ring-1 ring-inset ${actionStyles[log.action] || "bg-slate-100 text-slate-600 ring-slate-500/10"}`}>
                        {log.action}
                      </span>
                      <p className="mt-1.5 truncate text-sm font-medium text-slate-800" title={log.description}>
                        {log.description}
                      </p>
                      {log.entityId && <p className="mt-0.5 text-[11px] text-slate-400">ID: {log.entityId}</p>}
                    </div>
                  </div>
                </td>
                <td className="px-5 py-4">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-[11px] font-bold text-emerald-800">
                      {initials(log.userName)}
                    </div>
                    <div className="min-w-0">
                      <p className="max-w-[150px] truncate text-sm font-semibold text-slate-800">{log.userName || "Unknown user"}</p>
                      <p className="max-w-[150px] truncate text-xs text-slate-400">{log.userEmail || log.userRole || "—"}</p>
                    </div>
                  </div>
                </td>
                <td className="px-5 py-4">
                  <span className="rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-semibold text-slate-600">
                    {log.module}
                  </span>
                </td>
                <td className="px-5 py-4">
                  {log.status === "SUCCESS" ? (
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                      <CheckCircle2 className="h-4 w-4" /> Success
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-700">
                      <CircleAlert className="h-4 w-4" /> Failed
                    </span>
                  )}
                  {log.statusCode && <p className="mt-1 text-[10px] text-slate-400">HTTP {log.statusCode}</p>}
                </td>
                <td className="whitespace-nowrap px-5 py-4 text-xs text-slate-500">{formatDate(log.createdAt)}</td>
                <td className="px-5 py-4 text-right">
                  <button
                    type="button"
                    onClick={() => onSelect(log)}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-600 transition hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-700"
                  >
                    <Eye className="h-3.5 w-3.5" /> View
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-5 py-4">
        <p className="text-xs text-slate-500">
          {pagination && pagination.total > 0
            ? `Showing ${(pagination.page - 1) * pagination.limit + 1}–${Math.min(pagination.page * pagination.limit, pagination.total)} of ${pagination.total}`
            : "Showing 0 records"}
        </p>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={!pagination?.hasPreviousPage || loading}
            onClick={() => onPageChange((pagination?.page || 1) - 1)}
            className="inline-flex h-9 items-center gap-1 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronLeft className="h-4 w-4" /> Previous
          </button>
          <span className="min-w-16 text-center text-xs font-semibold text-slate-600">
            {pagination?.page || 1} / {Math.max(1, pagination?.totalPages || 1)}
          </span>
          <button
            type="button"
            disabled={!pagination?.hasNextPage || loading}
            onClick={() => onPageChange((pagination?.page || 1) + 1)}
            className="inline-flex h-9 items-center gap-1 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Next <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </section>
  );
}
