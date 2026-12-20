"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Plus, Trash2, Search, ChevronDown, Check, Package } from "lucide-react";

import { getMedicines } from "@/lib/medicine-api";
import { API_URL } from "@/lib/api";
import type { Purchase, PurchaseInput, PurchaseItem } from "@/lib/purchase-api";

interface PurchaseFormProps {
  purchase?: Purchase | null;
  onClose: () => void;
  onSubmit: (data: PurchaseInput) => Promise<void>;
}

type FormItem = Omit<PurchaseItem, "_id" | "medicineName" | "lineTotal">;

interface MedicineOption {
  _id: string;
  name: string;
  brand?: string;
  purchasePrice?: number;
  sellingPrice?: number;
  mrp?: number;
  batchNumber?: string;
  expiryDate?: string;
}

interface SupplierOption {
  _id: string;
  supplierName: string;
  phone?: string;
}

const initialItem: FormItem = {
  medicineId: "",
  batchNumber: "",
  expiryDate: "",
  quantity: 1,
  freeQuantity: 0,
  purchasePrice: 0,
  sellingPrice: 0,
  mrp: 0,
  taxRate: 0,
  discountAmount: 0,
};

const generateSupplierInvoiceNumber = () => {
  const now = new Date();
  const date = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0"),
  ].join("");
  const suffix = Math.floor(100000 + Math.random() * 900000);
  return `PH-INV-${date}-${suffix}`;
};

const createInitialForm = () => ({
  supplierName: "",
  supplierInvoiceNumber: generateSupplierInvoiceNumber(),
  purchaseDate: new Date().toISOString().split("T")[0],
  discountAmount: 0,
  paidAmount: 0,
  notes: "",
});

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10";

const labelClass = "mb-1.5 block text-sm font-medium text-slate-700";

const getDateValue = (value?: string) => (value ? value.slice(0, 10) : "");

const currency = (value: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value || 0));

