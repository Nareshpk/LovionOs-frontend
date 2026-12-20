"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity, AlertTriangle, ArrowDownToLine, CheckCircle2,
  ClipboardList, RefreshCw, ShieldCheck, TrendingUp,
} from "lucide-react";
import AuditLogFilters from "./audit-log-filters";
import AuditLogTable from "./audit-log-table";
import AuditLogDetails from "./audit-log-details";
import {
  fetchAuditLogs, fetchAuditLogSummary,
  type AuditFilters, type AuditLog, type AuditPagination, type AuditSummary,
} from "@/lib/audit-logs-api";

const EMPTY_FILTERS: AuditFilters = { page: 1, limit: 20 };

function StatCard({
  title, value, subtitle, icon: Icon, tone,
}: {
  title: string; value: number | string; subtitle: string;
  icon: typeof Activity; tone: "green" | "blue" | "rose" | "slate";
}) {
  const tones = {
    green: "bg-emerald-50 text-emerald-700",
    blue: "bg-blue-50 text-blue-700",
    rose: "bg-rose-50 text-rose-700",
    slate: "bg-slate-100 text-slate-700",
  };
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-slate-500">{title}</p>
          <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900">{value.toLocaleString("en-IN")}</p>
          <p className="mt-1 text-[11px] text-slate-400">{subtitle}</p>
        </div>
        <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${tones[tone]}`}>
          <Icon className="h-5 w-5" />
        </div>
      </div>
    </div>
  );
}

export default function AuditLogsView() {
  const [filters, setFilters] = useState<AuditFilters>(EMPTY_FILTERS);
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [pagination, setPagination] = useState<AuditPagination | null>(null);
  const [summary, setSummary] = useState<AuditSummary | null>(null);
  const [selectedLog, setSelectedLog] = useState<AuditLog | null>(null);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [summaryLoading, setSummaryLoading] = useState(true);
  const [error, setError] = useState("");

  const loadLogs = useCallback(async (currentFilters: AuditFilters) => {
    setLoading(true);
    setError("");
    try {
      const result = await fetchAuditLogs(currentFilters);
      setLogs(result.logs || []);
      setPagination(result.pagination || null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load audit logs");
      setLogs([]);
      setPagination(null);
    } finally {
      setLoading(false);
    }
  }, []);

  const loadSummary = useCallback(async () => {
    setSummaryLoading(true);
    try {
      const result = await fetchAuditLogSummary();
      setSummary(result.summary);
    } catch {
      setSummary(null);
    } finally {
      setSummaryLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadLogs(filters);
  }, [filters, loadLogs]);

  useEffect(() => {
    void loadSummary();
  }, [loadSummary]);

  const handleFiltersChange = (next: AuditFilters) => setFilters({ ...next, page: 1 });
  const resetFilters = () => setFilters(EMPTY_FILTERS);

  const exportCsv = () => {
    if (!logs.length) return;
    const columns = ["createdAt", "action", "module", "description", "userName", "userEmail", "status", "statusCode", "ipAddress"];
    const escape = (value: unknown) => `"${String(value ?? "").replace(/"/g, '""')}"`;
    const rows = [
      columns.join(","),
      ...logs.map((log) => columns.map((key) => escape(log[key as keyof AuditLog])).join(",")),
    ];
    const blob = new Blob([rows.join("\r\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `pharmaos-audit-logs-${new Date().toISOString().slice(0, 10)}.csv`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const cards = useMemo(() => [
    { title: "Total activities", value: summary?.total ?? 0, subtitle: "All recorded events", icon: ClipboardList, tone: "slate" as const },
    { title: "Successful", value: summary?.successful ?? 0, subtitle: "Completed operations", icon: CheckCircle2, tone: "green" as const },
    { title: "Failed activities", value: summary?.failed ?? 0, subtitle: "Operations needing review", icon: AlertTriangle, tone: "rose" as const },
    { title: "Action types", value: summary?.actionSummary?.length ?? 0, subtitle: "Distinct activity categories", icon: ShieldCheck, tone: "blue" as const },
  ], [summary]);

  return (
    <main className="min-h-screen bg-[#f7f9fc] px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-[1600px] space-y-6">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-emerald-700">
              <span className="h-2 w-2 rounded-full bg-emerald-500" /> Security & compliance
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Audit Logs</h1>
            <p className="mt-1.5 max-w-2xl text-sm text-slate-500">
              Track user activity, monitor system changes, and maintain a clear operational history.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => { void loadLogs(filters); void loadSummary(); }}
              disabled={loading || summaryLoading}
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-600 shadow-sm transition hover:border-emerald-200 hover:text-emerald-700 disabled:opacity-50"
            >
              <RefreshCw className={`h-4 w-4 ${(loading || summaryLoading) ? "animate-spin" : ""}`} />
              Refresh
            </button>
            <button
              type="button"
              onClick={exportCsv}
              disabled={!logs.length}
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-emerald-700 px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <ArrowDownToLine className="h-4 w-4" /> Export CSV
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {cards.map((card) => (
            <StatCard key={card.title} {...card} value={summaryLoading ? "—" : card.value} />
          ))}
        </div>

        {error && (
          <div className="flex flex-col gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2"><AlertTriangle className="h-4 w-4 shrink-0" /> {error}</div>
            <button onClick={() => void loadLogs(filters)} className="font-semibold underline underline-offset-2">Try again</button>
          </div>
        )}

        <AuditLogFilters filters={filters} onChange={handleFiltersChange} onReset={resetFilters} />

        <AuditLogTable
          logs={logs}
          pagination={pagination}
          loading={loading}
          onPageChange={(page) => setFilters((current) => ({ ...current, page }))}
          onSelect={(log) => { setSelectedLog(log); setDetailsOpen(true); }}
        />

        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-100 bg-emerald-50/70 px-4 py-3">
          <div className="flex items-center gap-2 text-xs text-emerald-900">
            <ShieldCheck className="h-4 w-4" />
            <span className="font-semibold">Audit trail protection</span>
            <span className="hidden text-emerald-800/70 sm:inline">Activity records are intended for review and accountability.</span>
          </div>
          <span className="text-[11px] font-medium text-emerald-800">PharmaOS Security</span>
        </div>
      </div>

      <AuditLogDetails
        log={selectedLog}
        open={detailsOpen}
        onClose={() => setDetailsOpen(false)}
      />
    </main>
  );
}
