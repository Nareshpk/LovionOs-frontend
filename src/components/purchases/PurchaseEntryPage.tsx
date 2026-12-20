"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, ShoppingCart } from "lucide-react";

import PurchaseForm from "@/components/purchases/PurchaseForm";

import {
  createPurchase,
  updatePurchase,
  getPurchaseById,
  type Purchase,
  type PurchaseInput,
} from "@/lib/purchase-api";

interface Props {
  mode: "create" | "edit";
}

export default function PurchaseEntryPage({ mode }: Props) {
  const router = useRouter();
  const params = useParams();

  const purchaseId = mode === "edit" && typeof params.id === "string" ? params.id : "";

  const [purchase, setPurchase] = useState<Purchase | null>(null);
  const [loading, setLoading] = useState(mode === "edit");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // Load purchase only in edit mode
  useEffect(() => {
    let active = true;

    const loadPurchase = async () => {
      if (mode !== "edit") {
        setLoading(false);
        return;
      }

      if (!purchaseId) {
        setError("Purchase ID is missing");
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError("");

        const result = await getPurchaseById(purchaseId);
        const record = result.purchase || result;

        if (!record) {
          throw new Error("Purchase not found");
        }

        if (record.status !== "draft") {
          throw new Error("Only draft purchases can be edited.");
        }

        if (active) {
          setPurchase(record);
        }
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : "Unable to load purchase");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    void loadPurchase();

    return () => {
      active = false;
    };
  }, [mode, purchaseId]);

  // Create / Update purchase
  const handleSubmit = async (data: PurchaseInput) => {
    try {
      setSaving(true);
      setError("");

      if (mode === "edit") {
        if (!purchaseId) {
          throw new Error("Purchase ID is missing");
        }

        await updatePurchase(purchaseId, data);
      } else {
        await createPurchase(data);
      }

      router.push("/dashboard/purchases");
      router.refresh();
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unable to save purchase";

      setError(message);
      throw err;
    } finally {
      setSaving(false);
    }
  };

  const goBack = () => {
    router.push("/dashboard/purchases");
  };

  // Loading state - edit mode only
  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center bg-slate-50">
        <div className="text-center">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-emerald-500 border-t-transparent" />
          <p className="mt-3 text-sm text-slate-500">Loading purchase form...</p>
        </div>
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-7xl">
        {/* Back Button */}
        <button
          type="button"
          onClick={goBack}
          className="mb-5 inline-flex items-center gap-2 rounded-lg text-sm font-medium text-slate-500 transition hover:text-emerald-600"
        >
          <ArrowLeft size={17} />
          Back to Purchases
        </button>

        {/* Page Header */}
        <div className="mb-6 flex items-center gap-3">
          <div className="rounded-xl bg-emerald-100 p-3 text-emerald-700">
            <ShoppingCart size={23} />
          </div>

          <div>
            <div className="mb-1 text-sm text-slate-500">
              Dashboard / Purchases / {mode === "edit" ? "Edit" : "New"}
            </div>

            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              {mode === "edit" ? "Edit Purchase" : "Create New Purchase"}
            </h1>

            <p className="mt-1 text-sm text-slate-500">
              Add supplier details, medicine batches and payment information.
            </p>
          </div>
        </div>

        {/* Error Message */}
        {error && (
          <div className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {/* Purchase Form */}
        <PurchaseForm purchase={purchase} onClose={goBack} onSubmit={handleSubmit} />
      </div>
    </main>
  );
}
