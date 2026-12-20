"use client";

import { useEffect, useState } from "react";
import { X, Building2, User, Phone, Mail, MapPin, FileText, Loader2, Save } from "lucide-react";

import { Supplier, SupplierInput } from "@/lib/supplier-api";

interface SupplierFormProps {
  supplier?: Supplier | null;
  onClose: () => void;
  onSubmit: (data: SupplierInput) => Promise<void>;
}

const initialForm: SupplierInput = {
  supplierName: "",
  contactPerson: "",
  phone: "",
  alternatePhone: "",
  email: "",
  gstNumber: "",
  drugLicenseNumber: "",
  address: "",
  city: "",
  state: "Tamil Nadu",
  pincode: "",
  openingBalance: 0,
  notes: "",
  status: "active",
};

export default function SupplierForm({ supplier, onClose, onSubmit }: SupplierFormProps) {
  const [form, setForm] = useState<SupplierInput>(initialForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (supplier) {
      setForm({
        supplierName: supplier.supplierName || "",
        contactPerson: supplier.contactPerson || "",
        phone: supplier.phone || "",
        alternatePhone: supplier.alternatePhone || "",
        email: supplier.email || "",
        gstNumber: supplier.gstNumber || "",
        drugLicenseNumber: supplier.drugLicenseNumber || "",
        address: supplier.address || "",
        city: supplier.city || "",
        state: supplier.state || "",
        pincode: supplier.pincode || "",
        openingBalance: supplier.openingBalance || 0,
        notes: supplier.notes || "",
        status: supplier.status || "active",
      });
    } else {
      setForm(initialForm);
    }
  }, [supplier]);

  const updateField = (field: keyof SupplierInput, value: string | number) => {
    setForm((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");

    if (!form.supplierName.trim()) {
      setError("Supplier name is required");
      return;
    }

    if (!/^\+?[0-9]{10,15}$/.test(form.phone.trim())) {
      setError("Enter a valid phone number (10–15 digits)");
      return;
    }

    if (form.alternatePhone?.trim() && !/^\+?[0-9]{10,15}$/.test(form.alternatePhone.trim())) {
      setError("Enter a valid alternate phone number");
      return;
    }

    if (form.email?.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      setError("Enter a valid email address");
      return;
    }

    if (form.pincode?.trim() && !/^[0-9]{6}$/.test(form.pincode.trim())) {
      setError("Pincode must contain 6 digits");
      return;
    }

    setSaving(true);

    try {
      const payload: SupplierInput = {
        ...form,
        supplierName: form.supplierName.trim(),
        contactPerson: form.contactPerson?.trim(),
        phone: form.phone.trim(),
        alternatePhone: form.alternatePhone?.trim(),
        email: form.email?.trim().toLowerCase(),
        gstNumber: form.gstNumber?.trim().toUpperCase(),
        drugLicenseNumber: form.drugLicenseNumber?.trim().toUpperCase(),
        address: form.address?.trim(),
        city: form.city?.trim(),
        state: form.state?.trim(),
        pincode: form.pincode?.trim(),
        openingBalance: Number(form.openingBalance || 0),
        notes: form.notes?.trim(),
      };

      await onSubmit(payload);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save supplier");
    } finally {
      setSaving(false);
    }
  };

  const inputClass =
    "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10";

  const labelClass = "mb-1.5 block text-sm font-semibold text-slate-700";

  const renderInput = (
    label: string,
    field: keyof SupplierInput,
    placeholder: string,
    icon?: React.ReactNode,
    type = "text",
  ) => (
    <div>
      <label className={labelClass}>{label}</label>
      <div className="relative">
        {icon && (
          <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400">
            {icon}
          </span>
        )}

        <input
          type={type}
          value={String(form[field] ?? "")}
          onChange={(e) =>
            updateField(field, type === "number" ? Number(e.target.value) : e.target.value)
          }
          placeholder={placeholder}
          min={type === "number" ? 0 : undefined}
          className={`${inputClass} ${icon ? "pl-10" : ""}`}
        />
      </div>
    </div>
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-3 backdrop-blur-sm sm:p-5"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !saving) onClose();
      }}
    >
      <div className="flex max-h-[94vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 sm:px-7">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <Building2 size={22} />
            </div>

            <div>
              <h2 className="text-lg font-bold text-slate-900">
                {supplier ? "Edit Supplier" : "Add New Supplier"}
              </h2>
              <p className="text-xs text-slate-500">Manage your supplier information</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="rounded-xl p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
          >
            <X size={20} />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="flex-1 space-y-7 overflow-y-auto p-5 sm:p-7">
            {error && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                {error}
              </div>
            )}

            {/* Basic Information */}
            <section>
              <div className="mb-4 flex items-center gap-2">
                <Building2 size={18} className="text-emerald-600" />
                <h3 className="font-bold text-slate-800">Basic Information</h3>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  {renderInput(
                    "Supplier Name *",
                    "supplierName",
                    "Enter supplier / company name",
                    <Building2 size={17} />,
                  )}
                </div>

                {renderInput(
                  "Contact Person",
                  "contactPerson",
                  "Enter contact person",
                  <User size={17} />,
                )}

                {renderInput("Phone Number *", "phone", "Enter phone number", <Phone size={17} />)}

                {renderInput(
                  "Alternate Phone",
                  "alternatePhone",
                  "Enter alternate number",
                  <Phone size={17} />,
                )}

                {renderInput(
                  "Email Address",
                  "email",
                  "supplier@example.com",
                  <Mail size={17} />,
                  "email",
                )}
              </div>
            </section>

            {/* Business Information */}
            <section className="border-t border-slate-100 pt-6">
              <div className="mb-4 flex items-center gap-2">
                <FileText size={18} className="text-emerald-600" />
                <h3 className="font-bold text-slate-800">Business Information</h3>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {renderInput("GST Number", "gstNumber", "Enter GSTIN")}

                {renderInput(
                  "Drug License Number",
                  "drugLicenseNumber",
                  "Enter drug license number",
                )}

                {renderInput("Opening Balance", "openingBalance", "0.00", undefined, "number")}

                <div>
                  <label className={labelClass}>Supplier Status</label>
                  <select
                    value={form.status}
                    onChange={(e) => updateField("status", e.target.value as "active" | "inactive")}
                    className={inputClass}
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </div>
              </div>
            </section>

            {/* Address */}
            <section className="border-t border-slate-100 pt-6">
              <div className="mb-4 flex items-center gap-2">
                <MapPin size={18} className="text-emerald-600" />
                <h3 className="font-bold text-slate-800">Address Information</h3>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  {renderInput("Address", "address", "Door no, street, area")}
                </div>

                {renderInput("City", "city", "Enter city")}
                {renderInput("State", "state", "Enter state")}
                {renderInput("Pincode", "pincode", "6-digit pincode")}
              </div>
            </section>

            {/* Notes */}
            <section className="border-t border-slate-100 pt-6">
              <label className={labelClass}>Additional Notes</label>
              <textarea
                rows={3}
                value={form.notes || ""}
                onChange={(e) => updateField("notes", e.target.value)}
                placeholder="Add any additional supplier information..."
                className={`${inputClass} resize-none`}
              />
            </section>
          </div>

          {/* Footer */}
          <div className="flex flex-col-reverse gap-3 border-t border-slate-100 bg-slate-50/70 px-5 py-4 sm:flex-row sm:justify-end sm:px-7">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-100 disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? <Loader2 size={17} className="animate-spin" /> : <Save size={17} />}

              {saving ? "Saving..." : supplier ? "Update Supplier" : "Create Supplier"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
