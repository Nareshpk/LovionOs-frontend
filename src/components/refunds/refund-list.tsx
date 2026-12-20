
"use client";

import Link from "next/link";

import {
  ChevronLeft,
  ChevronRight,
  Eye,
  Loader2,
  Search,
  FileText,
  Filter,
} from "lucide-react";

import {
  invoiceLabel,
  methodLabel,
  money,
  paymentLabel,
  patientLabel,
  statusClass,
  statusLabel,
  type RefundRecord,
} from "@/lib/refund-api";

interface RefundListProps {
  rows: RefundRecord[];
  loading: boolean;
  search: string;
  onSearch: (value: string) => void;
  status: string;
  onStatus: (value: string) => void;
  page: number;
  totalPages: number;
  total: number;
  onPage: (page: number) => void;
}

export default function RefundList({
  rows,
  loading,
  search,
  onSearch,
  status,
  onStatus,
  page,
  totalPages,
  total,
  onPage,
}: RefundListProps) {
  const inputClass =
    "h-11 w-full rounded-xl border border-slate-200 bg-white text-sm text-slate-700 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-50";

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

      {/* Header */}
      <div className="flex flex-col gap-4 border-b border-slate-100 p-5 sm:p-6 lg:flex-row lg:items-center lg:justify-between">

        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
            <FileText size={20} />
          </div>

          <div>
            <h2 className="text-lg font-bold tracking-tight text-slate-900">
              Refund requests
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Search, review and track refund processing.
            </p>
          </div>
        </div>

        {/* Search and Filter */}
        <div className="grid gap-3 sm:grid-cols-[minmax(220px,1fr)_170px]">

          {/* Search */}
          <div className="relative">
            <Search
              size={17}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />

            <input
              type="text"
              value={search}
              onChange={(e) => onSearch(e.target.value)}
              placeholder="Search refund number or reason..."
              className={`${inputClass} pl-10 pr-3`}
            />
          </div>

          {/* Status Filter */}
          <div className="relative">
            <Filter
              size={15}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />

            <select
              value={status}
              onChange={(e) => onStatus(e.target.value)}
              className={`${inputClass} cursor-pointer appearance-none pl-9 pr-8`}
            >
              <option value="">All statuses</option>

              {[
                "pending",
                "approved",
                "completed",
                "rejected",
                "cancelled",
              ].map((s) => (
                <option key={s} value={s}>
                  {statusLabel(s as RefundRecord["status"])}
                </option>
              ))}
            </select>

            <ChevronRight
              size={15}
              className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 rotate-90 text-slate-400"
            />
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">

        <table className="w-full min-w-[1050px] border-separate border-spacing-0 text-left">

          {/* Table Header */}
          <thead>
            <tr className="bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              {[
                "Refund number",
                "Patient",
                "Invoice",
                "Original receipt",
                "Requested",
                "Method",
                "Amount",
                "Status",
                "Action",
              ].map((heading) => (
                <th
                  key={heading}
                  className="whitespace-nowrap border-b border-slate-200 px-4 py-4 font-semibold"
                >
                  {heading}
                </th>
              ))}
            </tr>
          </thead>

          {/* Table Body */}
          <tbody className="divide-y divide-slate-100">

            {/* Loading */}
            {loading ? (
              <tr>
                <td colSpan={9} className="px-4 py-16 text-center">
                  <div className="flex flex-col items-center justify-center gap-3">
                    <Loader2
                      size={25}
                      className="animate-spin text-emerald-600"
                    />

                    <p className="text-sm font-medium text-slate-500">
                      Loading refund requests...
                    </p>
                  </div>
                </td>
              </tr>
            ) : rows.length === 0 ? (

              /* Empty State */
              <tr>
                <td colSpan={9} className="px-4 py-16 text-center">
                  <div className="flex flex-col items-center justify-center">
                    <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-50 text-slate-400">
                      <FileText size={25} />
                    </div>

                    <p className="mt-4 text-sm font-semibold text-slate-700">
                      No refund requests found
                    </p>

                    <p className="mt-1 text-xs text-slate-400">
                      Try changing your search or status filter.
                    </p>
                  </div>
                </td>
              </tr>
            ) : (

              /* Refund Rows */
              rows.map((row) => (
                <tr
                  key={row._id}
                  className="group transition-colors hover:bg-emerald-50/30"
                >

                  {/* Refund Number */}
                  <td className="px-4 py-4">
                    <Link
                      href={`/dashboard/refunds/${row._id}`}
                      className="font-semibold text-emerald-700 transition hover:text-emerald-800 hover:underline"
                    >
                      {row.refundNumber}
                    </Link>

                    <p className="mt-1 max-w-[180px] truncate text-xs text-slate-400">
                      {row.reason}
                    </p>
                  </td>

                  {/* Patient */}
                  <td className="px-4 py-4">
                    <p className="text-sm font-medium text-slate-700">
                      {patientLabel(row.patientId)}
                    </p>
                  </td>

                  {/* Invoice */}
                  <td className="px-4 py-4">
                    <p className="text-sm text-slate-600">
                      {invoiceLabel(row.billingId)}
                    </p>
                  </td>

                  {/* Original Receipt */}
                  <td className="px-4 py-4">
                    <p className="text-sm text-slate-600">
                      {paymentLabel(row.originalPaymentId)}
                    </p>
                  </td>

                  {/* Requested Date */}
                  <td className="whitespace-nowrap px-4 py-4">
                    <p className="text-sm text-slate-600">
                      {new Date(row.requestedAt).toLocaleDateString(
                        "en-IN"
                      )}
                    </p>
                  </td>

                  {/* Method */}
                  <td className="px-4 py-4">
                    <span className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-600">
                      {methodLabel(row.method)}
                    </span>
                  </td>

                  {/* Amount */}
                  <td className="whitespace-nowrap px-4 py-4">
                    <p className="text-sm font-bold text-slate-900">
                      {money(row.amount)}
                    </p>
                  </td>

                  {/* Status */}
                  <td className="px-4 py-4">
                    <span
                      className={`inline-flex whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold ring-1 ring-inset ${statusClass(
                        row.status
                      )}`}
                    >
                      {statusLabel(row.status)}
                    </span>
                  </td>

                  {/* Action */}
                  <td className="px-4 py-4">
                    <Link
                      aria-label={`View ${row.refundNumber}`}
                      title="View refund details"
                      href={`/dashboard/refunds/${row._id}`}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 shadow-sm transition hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-700"
                    >
                      <Eye size={16} />
                    </Link>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="flex flex-col gap-3 border-t border-slate-100 bg-white px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">

        <p className="text-sm text-slate-500">
          Showing{" "}
          <span className="font-semibold text-slate-800">
            {rows.length}
          </span>{" "}
          of{" "}
          <span className="font-semibold text-slate-800">
            {total}
          </span>{" "}
          requests
        </p>

        <div className="flex items-center gap-2">

          {/* Previous */}
          <button
            type="button"
            disabled={page <= 1 || loading}
            onClick={() => onPage(page - 1)}
            aria-label="Previous page"
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-700 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-white"
          >
            <ChevronLeft size={17} />
          </button>

          {/* Page Number */}
          <span className="min-w-[100px] text-center text-sm font-medium text-slate-600">
            Page{" "}
            <span className="font-bold text-slate-900">{page}</span>
            {" "}of{" "}
            <span className="font-bold text-slate-900">
              {totalPages}
            </span>
          </span>

          {/* Next */}
          <button
            type="button"
            disabled={page >= totalPages || loading}
            onClick={() => onPage(page + 1)}
            aria-label="Next page"
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-700 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-white"
          >
            <ChevronRight size={17} />
          </button>
        </div>
      </div>
    </section>
  );
}
