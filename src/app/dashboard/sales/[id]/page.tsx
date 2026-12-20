"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, RefreshCw, AlertCircle, Printer, ReceiptText } from "lucide-react";

import InvoicePrint from "@/components/sales/InvoicePrint";
import { getSaleById, type Sale } from "@/lib/sale-api";

export default function SaleDetailsPage() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const saleId = params.id;

  const [sale, setSale] = useState<Sale | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // -----------------------------------------
  // LOAD SALE DETAILS
  // -----------------------------------------

  const loadSale = useCallback(async () => {
    if (!saleId) {
      setError("Sale ID is missing.");
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError("");

      const result: any = await getSaleById(saleId);

      const record = result?.sale || result;

      if (!record) {
        throw new Error("Sale not found");
      }

      setSale(record);
    } catch (err) {
      setSale(null);

      setError(err instanceof Error ? err.message : "Unable to load sale");
    } finally {
      setLoading(false);
    }
  }, [saleId]);

  // -----------------------------------------
  // INITIAL LOAD
  // -----------------------------------------

  useEffect(() => {
    void loadSale();
  }, [loadSale]);

  // -----------------------------------------
  // PAGE UI
  // -----------------------------------------

  return (
    <div className="space-y-6 p-4 sm:p-6">
      {/* HEADER */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <button
            type="button"
            onClick={() => router.push("/dashboard/sales")}
            className="mb-3 flex items-center gap-2 text-sm font-medium text-slate-500 transition hover:text-emerald-600"
          >
            <ArrowLeft size={16} />
            Back to Sales
          </button>

          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-emerald-50 p-3 text-emerald-600">
              <ReceiptText size={23} />
            </div>

            <div>
              <h1 className="text-2xl font-bold text-slate-900">Sale Details</h1>

              <p className="mt-1 text-sm text-slate-500">
                View transaction and invoice information.
              </p>
            </div>
          </div>
        </div>

        {/* ACTION BUTTONS */}
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => void loadSale()}
            disabled={loading}
            className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>

          {sale && (
            <button
              type="button"
              onClick={() => window.print()}
              className="flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700"
            >
              <Printer size={16} />
              Print
            </button>
          )}
        </div>
      </div>

      {/* ERROR */}
      {error && (
        <div className="flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <AlertCircle size={18} className="shrink-0" />

          <div className="flex-1">{error}</div>

          <button
            type="button"
            onClick={() => void loadSale()}
            className="shrink-0 font-semibold underline underline-offset-2"
          >
            Retry
          </button>
        </div>
      )}

      {/* LOADING */}
      {loading ? (
        <div className="rounded-2xl border border-slate-200 bg-white py-20 text-center">
          <RefreshCw size={30} className="mx-auto animate-spin text-emerald-600" />

          <p className="mt-4 text-sm font-semibold text-slate-600">Loading sale details...</p>
        </div>
      ) : sale ? (
        <div className="space-y-5">
          {/* INVOICE HEADER */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                Invoice Number
              </p>

              <h2 className="mt-1 text-xl font-bold text-slate-900">{sale.invoiceNumber}</h2>

              <p className="mt-1 text-sm text-slate-500">
                {new Date(sale.createdAt).toLocaleString("en-IN")}
              </p>
            </div>

            <span
              className={`rounded-full px-4 py-2 text-sm font-semibold capitalize ${
                sale.status === "completed"
                  ? "bg-emerald-50 text-emerald-700"
                  : "bg-red-50 text-red-700"
              }`}
            >
              {sale.status}
            </span>
          </div>

          {/* INVOICE */}
          <InvoicePrint
            sale={sale}
            shopName="PharmaOS Pharmacy"
            shopAddress="Your Pharmacy Address"
            shopPhone=""
            gstNumber=""
          />
        </div>
      ) : (
        /* SALE NOT FOUND */
        <div className="rounded-2xl border border-slate-200 bg-white py-16 text-center">
          <ReceiptText size={40} className="mx-auto text-slate-300" />

          <h2 className="mt-4 font-bold text-slate-800">Sale not found</h2>

          <p className="mt-1 text-sm text-slate-500">
            This sale may have been deleted or you may not have access.
          </p>

          <button
            type="button"
            onClick={() => router.push("/dashboard/sales")}
            className="mt-5 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700"
          >
            Back to Sales
          </button>
        </div>
      )}
    </div>
  );
}
