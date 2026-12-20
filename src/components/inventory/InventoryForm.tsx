"use client";

import { useEffect, useState, type FormEvent } from "react";
import { X } from "lucide-react";

import { getMedicines } from "@/lib/medicine-api";
import type { Inventory, InventoryInput } from "@/lib/inventory-api";

interface InventoryFormProps {
  inventory?: Inventory | null;
  onClose: () => void;
  onSubmit: (data: InventoryInput) => Promise<void>;
}

const initialForm: InventoryInput = {
  medicineId: "",
  batchNumber: "",
  quantity: 0,
  purchasePrice: 0,
  sellingPrice: 0,
  mrp: 0,
  reorderLevel: 10,
  expiryDate: "",
  receivedDate: new Date().toISOString().split("T")[0],
  supplierName: "",
  notes: "",
};

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10";

const labelClass = "mb-1.5 block text-sm font-medium text-slate-700";

const getDateValue = (value?: string) => {
  if (!value) return "";
  return value.slice(0, 10);
};

export default function InventoryForm({ inventory, onClose, onSubmit }: InventoryFormProps) {
  const [form, setForm] = useState<InventoryInput>(initialForm);
  const [medicines, setMedicines] = useState<any[]>([]);
  const [loadingMedicines, setLoadingMedicines] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    const loadMedicines = async () => {
      try {
        const result = await getMedicines();

        if (active) {
          setMedicines(result.medicines || []);
        }
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : "Unable to load medicines");
        }
      } finally {
        if (active) setLoadingMedicines(false);
      }
    };

    loadMedicines();

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!inventory) {
      setForm(initialForm);
      return;
    }

    const medicineId =
      typeof inventory.medicineId === "string"
        ? inventory.medicineId
        : inventory.medicineId?._id || "";

    setForm({
      medicineId,
      batchNumber: inventory.batchNumber || "",
      quantity: inventory.quantity ?? 0,
      purchasePrice: inventory.purchasePrice ?? 0,
      sellingPrice: inventory.sellingPrice ?? 0,
      mrp: inventory.mrp ?? 0,
      reorderLevel: inventory.reorderLevel ?? 10,
      expiryDate: getDateValue(inventory.expiryDate),
      receivedDate: getDateValue(inventory.receivedDate),
      supplierName: inventory.supplierName || "",
      notes: inventory.notes || "",
    });
  }, [inventory]);

  const handleChange = (field: keyof InventoryInput, value: string) => {
    const numberFields = ["quantity", "purchasePrice", "sellingPrice", "mrp", "reorderLevel"];

    setForm((previous) => ({
      ...previous,
      [field]: numberFields.includes(field) ? Number(value) : value,
    }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");

    if (form.sellingPrice > form.mrp) {
      setError("Selling price cannot be greater than MRP.");
      return;
    }

    if (!form.medicineId) {
      setError("Please select a medicine.");
      return;
    }

    try {
      setSaving(true);
      await onSubmit(form);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to save inventory");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-3 backdrop-blur-sm sm:p-5">
      <div className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 sm:px-7">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              {inventory ? "Edit Inventory" : "Add New Stock"}
            </h2>
            <p className="mt-1 text-xs text-slate-500">Manage medicine batch and stock details</p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="grid flex-1 grid-cols-1 gap-5 overflow-y-auto p-5 sm:grid-cols-2 sm:p-7">
            <div className="sm:col-span-2">
              <label className={labelClass}>Select Medicine *</label>
              <select
                required
                disabled={loadingMedicines || Boolean(inventory)}
                className={inputClass}
                value={form.medicineId}
                onChange={(e) => handleChange("medicineId", e.target.value)}
              >
                <option value="">
                  {loadingMedicines ? "Loading medicines..." : "Choose medicine"}
                </option>

                {medicines.map((medicine) => (
                  <option key={medicine._id} value={medicine._id}>
                    {medicine.name}
                    {medicine.brand ? ` - ${medicine.brand}` : ""}
                  </option>
                ))}
              </select>

              {inventory && (
                <p className="mt-1 text-xs text-slate-400">
                  Medicine cannot be changed for an existing inventory batch.
                </p>
              )}
            </div>

            <div>
              <label className={labelClass}>Batch Number *</label>
              <input
                required
                className={inputClass}
                value={form.batchNumber}
                onChange={(e) => handleChange("batchNumber", e.target.value)}
                placeholder="BATCH-2026-001"
              />
            </div>

            <div>
              <label className={labelClass}>Quantity *</label>
              <input
                required
                type="number"
                min="0"
                className={inputClass}
                value={form.quantity}
                onChange={(e) => handleChange("quantity", e.target.value)}
              />
            </div>

            <div>
              <label className={labelClass}>Purchase Price *</label>
              <input
                required
                type="number"
                min="0"
                step="0.01"
                className={inputClass}
                value={form.purchasePrice}
                onChange={(e) => handleChange("purchasePrice", e.target.value)}
              />
            </div>

            <div>
              <label className={labelClass}>Selling Price *</label>
              <input
                required
                type="number"
                min="0"
                step="0.01"
                className={inputClass}
                value={form.sellingPrice}
                onChange={(e) => handleChange("sellingPrice", e.target.value)}
              />
            </div>

            <div>
              <label className={labelClass}>MRP *</label>
              <input
                required
                type="number"
                min="0"
                step="0.01"
                className={inputClass}
                value={form.mrp}
                onChange={(e) => handleChange("mrp", e.target.value)}
              />
            </div>

            <div>
              <label className={labelClass}>Reorder Level</label>
              <input
                type="number"
                min="0"
                className={inputClass}
                value={form.reorderLevel}
                onChange={(e) => handleChange("reorderLevel", e.target.value)}
              />
            </div>

            <div>
              <label className={labelClass}>Received Date</label>
              <input
                type="date"
                className={inputClass}
                value={form.receivedDate}
                onChange={(e) => handleChange("receivedDate", e.target.value)}
              />
            </div>

            <div>
              <label className={labelClass}>Expiry Date *</label>
              <input
                required
                type="date"
                className={inputClass}
                value={form.expiryDate}
                onChange={(e) => handleChange("expiryDate", e.target.value)}
              />
            </div>

            <div className="sm:col-span-2">
              <label className={labelClass}>Supplier Name</label>
              <input
                className={inputClass}
                value={form.supplierName}
                onChange={(e) => handleChange("supplierName", e.target.value)}
                placeholder="ABC Pharma Distributors"
              />
            </div>

            <div className="sm:col-span-2">
              <label className={labelClass}>Notes</label>
              <textarea
                rows={3}
                className={inputClass}
                value={form.notes}
                onChange={(e) => handleChange("notes", e.target.value)}
                placeholder="Additional stock information..."
              />
            </div>
          </div>

          {error && (
            <div className="mx-5 mb-3 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-600 sm:mx-7">
              {error}
            </div>
          )}

          <div className="flex justify-end gap-3 border-t border-slate-100 bg-slate-50 px-5 py-4 sm:px-7">
            <button
              type="button"
              disabled={saving}
              onClick={onClose}
              className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-100"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={saving || loadingMedicines || medicines.length === 0}
              className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? "Saving..." : inventory ? "Update Inventory" : "Save Stock"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