export default function PurchaseForm({ purchase, onClose, onSubmit }: PurchaseFormProps) {
  const [form, setForm] = useState(createInitialForm);

  const [items, setItems] = useState<FormItem[]>([{ ...initialItem }]);

  const [medicines, setMedicines] = useState<MedicineOption[]>([]);
  const [loadingMedicines, setLoadingMedicines] = useState(true);

  const [suppliers, setSuppliers] = useState<SupplierOption[]>([]);
  const [loadingSuppliers, setLoadingSuppliers] = useState(true);
  const [supplierError, setSupplierError] = useState("");
  const [supplierSearch, setSupplierSearch] = useState("");
  const [openSupplierDropdown, setOpenSupplierDropdown] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [medicineSearch, setMedicineSearch] = useState<Record<number, string>>({});

  const [openMedicineIndex, setOpenMedicineIndex] = useState<number | null>(null);

  // -----------------------------------------
  // LOAD MEDICINES
  // -----------------------------------------

  useEffect(() => {
    let active = true;

    const loadMedicines = async () => {
      try {
        const result = await getMedicines();

        if (active) {
          setMedicines(Array.isArray(result?.medicines) ? result.medicines : []);
        }
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : "Unable to load medicines");
        }
      } finally {
        if (active) {
          setLoadingMedicines(false);
        }
      }
    };

    loadMedicines();

    return () => {
      active = false;
    };
  }, []);

  // -----------------------------------------
  // LOAD SUPPLIERS
  // -----------------------------------------

  useEffect(() => {
    let active = true;

    const loadSuppliers = async () => {
      try {
        const token = localStorage.getItem("pharmaos_token");

        const response = await fetch(`${API_URL}/suppliers`, {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          cache: "no-store",
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data?.message || "Unable to load suppliers");
        }

        const supplierList = Array.isArray(data?.suppliers)
          ? data.suppliers
          : Array.isArray(data?.data?.suppliers)
            ? data.data.suppliers
            : Array.isArray(data?.data)
              ? data.data
              : Array.isArray(data?.results)
                ? data.results
                : [];

        if (active) {
          setSuppliers(
            supplierList.filter(
              (supplier: SupplierOption) =>
                supplier &&
                typeof supplier._id === "string" &&
                typeof supplier.supplierName === "string",
            ),
          );
        }
      } catch (err) {
        if (active) {
          setSupplierError(err instanceof Error ? err.message : "Unable to load suppliers");
        }
      } finally {
        if (active) setLoadingSuppliers(false);
      }
    };

    void loadSuppliers();

    return () => {
      active = false;
    };
  }, []);

  // -----------------------------------------
  // LOAD PURCHASE FOR EDIT
  // -----------------------------------------

  useEffect(() => {
    if (!purchase) {
      setForm(createInitialForm());
      setSupplierSearch("");
      setOpenSupplierDropdown(false);
      setItems([{ ...initialItem }]);
      setMedicineSearch({});
      setOpenMedicineIndex(null);
      return;
    }

    setSupplierSearch(purchase.supplierName || "");
    setForm({
      supplierName: purchase.supplierName || "",
      supplierInvoiceNumber: purchase.supplierInvoiceNumber || generateSupplierInvoiceNumber(),
      purchaseDate: getDateValue(purchase.purchaseDate),
      discountAmount: purchase.discountAmount ?? 0,
      paidAmount: purchase.paidAmount ?? 0,
      notes: purchase.notes || "",
    });

    setItems(
      (purchase.items || []).map((item) => ({
        medicineId:
          typeof item.medicineId === "string"
            ? item.medicineId
            : (item.medicineId as { _id?: string })?._id || "",
        batchNumber: item.batchNumber || "",
        expiryDate: getDateValue(item.expiryDate),
        quantity: item.quantity ?? 1,
        freeQuantity: item.freeQuantity ?? 0,
        purchasePrice: item.purchasePrice ?? 0,
        sellingPrice: item.sellingPrice ?? 0,
        mrp: item.mrp ?? 0,
        taxRate: item.taxRate ?? 0,
        discountAmount: item.discountAmount ?? 0,
      })),
    );

    const names: Record<number, string> = {};

    (purchase.items || []).forEach((item, index) => {
      names[index] = item.medicineName || "";
    });

    setMedicineSearch(names);
  }, [purchase]);

  // -----------------------------------------
  // PURCHASE TOTALS
  // -----------------------------------------

  const totals = useMemo(() => {
    const subtotal = items.reduce(
      (sum, item) => sum + Number(item.quantity || 0) * Number(item.purchasePrice || 0),
      0,
    );

    const itemDiscount = items.reduce((sum, item) => sum + Number(item.discountAmount || 0), 0);

    const taxAmount = items.reduce((sum, item) => {
      const base = Math.max(
        0,
        Number(item.quantity || 0) * Number(item.purchasePrice || 0) -
          Number(item.discountAmount || 0),
      );

      return sum + (base * Number(item.taxRate || 0)) / 100;
    }, 0);

    const grandTotal = Math.max(
      0,
      subtotal - itemDiscount - Number(form.discountAmount || 0) + taxAmount,
    );

    return {
      subtotal,
      itemDiscount,
      taxAmount,
      grandTotal,
      balance: Math.max(0, grandTotal - Number(form.paidAmount || 0)),
    };
  }, [items, form.discountAmount, form.paidAmount]);

  // -----------------------------------------
  // FORM CHANGE
  // -----------------------------------------

  const handleFormChange = (field: keyof ReturnType<typeof createInitialForm>, value: string) => {
    const numberFields = ["discountAmount", "paidAmount"];

    setForm((previous) => ({
      ...previous,
      [field]: numberFields.includes(field) ? Number(value) : value,
    }));
  };

  // -----------------------------------------
  // SUPPLIER AUTOCOMPLETE
  // -----------------------------------------

  const filteredSuppliers = suppliers.filter((supplier) => {
    const query = supplierSearch.trim().toLowerCase();
    if (!query) return true;

    return (
      supplier.supplierName.toLowerCase().includes(query) ||
      (supplier.phone || "").toLowerCase().includes(query)
    );
  });

  const handleSupplierSearch = (value: string) => {
    setSupplierSearch(value);
    setForm((previous) => ({ ...previous, supplierName: "" }));
    setOpenSupplierDropdown(true);
  };

  const handleSupplierSelect = (supplier: SupplierOption) => {
    setSupplierSearch(supplier.supplierName);
    setForm((previous) => ({
      ...previous,
      supplierName: supplier.supplierName,
    }));
    setOpenSupplierDropdown(false);
  };

  // -----------------------------------------
  // ITEM CHANGE
  // -----------------------------------------

  const handleItemChange = (index: number, field: keyof FormItem, value: string) => {
    const numberFields = [
      "quantity",
      "freeQuantity",
      "purchasePrice",
      "sellingPrice",
      "mrp",
      "taxRate",
      "discountAmount",
    ];

    setItems((previous) =>
      previous.map((item, itemIndex) =>
        itemIndex === index
          ? {
              ...item,
              [field]: numberFields.includes(field) ? Number(value) : value,
            }
          : item,
      ),
    );
  };

  // -----------------------------------------
  // MEDICINE SELECTION
  // -----------------------------------------

  const handleMedicineChange = (index: number, medicine: MedicineOption) => {
    setItems((previous) =>
      previous.map((item, itemIndex) =>
        itemIndex === index
          ? {
              ...item,
              medicineId: medicine._id,
              batchNumber: medicine.batchNumber || "",
              expiryDate: getDateValue(medicine.expiryDate),
              purchasePrice: Number(medicine.purchasePrice || 0),
              sellingPrice: Number(medicine.sellingPrice || 0),
              mrp: Number(medicine.mrp || 0),
            }
          : item,
      ),
    );

    setMedicineSearch((previous) => ({
      ...previous,
      [index]: medicine.name,
    }));

    setOpenMedicineIndex(null);
  };

  // -----------------------------------------
  // MEDICINE SEARCH
  // -----------------------------------------

  const handleMedicineSearch = (index: number, value: string) => {
    setMedicineSearch((previous) => ({
      ...previous,
      [index]: value,
    }));

    setItems((previous) =>
      previous.map((item, itemIndex) =>
        itemIndex === index
          ? {
              ...item,
              medicineId: "",
              batchNumber: "",
              expiryDate: "",
              purchasePrice: 0,
              sellingPrice: 0,
              mrp: 0,
            }
          : item,
      ),
    );

    setOpenMedicineIndex(index);
  };

  // -----------------------------------------
  // ADD / REMOVE ITEMS
  // -----------------------------------------

  const addItem = () => {
    setItems((previous) => [...previous, { ...initialItem }]);

    setOpenMedicineIndex(null);
  };

  const removeItem = (index: number) => {
    if (items.length === 1) return;

    setItems((previous) => previous.filter((_, itemIndex) => itemIndex !== index));

    setMedicineSearch((previous) => {
      const next: Record<number, string> = {};

      Object.entries(previous).forEach(([key, value]) => {
        const oldIndex = Number(key);

        if (oldIndex < index) {
          next[oldIndex] = value;
        }

        if (oldIndex > index) {
          next[oldIndex - 1] = value;
        }
      });

      return next;
    });

    setOpenMedicineIndex(null);
  };

  // -----------------------------------------
  // SUBMIT
  // -----------------------------------------

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");

    if (loadingSuppliers) {
      setError("Please wait while suppliers are loading.");
      return;
    }

    if (!form.supplierName.trim()) {
      setError("Please select a supplier.");
      return;
    }

    if (!form.supplierInvoiceNumber.trim()) {
      setError("Supplier invoice number could not be generated. Please try again.");
      return;
    }

    if (!form.purchaseDate) {
      setError("Purchase date is required.");
      return;
    }

    if (!items.length || items.some((item) => !item.medicineId)) {
      setError("Please select a medicine for every item.");
      return;
    }

    const invalidItem = items.some(
      (item) =>
        !item.batchNumber.trim() ||
        !item.expiryDate ||
        item.quantity <= 0 ||
        item.freeQuantity < 0 ||
        item.purchasePrice < 0 ||
        item.sellingPrice < 0 ||
        item.mrp < 0 ||
        item.sellingPrice > item.mrp ||
        item.taxRate < 0 ||
        item.taxRate > 100 ||
        item.discountAmount < 0 ||
        item.discountAmount > item.quantity * item.purchasePrice,
    );

    if (invalidItem) {
      setError("Please check the batch, expiry, quantity and price values.");
      return;
    }

    if (form.paidAmount < 0 || form.paidAmount > totals.grandTotal) {
      setError("Paid amount must be between zero and the grand total.");
      return;
    }

    if (form.discountAmount < 0 || form.discountAmount > totals.subtotal - totals.itemDiscount) {
      setError("Please enter a valid purchase discount.");
      return;
    }

    const payload: PurchaseInput = {
      supplierName: form.supplierName.trim(),
      supplierInvoiceNumber: form.supplierInvoiceNumber.trim(),
      purchaseDate: form.purchaseDate,
      discountAmount: Number(form.discountAmount),
      paidAmount: Number(form.paidAmount),
      notes: form.notes.trim(),

      items: items.map((item) => ({
        ...item,
        quantity: Number(item.quantity),
        freeQuantity: Number(item.freeQuantity),
        purchasePrice: Number(item.purchasePrice),
        sellingPrice: Number(item.sellingPrice),
        mrp: Number(item.mrp),
        taxRate: Number(item.taxRate),
        discountAmount: Number(item.discountAmount),
      })),
    };

    try {
      setSaving(true);
      await onSubmit(payload);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to save purchase");
    } finally {
      setSaving(false);
    }
  };

  // -----------------------------------------
  // PAGE UI
  // -----------------------------------------

  return (
    <div className="w-full">
      <div className="w-full overflow-visible rounded-2xl border border-slate-200 bg-white shadow-sm">
        <form onSubmit={handleSubmit} className="w-full">
          <div className="space-y-7 p-5 sm:p-7">
            {/* SUPPLIER INFORMATION */}

            <section>
              <div className="mb-4">
                <h3 className="text-sm font-bold text-slate-800">Supplier Information</h3>

                <p className="mt-1 text-xs text-slate-500">Enter supplier and invoice details.</p>
              </div>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div className="relative">
                  <label className={labelClass}>Supplier Name *</label>

                  <div className="relative">
                    <input
                      required
                      autoComplete="off"
                      className={inputClass}
                      value={supplierSearch}
                      onFocus={() => setOpenSupplierDropdown(true)}
                      onChange={(e) => handleSupplierSearch(e.target.value)}
                      onBlur={() => {
                        // Delay closing so a dropdown option can be selected.
                        window.setTimeout(() => setOpenSupplierDropdown(false), 150);
                      }}
                      disabled={loadingSuppliers || saving}
                      placeholder={
                        loadingSuppliers
                          ? "Loading suppliers..."
                          : "Search supplier name or phone..."
                      }
                    />

                    <ChevronDown
                      size={17}
                      className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                  </div>

                  {openSupplierDropdown && !loadingSuppliers && (
                    <div className="absolute left-0 right-0 top-full z-40 mt-2 max-h-60 overflow-y-auto rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl">
                      {filteredSuppliers.length > 0 ? (
                        filteredSuppliers.map((supplier) => (
                          <button
                            key={supplier._id}
                            type="button"
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={() => handleSupplierSelect(supplier)}
                            className={`flex w-full items-center justify-between gap-3 rounded-lg px-3 py-3 text-left transition hover:bg-emerald-50 ${
                              form.supplierName === supplier.supplierName ? "bg-emerald-50" : ""
                            }`}
                          >
                            <span className="min-w-0">
                              <span className="block truncate text-sm font-semibold text-slate-800">
                                {supplier.supplierName}
                              </span>
                              <span className="mt-1 block text-xs text-slate-500">
                                {supplier.phone || "Phone not available"}
                              </span>
                            </span>
                            {form.supplierName === supplier.supplierName && (
                              <Check size={16} className="shrink-0 text-emerald-600" />
                            )}
                          </button>
                        ))
                      ) : (
                        <p className="px-3 py-5 text-center text-sm text-slate-500">
                          No matching suppliers found.
                        </p>
                      )}
                    </div>
                  )}

                  {supplierError ? (
                    <p className="mt-1.5 text-xs text-red-600">{supplierError}</p>
                  ) : !loadingSuppliers && suppliers.length === 0 ? (
                    <p className="mt-1.5 text-xs text-amber-600">
                      Please add a supplier before creating a purchase.
                    </p>
                  ) : (
                    <p className="mt-1.5 text-xs text-slate-400">
                      Type to search and select a registered supplier.
                    </p>
                  )}
                </div>

                <div>
                  <label className={labelClass}>Supplier Invoice Number (Auto-generated)</label>

                  <input
                    readOnly
                    className={`${inputClass} cursor-not-allowed bg-slate-50 font-medium text-slate-600`}
                    value={form.supplierInvoiceNumber}
                    placeholder="Generating invoice number..."
                  />

                  <p className="mt-1.5 text-xs text-slate-400">
                    Generated automatically for this purchase.
                  </p>
                </div>

                <div>
                  <label className={labelClass}>Purchase Date *</label>

                  <input
                    required
                    type="date"
                    className={inputClass}
                    value={form.purchaseDate}
                    onChange={(e) => handleFormChange("purchaseDate", e.target.value)}
                  />
                </div>
              </div>
            </section>

            {/* PURCHASE ITEMS */}

            <section>
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-slate-800">Purchase Items</h3>

                  <p className="mt-1 text-xs text-slate-500">Search and add medicine batches.</p>
                </div>

                <button
                  type="button"
                  onClick={addItem}
                  disabled={loadingMedicines || medicines.length === 0 || saving}
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Plus size={17} />
                  Add Medicine
                </button>
              </div>

              {loadingMedicines ? (
                <div className="rounded-xl border border-slate-200 p-5 text-sm text-slate-500">
                  Loading medicines...
                </div>
              ) : medicines.length === 0 ? (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-700">
                  No medicines found. Please add medicines first.
                </div>
              ) : (
                <div className="space-y-4">
                  {items.map((item, index) => {
                    const query = (medicineSearch[index] || "").trim().toLowerCase();

                    const filteredMedicines = medicines
                      .filter((medicine) => {
                        if (!query) return true;

                        return (
                          medicine.name?.toLowerCase().includes(query) ||
                          medicine.brand?.toLowerCase().includes(query) ||
                          medicine._id.toLowerCase().includes(query)
                        );
                      })
                      .slice(0, 50);

                    const selectedMedicine = medicines.find(
                      (medicine) => medicine._id === item.medicineId,
                    );

                    const itemBase = item.quantity * item.purchasePrice - item.discountAmount;

                    const itemTotal = Math.max(0, itemBase + (itemBase * item.taxRate) / 100);

                    return (
                      <div
                        key={index}
                        className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5"
                      >
                        <div className="mb-4 flex items-center justify-between">
                          <div>
                            <h4 className="text-sm font-semibold text-slate-800">
                              Medicine #{index + 1}
                            </h4>

                            <p className="mt-1 text-xs text-slate-500">
                              Batch, expiry and pricing details
                            </p>
                          </div>

                          <button
                            type="button"
                            onClick={() => removeItem(index)}
                            disabled={items.length === 1 || saving}
                            title="Remove medicine"
                            className="rounded-lg p-2 text-red-500 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-30"
                          >
                            <Trash2 size={17} />
                          </button>
                        </div>

                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                          {/* MEDICINE SEARCH */}

                          <div className="relative sm:col-span-2">
                            <label className={labelClass}>Select Medicine *</label>

                            <div className="relative">
                              <Search
                                size={17}
                                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                              />

                              <input
                                required={!item.medicineId}
                                autoComplete="off"
                                className={`${inputClass} pl-10 pr-10`}
                                value={medicineSearch[index] ?? selectedMedicine?.name ?? ""}
                                placeholder="Search medicine name, brand or code..."
                                onFocus={() => setOpenMedicineIndex(index)}
                                onChange={(e) => handleMedicineSearch(index, e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === "Escape") {
                                    setOpenMedicineIndex(null);
                                  }
                                }}
                              />

                              <button
                                type="button"
                                onClick={() =>
                                  setOpenMedicineIndex(openMedicineIndex === index ? null : index)
                                }
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                                aria-label="Toggle medicine results"
                              >
                                <ChevronDown size={17} />
                              </button>
                            </div>

                            {openMedicineIndex === index && (
                              <div className="absolute left-0 right-0 top-full z-30 mt-2 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
                                <div className="flex items-center justify-between border-b border-slate-100 px-3 py-2">
                                  <span className="text-xs font-semibold text-slate-500">
                                    {filteredMedicines.length} matching medicines
                                  </span>

                                  <button
                                    type="button"
                                    onClick={() => setOpenMedicineIndex(null)}
                                    className="text-xs font-medium text-slate-500 hover:text-slate-800"
                                  >
                                    Close
                                  </button>
                                </div>

                                <div className="max-h-56 overflow-y-auto p-1.5">
                                  {filteredMedicines.length > 0 ? (
                                    filteredMedicines.map((medicine) => (
                                      <button
                                        key={medicine._id}
                                        type="button"
                                        onClick={() => handleMedicineChange(index, medicine)}
                                        className="flex w-full items-center justify-between gap-3 rounded-lg px-3 py-3 text-left transition hover:bg-emerald-50"
                                      >
                                        <span className="min-w-0">
                                          <span className="block truncate text-sm font-semibold text-slate-800">
                                            {medicine.name}
                                          </span>

                                          <span className="mt-1 block truncate text-xs text-slate-500">
                                            {medicine.brand || "No brand"}
                                          </span>
                                        </span>

                                        {item.medicineId === medicine._id ? (
                                          <Check size={17} className="shrink-0 text-emerald-600" />
                                        ) : (
                                          <span className="shrink-0 text-xs font-semibold text-emerald-600">
                                            Select
                                          </span>
                                        )}
                                      </button>
                                    ))
                                  ) : (
                                    <p className="px-4 py-7 text-center text-sm text-slate-500">
                                      No matching medicines found.
                                    </p>
                                  )}
                                </div>
                              </div>
                            )}

                            {item.medicineId && (
                              <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                                <Check size={14} />
                                Selected: {selectedMedicine?.name || medicineSearch[index]}
                              </p>
                            )}
                          </div>

                          {/* BATCH */}

                          <div>
                            <label className={labelClass}>Batch Number *</label>

                            <input
                              required
                              className={inputClass}
                              value={item.batchNumber}
                              onChange={(e) =>
                                handleItemChange(index, "batchNumber", e.target.value)
                              }
                              placeholder="Batch number from selected medicine"
                            />
                            <p className="mt-1.5 text-xs text-slate-400">
                              Automatically filled from the selected medicine record.
                            </p>
                          </div>

                          {/* EXPIRY */}

                          <div>
                            <label className={labelClass}>Expiry Date *</label>

                            <input
                              required
                              type="date"
                              className={inputClass}
                              value={item.expiryDate}
                              onChange={(e) =>
                                handleItemChange(index, "expiryDate", e.target.value)
                              }
                            />
                          </div>

                          {/* QUANTITY */}

                          <div>
                            <label className={labelClass}>Quantity *</label>

                            <input
                              required
                              type="number"
                              min="1"
                              className={inputClass}
                              value={item.quantity}
                              onChange={(e) => handleItemChange(index, "quantity", e.target.value)}
                            />
                          </div>

                          {/* FREE QUANTITY */}

                          <div>
                            <label className={labelClass}>Free Quantity</label>

                            <input
                              type="number"
                              min="0"
                              className={inputClass}
                              value={item.freeQuantity}
                              onChange={(e) =>
                                handleItemChange(index, "freeQuantity", e.target.value)
                              }
                            />
                          </div>

                          {/* PURCHASE PRICE */}

                          <div>
                            <label className={labelClass}>Purchase Price *</label>

                            <input
                              required
                              type="number"
                              min="0"
                              step="0.01"
                              className={inputClass}
                              value={item.purchasePrice}
                              onChange={(e) =>
                                handleItemChange(index, "purchasePrice", e.target.value)
                              }
                            />
                          </div>

                          {/* SELLING PRICE */}

                          <div>
                            <label className={labelClass}>Selling Price *</label>

                            <input
                              required
                              type="number"
                              min="0"
                              step="0.01"
                              className={inputClass}
                              value={item.sellingPrice}
                              onChange={(e) =>
                                handleItemChange(index, "sellingPrice", e.target.value)
                              }
                            />
                          </div>

                          {/* MRP */}

                          <div>
                            <label className={labelClass}>MRP *</label>

                            <input
                              required
                              type="number"
                              min="0"
                              step="0.01"
                              className={inputClass}
                              value={item.mrp}
                              onChange={(e) => handleItemChange(index, "mrp", e.target.value)}
                            />
                          </div>

                          {/* TAX */}

                          <div>
                            <label className={labelClass}>Tax Rate (%)</label>

                            <input
                              type="number"
                              min="0"
                              max="100"
                              step="0.01"
                              className={inputClass}
                              value={item.taxRate}
                              onChange={(e) => handleItemChange(index, "taxRate", e.target.value)}
                            />
                          </div>

                          {/* DISCOUNT */}

                          <div>
                            <label className={labelClass}>Item Discount (₹)</label>

                            <input
                              type="number"
                              min="0"
                              step="0.01"
                              className={inputClass}
                              value={item.discountAmount}
                              onChange={(e) =>
                                handleItemChange(index, "discountAmount", e.target.value)
                              }
                            />
                          </div>

                          {/* ITEM TOTAL */}

                          <div className="sm:col-span-2">
                            <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-4 py-3">
                              <span className="text-sm text-slate-500">Item Amount</span>

                              <span className="font-bold text-slate-900">
                                {currency(itemTotal)}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                  {/* BOTTOM ADD MEDICINE BUTTON */}

                  {/* BOTTOM ADD MEDICINE BUTTON */}

                  {items.length > 2 && (
                    <div className="flex justify-end border-t border-slate-200 pt-4">
                      <button
                        type="button"
                        onClick={addItem}
                        disabled={loadingMedicines || medicines.length === 0 || saving}
                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-emerald-700 hover:shadow-md disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <Plus size={18} />
                        Add Another Medicine
                      </button>
                    </div>
                  )}
                </div>
              )}
            </section>

            {/* ADDITIONAL INFORMATION AND SUMMARY */}

            <section className="grid grid-cols-1 gap-5 lg:grid-cols-2">
              <div>
                <h3 className="mb-3 text-sm font-bold text-slate-800">Additional Information</h3>

                <label className={labelClass}>Notes</label>

                <textarea
                  rows={5}
                  className={inputClass}
                  value={form.notes}
                  onChange={(e) => handleFormChange("notes", e.target.value)}
                  placeholder="Additional purchase information..."
                />
              </div>

              {/* PURCHASE SUMMARY */}

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 sm:p-5">
                <h3 className="mb-4 text-sm font-bold text-slate-800">Purchase Summary</h3>

                <div className="space-y-3 text-sm">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Subtotal</span>

                    <span className="font-medium text-slate-800">{currency(totals.subtotal)}</span>
                  </div>

                  <div className="flex justify-between">
                    <span className="text-slate-500">Item Discount</span>

                    <span className="text-slate-800">- {currency(totals.itemDiscount)}</span>
                  </div>

                  <div>
                    <label className={labelClass}>Purchase Discount (₹)</label>

                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      className={inputClass}
                      value={form.discountAmount}
                      onChange={(e) => handleFormChange("discountAmount", e.target.value)}
                    />
                  </div>

                  <div className="flex justify-between">
                    <span className="text-slate-500">Tax Amount</span>

                    <span className="font-medium text-slate-800">{currency(totals.taxAmount)}</span>
                  </div>

                  <div className="border-t border-slate-200 pt-3">
                    <div className="flex justify-between text-base font-bold text-slate-900">
                      <span>Grand Total</span>
                      <span>{currency(totals.grandTotal)}</span>
                    </div>
                  </div>

                  <div>
                    <label className={labelClass}>Paid Amount (₹)</label>

                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      className={inputClass}
                      value={form.paidAmount}
                      onChange={(e) => handleFormChange("paidAmount", e.target.value)}
                    />
                  </div>

                  <div className="flex justify-between border-t border-slate-200 pt-3 font-semibold text-amber-700">
                    <span>Balance Due</span>
                    <span>{currency(totals.balance)}</span>
                  </div>
                </div>
              </div>
            </section>

            {/* ERROR */}

            {error && (
              <div
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
              >
                {error}
              </div>
            )}
          </div>

          {/* PAGE FOOTER */}

          <div className="flex flex-col-reverse gap-3 border-t border-slate-100 bg-slate-50 px-5 py-4 sm:flex-row sm:justify-end sm:px-7">
            <button
              type="button"
              disabled={saving}
              onClick={onClose}
              className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-100 disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={
                saving ||
                loadingMedicines ||
                medicines.length === 0 ||
                loadingSuppliers ||
                suppliers.length === 0
              }
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? "Saving..." : purchase ? "Update Purchase" : "Save Purchase"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
