"use client";

import { useEffect, useState } from "react";
import { X, UserRound, Phone, Mail, MapPin, Save, Loader2, FileText, Wallet } from "lucide-react";

import type { Customer, CustomerInput, CustomerStatus } from "@/lib/customer-api";

interface CustomerFormProps {
  customer?: Customer | null;
  onClose: () => void;
  onSubmit: (data: CustomerInput) => Promise<void>;
}

const emptyForm: CustomerInput = {
  customerName: "",
  phone: "",
  alternatePhone: "",
  email: "",
  gstNumber: "",
  address: "",
  city: "",
  state: "",
  pincode: "",
  openingBalance: 0,
  notes: "",
  status: "active",
};

export default function CustomerForm({ customer, onClose, onSubmit }: CustomerFormProps) {
  const [form, setForm] = useState<CustomerInput>(emptyForm);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");

  useEffect(() => {
    if (customer) {
      setForm({
        customerName: customer.customerName || "",
        phone: customer.phone || "",
        alternatePhone: customer.alternatePhone || "",
        email: customer.email || "",
        gstNumber: customer.gstNumber || "",
        address: customer.address || "",
        city: customer.city || "",
        state: customer.state || "",
        pincode: customer.pincode || "",
        openingBalance: customer.openingBalance || 0,
        notes: customer.notes || "",
        status: customer.status || "active",
      });
    } else {
      setForm(emptyForm);
    }
  }, [customer]);

  const updateField = <K extends keyof CustomerInput>(field: K, value: CustomerInput[K]) => {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));

    setErrors((current) => ({
      ...current,
      [field]: "",
    }));
  };

  const validate = () => {
    const nextErrors: Record<string, string> = {};

    if (!form.customerName.trim()) {
      nextErrors.customerName = "Customer name is required";
    }

    if (!form.phone.trim()) {
      nextErrors.phone = "Phone number is required";
    } else if (!/^\+?[0-9]{10,15}$/.test(form.phone.trim())) {
      nextErrors.phone = "Enter a valid phone number";
    }

    if (form.alternatePhone?.trim()) {
      if (!/^\+?[0-9]{10,15}$/.test(form.alternatePhone.trim())) {
        nextErrors.alternatePhone = "Enter a valid alternate phone";
      }
    }

    if (form.email?.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      nextErrors.email = "Enter a valid email address";
    }

    if (
      form.gstNumber?.trim() &&
      !/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][A-Z0-9]Z[A-Z0-9]$/i.test(form.gstNumber.trim())
    ) {
      nextErrors.gstNumber = "Enter a valid GST number";
    }

    if (form.pincode?.trim() && !/^[0-9]{6}$/.test(form.pincode.trim())) {
      nextErrors.pincode = "Pincode must contain 6 digits";
    }

    if (!Number.isFinite(Number(form.openingBalance)) || Number(form.openingBalance) < 0) {
      nextErrors.openingBalance = "Enter a valid opening balance";
    }

    setErrors(nextErrors);

    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!validate()) return;

    try {
      setSubmitting(true);
      setSubmitError("");

      const payload: CustomerInput = {
        customerName: form.customerName.trim(),
        phone: form.phone.trim(),
        alternatePhone: form.alternatePhone?.trim() || "",
        email: form.email?.trim().toLowerCase() || "",
        gstNumber: form.gstNumber?.trim().toUpperCase() || "",
        address: form.address?.trim() || "",
        city: form.city?.trim() || "",
        state: form.state?.trim() || "",
        pincode: form.pincode?.trim() || "",
        openingBalance: Number(form.openingBalance || 0),
        notes: form.notes?.trim() || "",
        status: form.status || "active",
      };

      await onSubmit(payload);
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : "Unable to save customer");
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass =
    "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100";

  const labelClass = "mb-2 block text-sm font-semibold text-slate-700";

  const renderError = (field: string) =>
    errors[field] ? <p className="mt-1 text-xs text-red-600">{errors[field]}</p> : null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-3 backdrop-blur-sm">
      <div className="flex max-h-[94vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        {/* HEADER */}
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-emerald-50 p-3 text-emerald-600">
              <UserRound size={21} />
            </div>

            <div>
              <h2 className="text-lg font-bold text-slate-900">
                {customer ? "Edit Customer" : "Add New Customer"}
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Enter customer information and contact details
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
          >
            <X size={20} />
          </button>
        </div>

        {/* FORM */}
        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="flex-1 space-y-6 overflow-y-auto p-5 sm:p-6">
            {/* BASIC DETAILS */}
            <section>
              <div className="mb-4 flex items-center gap-2">
                <UserRound size={17} className="text-emerald-600" />
                <h3 className="font-bold text-slate-900">Basic Information</h3>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className={labelClass}>
                    Customer Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    value={form.customerName}
                    onChange={(e) => updateField("customerName", e.target.value)}
                    placeholder="Enter customer name"
                    className={inputClass}
                  />
                  {renderError("customerName")}
                </div>

                <div>
                  <label className={labelClass}>
                    Phone Number <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <Phone
                      size={16}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                    <input
                      value={form.phone}
                      onChange={(e) => updateField("phone", e.target.value)}
                      placeholder="9876543210"
                      className={`${inputClass} pl-10`}
                    />
                  </div>
                  {renderError("phone")}
                </div>

                <div>
                  <label className={labelClass}>Alternate Phone</label>
                  <input
                    value={form.alternatePhone}
                    onChange={(e) => updateField("alternatePhone", e.target.value)}
                    placeholder="Alternate phone number"
                    className={inputClass}
                  />
                  {renderError("alternatePhone")}
                </div>

                <div>
                  <label className={labelClass}>Email Address</label>
                  <div className="relative">
                    <Mail
                      size={16}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                    <input
                      type="email"
                      value={form.email}
                      onChange={(e) => updateField("email", e.target.value)}
                      placeholder="customer@example.com"
                      className={`${inputClass} pl-10`}
                    />
                  </div>
                  {renderError("email")}
                </div>
              </div>
            </section>

            <div className="border-t border-slate-100" />

            {/* BUSINESS DETAILS */}
            <section>
              <div className="mb-4 flex items-center gap-2">
                <FileText size={17} className="text-emerald-600" />
                <h3 className="font-bold text-slate-900">Business Information</h3>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className={labelClass}>GST Number</label>
                  <input
                    value={form.gstNumber}
                    onChange={(e) => updateField("gstNumber", e.target.value.toUpperCase())}
                    placeholder="33ABCDE1234F1Z5"
                    className={inputClass}
                  />
                  {renderError("gstNumber")}
                </div>

                <div>
                  <label className={labelClass}>Opening Balance (₹)</label>
                  <div className="relative">
                    <Wallet
                      size={16}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={form.openingBalance}
                      onChange={(e) => updateField("openingBalance", Number(e.target.value))}
                      className={`${inputClass} pl-10`}
                    />
                  </div>
                  {renderError("openingBalance")}
                </div>

                <div>
                  <label className={labelClass}>Customer Status</label>
                  <select
                    value={form.status}
                    onChange={(e) => updateField("status", e.target.value as CustomerStatus)}
                    className={inputClass}
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </div>
              </div>
            </section>

            <div className="border-t border-slate-100" />

            {/* ADDRESS */}
            <section>
              <div className="mb-4 flex items-center gap-2">
                <MapPin size={17} className="text-emerald-600" />
                <h3 className="font-bold text-slate-900">Address Information</h3>
              </div>

              <div className="space-y-4">
                <div>
                  <label className={labelClass}>Address</label>
                  <textarea
                    rows={2}
                    value={form.address}
                    onChange={(e) => updateField("address", e.target.value)}
                    placeholder="Street, building, area..."
                    className={`${inputClass} resize-none`}
                  />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div>
                    <label className={labelClass}>City</label>
                    <input
                      value={form.city}
                      onChange={(e) => updateField("city", e.target.value)}
                      placeholder="Karur"
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className={labelClass}>State</label>
                    <input
                      value={form.state}
                      onChange={(e) => updateField("state", e.target.value)}
                      placeholder="Tamil Nadu"
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className={labelClass}>Pincode</label>
                    <input
                      value={form.pincode}
                      onChange={(e) => updateField("pincode", e.target.value)}
                      placeholder="639001"
                      maxLength={6}
                      className={inputClass}
                    />
                    {renderError("pincode")}
                  </div>
                </div>
              </div>
            </section>

            {/* NOTES */}
            <section>
              <label className={labelClass}>Notes</label>
              <textarea
                rows={3}
                value={form.notes}
                onChange={(e) => updateField("notes", e.target.value)}
                placeholder="Additional customer information..."
                className={`${inputClass} resize-none`}
              />
            </section>

            {submitError && (
              <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                {submitError}
              </div>
            )}
          </div>

          {/* FOOTER */}
          <div className="flex flex-wrap justify-end gap-3 border-t border-slate-100 bg-white px-5 py-4 sm:px-6">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={submitting}
              className="flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? <Loader2 size={17} className="animate-spin" /> : <Save size={17} />}

              {submitting ? "Saving..." : customer ? "Update Customer" : "Create Customer"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
