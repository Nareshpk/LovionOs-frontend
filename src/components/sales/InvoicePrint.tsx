"use client";

import type { Sale } from "@/lib/sale-api";
import { Printer } from "lucide-react";

interface InvoicePrintProps {
  sale: Sale;
  shopName?: string;
  shopAddress?: string;
  shopPhone?: string;
  gstNumber?: string;
}

const money = (value: number) =>
  `₹${Number(value || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

export default function InvoicePrint({
  sale,
  shopName = "PharmaOS Pharmacy",
  shopAddress = "Your Pharmacy Address",
  shopPhone = "",
  gstNumber = "",
}: InvoicePrintProps) {
  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-4">
      <style jsx global>{`
        @media print {
          body * {
            visibility: hidden !important;
          }

          .pharma-invoice,
          .pharma-invoice * {
            visibility: visible !important;
          }

          .pharma-invoice {
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            max-width: none !important;
            margin: 0 !important;
            padding: 20px !important;
            border: none !important;
            box-shadow: none !important;
          }

          .no-print {
            display: none !important;
          }

          @page {
            size: A4;
            margin: 10mm;
          }
        }
      `}</style>

      <div className="no-print flex justify-end">
        <button
          type="button"
          onClick={handlePrint}
          className="flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
        >
          <Printer size={17} />
          Print Invoice
        </button>
      </div>

      <div className="pharma-invoice mx-auto max-w-3xl rounded-xl border border-slate-200 bg-white p-8 text-slate-900 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-5 border-b-2 border-slate-900 pb-6">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight">{shopName}</h1>
            <p className="mt-2 max-w-xs text-sm text-slate-600">{shopAddress}</p>
            {shopPhone && <p className="mt-1 text-sm text-slate-600">Phone: {shopPhone}</p>}
            {gstNumber && <p className="mt-1 text-sm text-slate-600">GSTIN: {gstNumber}</p>}
          </div>

          <div className="text-right">
            <h2 className="text-xl font-bold uppercase">Tax Invoice</h2>
            <p className="mt-2 text-sm text-slate-600">
              Invoice No: <span className="font-bold text-slate-900">{sale.invoiceNumber}</span>
            </p>
            <p className="mt-1 text-sm text-slate-600">
              Date: {new Date(sale.createdAt).toLocaleDateString("en-IN")}
            </p>
            <p className="mt-1 text-sm text-slate-600">
              Time: {new Date(sale.createdAt).toLocaleTimeString("en-IN")}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 border-b border-slate-200 py-5 sm:grid-cols-2">
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-slate-500">Bill To</p>
            <p className="mt-2 font-bold">{sale.customerName || "Walk-in Customer"}</p>
            {sale.customerPhone && (
              <p className="mt-1 text-sm text-slate-600">Phone: {sale.customerPhone}</p>
            )}
          </div>

          <div className="sm:text-right">
            <p className="text-xs font-bold uppercase tracking-wide text-slate-500">Payment</p>
            <p className="mt-2 text-sm font-semibold capitalize">{sale.paymentMethod}</p>
            <p className="mt-1 text-sm">
              Status: <span className="font-semibold capitalize">{sale.status}</span>
            </p>
          </div>
        </div>

        <div className="mt-6 overflow-x-auto">
          <table className="w-full min-w-[600px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-y border-slate-300 bg-slate-50">
                <th className="px-3 py-3">S.No</th>
                <th className="px-3 py-3">Medicine</th>
                <th className="px-3 py-3">Batch</th>
                <th className="px-3 py-3 text-right">Qty</th>
                <th className="px-3 py-3 text-right">Rate</th>
                <th className="px-3 py-3 text-right">Discount</th>
                <th className="px-3 py-3 text-right">Tax</th>
                <th className="px-3 py-3 text-right">Amount</th>
              </tr>
            </thead>

            <tbody>
              {sale.items.map((item, index) => (
                <tr key={`${item.inventoryId}-${index}`} className="border-b border-slate-200">
                  <td className="px-3 py-3">{index + 1}</td>
                  <td className="px-3 py-3 font-medium">{item.medicineName}</td>
                  <td className="px-3 py-3">{item.batchNumber}</td>
                  <td className="px-3 py-3 text-right">{item.quantity}</td>
                  <td className="px-3 py-3 text-right">{money(item.unitPrice)}</td>
                  <td className="px-3 py-3 text-right">{money(item.discountAmount)}</td>
                  <td className="px-3 py-3 text-right">{money(item.taxAmount)}</td>
                  <td className="px-3 py-3 text-right font-semibold">{money(item.lineTotal)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="ml-auto mt-6 w-full max-w-xs space-y-3 text-sm">
          <div className="flex justify-between">
            <span className="text-slate-600">Subtotal</span>
            <span>{money(sale.subtotal)}</span>
          </div>

          <div className="flex justify-between">
            <span className="text-slate-600">Discount</span>
            <span>-{money(sale.discountAmount)}</span>
          </div>

          <div className="flex justify-between">
            <span className="text-slate-600">Tax</span>
            <span>{money(sale.taxAmount)}</span>
          </div>

          <div className="flex justify-between border-t border-slate-300 pt-3 text-base font-extrabold">
            <span>Grand Total</span>
            <span>{money(sale.grandTotal)}</span>
          </div>

          <div className="flex justify-between">
            <span className="text-slate-600">Paid Amount</span>
            <span>{money(sale.paidAmount)}</span>
          </div>

          <div className="flex justify-between font-bold">
            <span>Balance Due</span>
            <span>{money(sale.balanceAmount)}</span>
          </div>
        </div>

        {sale.notes && (
          <div className="mt-8 border-t border-slate-200 pt-4">
            <p className="text-xs font-bold uppercase text-slate-500">Notes</p>
            <p className="mt-2 text-sm">{sale.notes}</p>
          </div>
        )}

        <div className="mt-12 border-t border-slate-200 pt-5 text-center">
          <p className="font-semibold">Thank you for your purchase!</p>
          <p className="mt-1 text-xs text-slate-500">
            Please consult your pharmacist for medicine-related queries.
          </p>
        </div>
      </div>
    </div>
  );
}
