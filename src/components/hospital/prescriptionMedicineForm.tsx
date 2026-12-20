
"use client";

import { useEffect, useState } from "react";
import { API_URL } from "@/lib/api";
import { PrescriptionMedicine } from "@/lib/hospital-prescription-api";

type InventoryItem = {
  _id: string;
  medicineId: {
    _id: string;
    name: string;
    genericName?: string;
    brand?: string;
    category?: string;
  };
  batchNumber: string;
  quantity: number;
  purchasePrice: number;
  sellingPrice: number;
  mrp: number;
  expiryDate: string;
};

type Props = {
  medicines: PrescriptionMedicine[];
  onChange: (medicines: PrescriptionMedicine[]) => void;
  readOnly?: boolean;
};

export const emptyMedicine = (): PrescriptionMedicine => ({
  medicineId: "",
  medicineName: "",
  genericName: "",
  strength: "",
  dosage: "",
  route: "Oral",
  frequency: "",
  durationDays: 1,
  quantity: 1,
  foodTiming: "AFTER_FOOD",
  instructions: "",
});

export default function PrescriptionMedicineForm({
  medicines,
  onChange,
  readOnly = false,
}: Props) {
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [search, setSearch] = useState("");
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Load inventory based on search
  useEffect(() => {
    if (search.trim().length < 2) {
      setInventory([]);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        setLoading(true);
        setError("");

        const token = localStorage.getItem("pharmaos_token");

        if (!token) {
          window.location.href = "/login";
          return;
        }

        const response = await fetch(
          `${API_URL}/inventory?page=1&limit=50&search=${encodeURIComponent(search)}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
              Accept: "application/json",
            },
          }
        );

        if (response.status === 401) {
          localStorage.removeItem("pharmaos_token");
          localStorage.removeItem("pharmaos_user");
          window.location.href = "/login";
          return;
        }

        const result = await response.json();

        if (!response.ok) {
          throw new Error(result.message || "Unable to search inventory");
        }

        setInventory(
          Array.isArray(result.inventory) ? result.inventory : []
        );
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Inventory search failed"
        );
        setInventory([]);
      } finally {
        setLoading(false);
      }
    }, 350);

    return () => clearTimeout(timer);
  }, [search]);

  // Update one medicine row
  const updateMedicine = (
    index: number,
    changes: Partial<PrescriptionMedicine>
  ) => {
    const updated = [...medicines];

    updated[index] = {
      ...updated[index],
      ...changes,
    };

    onChange(updated);
  };

  // Select inventory medicine and autofill fields
  const selectMedicine = (
    index: number,
    item: InventoryItem
  ) => {
    const medicine = item.medicineId;

    updateMedicine(index, {
      medicineId: medicine._id,
      medicineName: medicine.name,
      genericName: medicine.genericName || "",
      strength: "",
      quantity: 1,
    });

    setSearch("");
    setInventory([]);
    setActiveIndex(null);
  };

  const addMedicine = () => {
    onChange([...medicines, emptyMedicine()]);
  };

  const removeMedicine = (index: number) => {
    onChange(medicines.filter((_, i) => i !== index));
  };

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">

      <div className="mb-5 flex items-center justify-between">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Prescription Medicines
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Search inventory and select a medicine.
          </p>
        </div>

        {!readOnly && (
          <button
            type="button"
            onClick={addMedicine}
            className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
          >
            + Add Medicine
          </button>
        )}
      </div>

      <div className="space-y-5">
        {medicines.map((medicine, index) => (
          <MedicineRow
            key={index}
            index={index}
            medicine={medicine}
            readOnly={readOnly}
            search={activeIndex === index ? search : ""}
            inventory={activeIndex === index ? inventory : []}
            loading={activeIndex === index && loading}
            error={activeIndex === index ? error : ""}
            onSearch={(value) => {
              setActiveIndex(index);
              setSearch(value);
            }}
            onSelect={(item) => selectMedicine(index, item)}
            onUpdate={(changes) => updateMedicine(index, changes)}
            onRemove={() => removeMedicine(index)}
          />
        ))}
      </div>
    </section>
  );
}

// =====================================================
// MEDICINE ROW
// =====================================================

function MedicineRow({
  index,
  medicine,
  readOnly,
  search,
  inventory,
  loading,
  error,
  onSearch,
  onSelect,
  onUpdate,
  onRemove,
}: {
  index: number;
  medicine: PrescriptionMedicine;
  readOnly: boolean;
  search: string;
  inventory: InventoryItem[];
  loading: boolean;
  error: string;
  onSearch: (value: string) => void;
  onSelect: (item: InventoryItem) => void;
  onUpdate: (changes: Partial<PrescriptionMedicine>) => void;
  onRemove: () => void;
}) {
  const [selectedInventory, setSelectedInventory] =
    useState<InventoryItem | null>(null);

  const inputClass =
    "w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 disabled:bg-slate-100";

  const selectItem = (item: InventoryItem) => {
    setSelectedInventory(item);
    onSelect(item);
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">

      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-slate-800">
          Medicine {index + 1}
        </h3>

        {!readOnly && (
          <button
            type="button"
            onClick={onRemove}
            className="text-xs font-semibold text-rose-600 hover:text-rose-700"
          >
            Remove
          </button>
        )}
      </div>

      {/* MEDICINE AUTOCOMPLETE */}

      <div className="relative mb-4">
        <label className="mb-1.5 block text-xs font-medium text-slate-600">
          Medicine Name *
        </label>

        <input
          className={inputClass}
          value={search || medicine.medicineName}
          placeholder="Search medicine name..."
          disabled={readOnly}
          autoComplete="off"
          onChange={(event) => {
            setSelectedInventory(null);
            onSearch(event.target.value);
          }}
          onFocus={() => {
            if (!readOnly) onSearch(search);
          }}
        />

        {search.length >= 2 && !readOnly && (
          <div className="absolute left-0 right-0 top-full z-30 mt-1 max-h-64 overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-xl">

            {loading && (
              <p className="p-3 text-sm text-slate-500">
                Searching medicines...
              </p>
            )}

            {!loading && inventory.length === 0 && (
              <p className="p-3 text-sm text-slate-500">
                No inventory medicines found.
              </p>
            )}

            {!loading &&
              inventory.map((item) => (
                <button
                  key={item._id}
                  type="button"
                  onClick={() => selectItem(item)}
                  className="block w-full border-b border-slate-100 px-4 py-3 text-left last:border-0 hover:bg-emerald-50"
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-sm font-semibold text-slate-800">
                      {item.medicineId?.name}
                    </span>

                    <span className="text-xs font-semibold text-emerald-700">
                      Stock: {item.quantity}
                    </span>
                  </div>

                  <p className="mt-1 text-xs text-slate-500">
                    {item.medicineId?.genericName || ""}
                    {" • "}
                    {item.medicineId?.brand || ""}
                    {" • Batch: "}
                    {item.batchNumber}
                  </p>
                </button>
              ))}
          </div>
        )}

        {error && (
          <p className="mt-1 text-xs text-rose-600">{error}</p>
        )}
      </div>

      {/* AUTO-FILLED MEDICINE DETAILS */}

      <div className="mb-4 grid grid-cols-1 gap-3 md:grid-cols-3">
        <InputField
          label="Generic Name"
          value={medicine.genericName || ""}
          disabled
          className={inputClass}
        />

        <InputField
          label="Dosage"
          value={medicine.dosage}
          placeholder="e.g. 1 tablet"
          disabled={readOnly}
          onChange={(value) => onUpdate({ dosage: value })}
          className={inputClass}
        />

        <InputField
          label="Strength"
          value={medicine.strength || ""}
          placeholder="Enter strength if needed"
          disabled={readOnly}
          onChange={(value) => onUpdate({ strength: value })}
          className={inputClass}
        />
      </div>

      {/* SELECTED INVENTORY DETAILS */}

      {selectedInventory && (
        <div className="mb-4 grid grid-cols-2 gap-3 rounded-xl border border-emerald-100 bg-emerald-50 p-3 md:grid-cols-4">
          <Info label="Batch Number" value={selectedInventory.batchNumber} />
          <Info label="Available Stock" value={String(selectedInventory.quantity)} />
          <Info label="Selling Price" value={`₹${selectedInventory.sellingPrice}`} />
          <Info label="Expiry Date" value={new Date(selectedInventory.expiryDate).toLocaleDateString()} />
        </div>
      )}

      {/* DOSAGE DETAILS */}

      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">

        <InputField
          label="Route"
          value={medicine.route || ""}
          placeholder="Oral"
          disabled={readOnly}
          onChange={(value) => onUpdate({ route: value })}
          className={inputClass}
        />

        <InputField
          label="Frequency *"
          value={medicine.frequency}
          placeholder="e.g. 1-0-1"
          disabled={readOnly}
          onChange={(value) => onUpdate({ frequency: value })}
          className={inputClass}
        />

        <InputField
          label="Duration (Days) *"
          type="number"
          value={String(medicine.durationDays)}
          disabled={readOnly}
          onChange={(value) =>
            onUpdate({ durationDays: Number(value) })
          }
          className={inputClass}
        />

        <InputField
          label="Quantity *"
          type="number"
          value={String(medicine.quantity)}
          disabled={readOnly}
          onChange={(value) =>
            onUpdate({ quantity: Number(value) })
          }
          className={inputClass}
        />

        <label>
          <span className="mb-1.5 block text-xs font-medium text-slate-600">
            Food Timing
          </span>

          <select
            className={inputClass}
            value={medicine.foodTiming}
            disabled={readOnly}
            onChange={(event) =>
              onUpdate({
                foodTiming: event.target.value as PrescriptionMedicine["foodTiming"],
              })
            }
          >
            <option value="BEFORE_FOOD">Before Food</option>
            <option value="AFTER_FOOD">After Food</option>
            <option value="WITH_FOOD">With Food</option>
            <option value="ANY_TIME">Any Time</option>
          </select>
        </label>

        <InputField
          label="Instructions"
          value={medicine.instructions || ""}
          placeholder="Additional instructions"
          disabled={readOnly}
          onChange={(value) => onUpdate({ instructions: value })}
          className={inputClass}
        />
      </div>
    </div>
  );
}

// =====================================================
// REUSABLE INPUT
// =====================================================

function InputField({
  label,
  value,
  placeholder,
  type = "text",
  disabled = false,
  onChange,
  className,
}: {
  label: string;
  value: string;
  placeholder?: string;
  type?: string;
  disabled?: boolean;
  onChange?: (value: string) => void;
  className: string;
}) {
  return (
    <label>
      <span className="mb-1.5 block text-xs font-medium text-slate-600">
        {label}
      </span>

      <input
        type={type}
        className={className}
        value={value}
        placeholder={placeholder}
        disabled={disabled}
        min={type === "number" ? 1 : undefined}
        onChange={(event) => onChange?.(event.target.value)}
      />
    </label>
  );
}

function Info({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div>
      <p className="text-xs text-slate-500">{label}</p>
      <p className="mt-1 text-sm font-semibold text-slate-800">
        {value}
      </p>
    </div>
  );
}
