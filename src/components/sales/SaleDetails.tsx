"use client";

import { X, Printer, User, Phone, CalendarDays, CreditCard, ReceiptText } from "lucide-react";

import type { Sale } from "@/lib/sale-api";

interface SaleDetailsProps {
  sale: Sale | null;
  onClose: () => void;
  onPrint?: (sale: Sale) => void;
}

const money = (value: number) =>
  `₹${Number(value || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

export default function SaleDetails({ sale, onClose, onPrint }: SaleDetailsProps) {
  if (!sale) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-3 backdrop-blur-sm">
      <div className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-emerald-50 p-2.5 text-emerald-600">
              <ReceiptText size={21} />
            </div>
            <div>
              <h2 className="font-bold text-slate-900">Sale Details</h2>
              <p className="text-xs text-slate-500">{sale.invoiceNumber}</p>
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
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-slate-100 bg-slate-50 p-4">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase text-slate-500">
                <User size={15} />
                Customer
              </div>
              <p className="mt-2 font-bold text-slate-900">
                {sale.customerName || "Walk-in Customer"}
              </p>
              <p className="mt-1 flex items-center gap-1 text-sm text-slate-500">
                <Phone size={13} />
                {sale.customerPhone || "No phone number"}
              </p>
            </div>

            <div className="rounded-xl border border-slate-100 bg-slate-50 p-4">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase text-slate-500">
                <CalendarDays size={15} />
                Sale Date
              </div>
              <p className="mt-2 font-bold text-slate-900">
                {new Date(sale.createdAt).toLocaleDateString("en-IN", {
                  day: "2-digit",
                  month: "long",
                  year: "numeric",
                })}
              </p>
              <p className="mt-1 text-sm text-slate-500">
                {new Date(sale.createdAt).toLocaleTimeString("en-IN")}
              </p>
            </div>
          </div>

          <div className="mt-6">
            <h3 className="mb-3 font-bold text-slate-900">Medicine Items</h3>

            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full min-w-[620px] text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Medicine</th>
                    <th className="px-4 py-3">Batch</th>
                    <th className="px-4 py-3">Qty</th>
                    <th className="px-4 py-3">Price</th>
                    <th className="px-4 py-3">Total</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {sale.items.map((item, index) => (
                    <tr key={`${item.inventoryId}-${index}`}>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-900">{item.medicineName}</p>
                        <p className="mt-1 text-xs text-slate-400">
                          Discount {item.discountPercent}% · Tax {item.taxPercent}%
                        </p>
                      </td>
                      <td className="px-4 py-3 text-slate-600">{item.batchNumber}</td>
                      <td className="px-4 py-3 text-slate-600">{item.quantity}</td>
                      <td className="px-4 py-3 text-slate-600">{money(item.unitPrice)}</td>
                      <td className="px-4 py-3 font-bold text-slate-900">
                        {money(item.lineTotal)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div>
              <h3 className="mb-3 font-bold text-slate-900">Payment Information</h3>

              <div className="rounded-xl border border-slate-100 p-4">
                <p className="flex items-center gap-2 text-sm text-slate-500">
                  <CreditCard size={15} />
                  Payment Method
                </p>
                <p className="mt-1 font-bold capitalize text-slate-900">{sale.paymentMethod}</p>

                <div className="mt-3">
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${
                      sale.status === "completed"
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-red-50 text-red-700"
                    }`}
                  >
                    {sale.status}
                  </span>
                </div>
              </div>
            </div>

            <div className="rounded-xl bg-slate-50 p-4">
              <div className="space-y-3 text-sm">
                <div className="flex justify-between text-slate-500">
                  <span>Subtotal</span>
                  <span>{money(sale.subtotal)}</span>
                </div>

                <div className="flex justify-between text-slate-500">
                  <span>Discount</span>
                  <span>-{money(sale.discountAmount)}</span>
                </div>

                <div className="flex justify-between text-slate-500">
                  <span>Tax</span>
                  <span>{money(sale.taxAmount)}</span>
                </div>

                <div className="flex justify-between border-t border-slate-200 pt-3 font-bold text-slate-900">
                  <span>Grand Total</span>
                  <span>{money(sale.grandTotal)}</span>
                </div>

                <div className="flex justify-between text-slate-600">
                  <span>Paid Amount</span>
                  <span>{money(sale.paidAmount)}</span>
                </div>

                <div className="flex justify-between font-bold text-orange-600">
                  <span>Balance</span>
                  <span>{money(sale.balanceAmount)}</span>
                </div>
              </div>
            </div>
          </div>

          {sale.notes && (
            <div className="mt-5 rounded-xl border border-slate-100 p-4">
              <p className="text-xs font-semibold uppercase text-slate-500">Notes</p>
              <p className="mt-2 text-sm text-slate-700">{sale.notes}</p>
            </div>
          )}
        </div>

        <div className="flex justify-end gap-3 border-t border-slate-100 p-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50"
          >
            Close
          </button>

          <button
            type="button"
            onClick={() => onPrint?.(sale)}
            className="flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
          >
            <Printer size={16} />
            Print Invoice
          </button>
        </div>
      </div>
    </div>
  );
}
