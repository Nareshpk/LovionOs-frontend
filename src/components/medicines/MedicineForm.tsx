"use client";

import { useEffect, useState, type FormEvent } from "react";
import { X } from "lucide-react";
import type { Medicine, MedicineInput } from "@/lib/medicine-api";

interface MedicineFormProps {
  medicine?: Medicine | null;
  onClose: () => void;
  onSubmit: (data: MedicineInput) => Promise<void>;
}

const initialForm: MedicineInput = {
  name: "",
  genericName: "",
  brand: "",
  category: "Tablet",
  batchNumber: "",
  barcode: "",
  manufacturer: "",
  purchasePrice: 0,
  sellingPrice: 0,
  mrp: 0,
  quantity: 0,
  reorderLevel: 10,
  unit: "Strip",
  expiryDate: "",
  description: "",
};

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10";

const labelClass = "mb-1.5 block text-sm font-medium text-slate-700";

export default function MedicineForm({ medicine, onClose, onSubmit }: MedicineFormProps) {
  const [form, setForm] = useState<MedicineInput>(initialForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!medicine) {
      setForm(initialForm);
      return;
    }

    setForm({
      name: medicine.name || "",
      genericName: medicine.genericName || "",
      brand: medicine.brand || "",
      category: medicine.category || "Tablet",
      batchNumber: medicine.batchNumber || "",
      barcode: medicine.barcode || "",
      manufacturer: medicine.manufacturer || "",
      purchasePrice: medicine.purchasePrice ?? 0,
      sellingPrice: medicine.sellingPrice ?? 0,
      mrp: medicine.mrp ?? 0,
      quantity: medicine.quantity ?? 0,
      reorderLevel: medicine.reorderLevel ?? 10,
      unit: medicine.unit || "Strip",
      expiryDate: medicine.expiryDate
        ? new Date(medicine.expiryDate).toISOString().split("T")[0]
        : "",
      description: medicine.description || "",
    });
  }, [medicine]);

  const handleChange = (field: keyof MedicineInput, value: string) => {
    setForm((previous) => ({
      ...previous,
      [field]: ["purchasePrice", "sellingPrice", "mrp", "quantity", "reorderLevel"].includes(field)
        ? Number(value)
        : value,
    }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");

    if (form.sellingPrice > form.mrp) {
      setError("Selling price cannot be greater than MRP.");
      return;
    }

    try {
      setSaving(true);
      await onSubmit(form);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to save medicine");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-3 backdrop-blur-sm sm:p-5">
      <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 sm:px-7">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              {medicine ? "Edit Medicine" : "Add New Medicine"}
            </h2>
            <p className="mt-1 text-xs text-slate-500">Enter medicine and stock information</p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="grid flex-1 grid-cols-1 gap-5 overflow-y-auto p-5 sm:grid-cols-2 sm:p-7 lg:grid-cols-3">
            <div>
              <label className={labelClass}>Medicine Name *</label>
              <input
                required
                className={inputClass}
                value={form.name}
                onChange={(e) => handleChange("name", e.target.value)}
                placeholder="Paracetamol 500mg"
              />
            </div>

            <div>
              <label className={labelClass}>Generic Name</label>
              <input
                className={inputClass}
                value={form.genericName}
                onChange={(e) => handleChange("genericName", e.target.value)}
                placeholder="Generic name"
              />
            </div>

            <div>
              <label className={labelClass}>Brand</label>
              <input
                className={inputClass}
                value={form.brand}
                onChange={(e) => handleChange("brand", e.target.value)}
                placeholder="Brand name"
              />
            </div>

            <div>
              <label className={labelClass}>Category *</label>
              <select
                required
                className={inputClass}
                value={form.category}
                onChange={(e) => handleChange("category", e.target.value)}
              >
                <option value="Tablet">Tablet</option>
                <option value="Capsule">Capsule</option>
                <option value="Syrup">Syrup</option>
                <option value="Injection">Injection</option>
                <option value="Drops">Drops</option>
                <option value="Ointment">Ointment</option>
                <option value="Cream">Cream</option>
                <option value="Powder">Powder</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div>
              <label className={labelClass}>Batch Number *</label>
              <input
                required
                className={inputClass}
                value={form.batchNumber}
                onChange={(e) => handleChange("batchNumber", e.target.value)}
                placeholder="BATCH001"
              />
            </div>

            <div>
              <label className={labelClass}>Barcode</label>
              <input
                className={inputClass}
                value={form.barcode}
                onChange={(e) => handleChange("barcode", e.target.value)}
                placeholder="Barcode"
              />
            </div>

            <div>
              <label className={labelClass}>Manufacturer</label>
              <input
                className={inputClass}
                value={form.manufacturer}
                onChange={(e) => handleChange("manufacturer", e.target.value)}
                placeholder="Manufacturer"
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
              <label className={labelClass}>Unit *</label>
              <select
                required
                className={inputClass}
                value={form.unit}
                onChange={(e) => handleChange("unit", e.target.value)}
              >
                <option value="Strip">Strip</option>
                <option value="Box">Box</option>
                <option value="Bottle">Bottle</option>
                <option value="Piece">Piece</option>
                <option value="Pack">Pack</option>
                <option value="Tube">Tube</option>
                <option value="Vial">Vial</option>
              </select>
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

            <div className="sm:col-span-2 lg:col-span-3">
              <label className={labelClass}>Description</label>
              <textarea
                rows={3}
                className={inputClass}
                value={form.description}
                onChange={(e) => handleChange("description", e.target.value)}
                placeholder="Additional medicine information..."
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
              onClick={onClose}
              disabled={saving}
              className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-100 disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? "Saving..." : medicine ? "Update Medicine" : "Save Medicine"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
