
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { ElementType } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowDownRight,
  BadgeCheck,
  CalendarDays,
  Clock3,
  FileText,
  PlusCircle,
  RefreshCw,
  Wallet,
} from "lucide-react";

import RefundShell from "./refund-shell";
import RefundList from "./refund-list";

import {
  getRefunds,
  getRefundSummary,
  money,
  type RefundRecord,
  type RefundSummary,
} from "@/lib/refund-api";

function Stat({
  title,
  value,
  hint,
  icon: Icon,
  tone,
}: {
  title: string;
  value: string;
  hint: string;
  icon: ElementType;
  tone: string;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium text-slate-500">
            {title}
          </p>

          <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
            {value}
          </p>

          <p className="mt-1 text-xs text-slate-400">
            {hint}
          </p>
        </div>

        <div
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${tone}`}
        >
          <Icon size={20} />
        </div>
      </div>
    </div>
  );
}

function SummaryCard({
  title,
  value,
  description,
  icon: Icon,
  iconStyle,
}: {
  title: string;
  value: string;
  description: string;
  icon: ElementType;
  iconStyle: string;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all duration-200 hover:shadow-md">
      <div className="flex items-center gap-2 text-sm font-semibold text-slate-500">
        <div
          className={`flex h-9 w-9 items-center justify-center rounded-xl ${iconStyle}`}
        >
          <Icon size={17} />
        </div>

        {title}
      </div>

      <p className="mt-3 text-2xl font-bold tracking-tight text-slate-900">
        {value}
      </p>

      <p className="mt-1 text-xs text-slate-400">
        {description}
      </p>
    </div>
  );
}

export default function RefundDashboard() {
  const [summary, setSummary] = useState<RefundSummary | null>(null);
  const [rows, setRows] = useState<RefundRecord[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");

  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [summaryResponse, listResponse] = await Promise.all([
        getRefundSummary(),
        getRefunds({
          page,
          limit: 10,
          search,
          status,
        }),
      ]);

      setSummary(summaryResponse);
      setRows(listResponse.data || []);
      setTotalPages(listResponse.pagination?.totalPages || 1);
      setTotal(listResponse.pagination?.total || 0);
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "Unable to load refund data."
      );
    } finally {
      setLoading(false);
    }
  }, [page, search, status]);

  useEffect(() => {
    void load();
  }, [load]);

  const stats = useMemo(
    () => [
      {
        title: "Total Refund Requests",
        value: String(summary?.totalRequests || 0),
        hint: `Requested ${money(summary?.totalRequestedAmount || 0)}`,
        icon: FileText,
        tone: "bg-emerald-50 text-emerald-600",
      },
      {
        title: "Pending Approval",
        value: String(summary?.pendingCount || 0),
        hint: `${money(summary?.pendingAmount || 0)} awaiting review`,
        icon: Clock3,
        tone: "bg-amber-50 text-amber-600",
      },
      {
        title: "Approved",
        value: String(summary?.approvedCount || 0),
        hint: `${money(summary?.approvedAmount || 0)} ready to process`,
        icon: BadgeCheck,
        tone: "bg-blue-50 text-blue-600",
      },
      {
        title: "Completed Refunds",
        value: money(summary?.completedAmount || 0),
        hint: `${summary?.completedCount || 0} completed requests`,
        icon: ArrowDownRight,
        tone: "bg-emerald-50 text-emerald-600",
      },
    ],
    [summary]
  );

  return (
    <RefundShell>
      <div className="space-y-6">

        {/* Page Header */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                <Wallet size={20} />
              </div>

              <div>
                <h2 className="text-xl font-bold tracking-tight text-slate-900">
                  Refund Management
                </h2>

                <p className="mt-0.5 text-sm text-slate-500">
                  Manage refund requests and payment reversals.
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void load()}
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 shadow-sm transition hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <RefreshCw
                size={16}
                className={loading ? "animate-spin" : ""}
              />
              Refresh
            </button>

            <Link
              href="/dashboard/refunds/create"
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700"
            >
              <PlusCircle size={17} />
              Create Request
            </Link>
          </div>
        </div>

        {/* Error Message */}
        {error && (
          <div className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
            <AlertCircle size={18} className="mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Main Statistics */}
        <div className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-4">
          {stats.map((item) => (
            <Stat key={item.title} {...item} />
          ))}
        </div>

        {/* Additional Statistics */}
        <div className="grid gap-4 sm:grid-cols-3">
          <SummaryCard
            title="Rejected Requests"
            value={String(summary?.rejectedCount || 0)}
            description="Requests not approved"
            icon={Wallet}
            iconStyle="bg-rose-50 text-rose-600"
          />

          <SummaryCard
            title="Cancelled Requests"
            value={String(summary?.cancelledCount || 0)}
            description="Requests cancelled before completion"
            icon={CalendarDays}
            iconStyle="bg-slate-100 text-slate-600"
          />

          <SummaryCard
            title="Completed Refund Value"
            value={money(summary?.completedAmount || 0)}
            description="Refunds recorded in Payments"
            icon={ArrowDownRight}
            iconStyle="bg-emerald-50 text-emerald-600"
          />
        </div>

        {/* Refund List */}
        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
          <RefundList
            rows={rows}
            loading={loading}
            search={search}
            onSearch={(value) => {
              setSearch(value);
              setPage(1);
            }}
            status={status}
            onStatus={(value) => {
              setStatus(value);
              setPage(1);
            }}
            page={page}
            totalPages={totalPages}
            total={total}
            onPage={setPage}
          />
        </div>

      </div>
    </RefundShell>
  );
}
