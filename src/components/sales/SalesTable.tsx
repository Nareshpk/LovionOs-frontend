"use client";

import { Eye, XCircle, Trash2, ChevronLeft, ChevronRight, ReceiptText } from "lucide-react";

import type { Sale, SalePagination } from "@/lib/sale-api";

interface SalesTableProps {
  sales: Sale[];
  pagination: SalePagination;
  loading?: boolean;
  onPageChange: (page: number) => void;
  onView: (sale: Sale) => void;
  onCancel: (sale: Sale) => void;
  onDelete: (sale: Sale) => void;
}

const money = (value: number) =>
  `₹${Number(value || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

export default function SalesTable({
  sales,
  pagination,
  loading = false,
  onPageChange,
  onView,
  onCancel,
  onDelete,
}: SalesTableProps) {
  const page = pagination.page || 1;
  const totalPages = pagination.totalPages || 0;

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-5">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Sales History</h2>
          <p className="mt-1 text-sm text-slate-500">{pagination.total} total transactions</p>
        </div>

        <div className="rounded-lg bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700">
          {pagination.total} Sales
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[850px] text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-5 py-4">Invoice</th>
              <th className="px-5 py-4">Customer</th>
              <th className="px-5 py-4">Date</th>
              <th className="px-5 py-4">Items</th>
              <th className="px-5 py-4">Payment</th>
              <th className="px-5 py-4">Total</th>
              <th className="px-5 py-4">Status</th>
              <th className="px-5 py-4 text-right">Actions</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr>
                <td colSpan={8} className="px-5 py-12 text-center text-slate-500">
                  Loading sales...
                </td>
              </tr>
            ) : sales.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-5 py-14 text-center">
                  <ReceiptText size={38} className="mx-auto text-slate-300" />
                  <p className="mt-3 font-semibold text-slate-700">No sales found</p>
                  <p className="mt-1 text-sm text-slate-400">
                    Your sales transactions will appear here
                  </p>
                </td>
              </tr>
            ) : (
              sales.map((sale) => (
                <tr key={sale._id} className="transition hover:bg-slate-50/70">
                  <td className="px-5 py-4">
                    <span className="font-bold text-slate-900">{sale.invoiceNumber}</span>
                  </td>

                  <td className="px-5 py-4">
                    <p className="font-semibold text-slate-800">
                      {sale.customerName || "Walk-in Customer"}
                    </p>
                    <p className="mt-1 text-xs text-slate-400">
                      {sale.customerPhone || "No phone"}
                    </p>
                  </td>

                  <td className="px-5 py-4 text-slate-600">
                    {new Date(sale.createdAt).toLocaleDateString("en-IN", {
                      day: "2-digit",
                      month: "short",
                      year: "numeric",
                    })}
                  </td>

                  <td className="px-5 py-4 text-slate-600">{sale.items?.length || 0} items</td>

                  <td className="px-5 py-4">
                    <span className="rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-semibold capitalize text-slate-700">
                      {sale.paymentMethod}
                    </span>
                  </td>

                  <td className="px-5 py-4 font-bold text-slate-900">
                    {money(sale.grandTotal)}
                    {sale.balanceAmount > 0 && (
                      <p className="mt-1 text-xs font-medium text-orange-600">
                        Due: {money(sale.balanceAmount)}
                      </p>
                    )}
                  </td>

                  <td className="px-5 py-4">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${
                        sale.status === "completed"
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-red-50 text-red-700"
                      }`}
                    >
                      {sale.status}
                    </span>
                  </td>

                  <td className="px-5 py-4">
                    <div className="flex justify-end gap-1">
                      <button
                        type="button"
                        title="View sale"
                        onClick={() => onView(sale)}
                        className="rounded-lg p-2 text-slate-500 hover:bg-blue-50 hover:text-blue-600"
                      >
                        <Eye size={17} />
                      </button>

                      {sale.status === "completed" && (
                        <button
                          type="button"
                          title="Cancel sale"
                          onClick={() => onCancel(sale)}
                          className="rounded-lg p-2 text-slate-500 hover:bg-orange-50 hover:text-orange-600"
                        >
                          <XCircle size={17} />
                        </button>
                      )}

                      <button
                        type="button"
                        title="Delete sale"
                        onClick={() => onDelete(sale)}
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
