"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, RefreshCw, AlertCircle, ShoppingCart } from "lucide-react";

import POSBilling, { type POSInventoryItem } from "@/components/sales/POSBilling";

import { API_URL } from "@/lib/api";
import type { Sale } from "@/lib/sale-api";

export default function NewSalePage() {
  const router = useRouter();

  const [inventory, setInventory] = useState<POSInventoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // -----------------------------------------
  // LOAD INVENTORY
  // -----------------------------------------

  const loadInventory = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const token = localStorage.getItem("pharmaos_token");

      if (!token) {
        router.replace("/login");
        return;
      }

      const response = await fetch(`${API_URL}/inventory?limit=100`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        cache: "no-store",
      });

      if (response.status === 401) {
        localStorage.removeItem("pharmaos_token");
        localStorage.removeItem("pharmaos_user");
        router.replace("/login");
        return;
      }

      const data = await response.json();

      if (!response.ok || data.success === false) {
        throw new Error(data.message || "Unable to load inventory");
      }

      const records = Array.isArray(data)
        ? data
        : data.inventory || data.inventories || data.data || [];

      const mapped: POSInventoryItem[] = records.map((item: any) => {
        const medicine =
          typeof item.medicineId === "object" ? item.medicineId : item.medicine || {};

        return {
          _id: item._id,

          medicineId:
            typeof item.medicineId === "object"
              ? item.medicineId?._id
              : item.medicineId || medicine?._id || "",

          medicineName:
            item.medicineName ||
            medicine?.medicineName ||
            medicine?.name ||
            medicine?.productName ||
            "Unknown Medicine",

          batchNumber: item.batchNumber || "",

          quantity: Number(item.quantity || 0),

          sellingPrice: Number(item.sellingPrice ?? medicine?.sellingPrice ?? 0),

          expiryDate: item.expiryDate,
        };
      });

      setInventory(mapped);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load inventory");
    } finally {
      setLoading(false);
    }
  }, [router]);

  // -----------------------------------------
  // INITIAL INVENTORY LOAD
  // -----------------------------------------

  useEffect(() => {
    void loadInventory();
  }, [loadInventory]);

  // -----------------------------------------
  // SALE CREATED
  // -----------------------------------------

  const handleSaleCreated = (sale: Sale) => {
    if (!sale?._id) {
      setError("Sale created, but sale ID was not returned.");
      return;
    }

    router.push(`/dashboard/sales/${sale._id}`);
    router.refresh();
  };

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
              <ShoppingCart size={23} />
            </div>

            <div>
              <h1 className="text-2xl font-bold text-slate-900">New POS Sale</h1>

              <p className="mt-1 text-sm text-slate-500">
                Select medicines and complete customer billing.
              </p>
            </div>
          </div>
        </div>

        {/* REFRESH STOCK */}
        <button
          type="button"
          onClick={() => void loadInventory()}
          disabled={loading}
          className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          Refresh Stock
        </button>
      </div>

      {/* ERROR */}
      {error && (
        <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <AlertCircle size={19} className="mt-0.5 shrink-0" />

          <div>
            <p className="font-semibold">Unable to load POS</p>

            <p className="mt-1">{error}</p>

            <button
              type="button"
              onClick={() => void loadInventory()}
              className="mt-2 font-semibold underline underline-offset-2"
            >
              Try Again
            </button>
          </div>
        </div>
      )}

      {/* LOADING / POS BILLING */}
      {loading ? (
        <div className="rounded-2xl border border-slate-200 bg-white py-20 text-center">
          <RefreshCw size={30} className="mx-auto animate-spin text-emerald-600" />

          <p className="mt-4 font-semibold text-slate-700">Loading inventory...</p>

          <p className="mt-1 text-sm text-slate-400">Please wait while we fetch available stock.</p>
        </div>
      ) : (
        <POSBilling inventory={inventory} onSaleCreated={handleSaleCreated} />
      )}
    </div>
  );
}
