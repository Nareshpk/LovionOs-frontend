"use client";

import { useEffect, useState, type FormEvent } from "react";
import {
  X, Building2, Phone, Mail, MapPin, UserRound, BedDouble,
  FileText, Save, Loader2,
} from "lucide-react";
import type {
  HospitalBranch,
  HospitalBranchInput,
  BranchStatus,
} from "@/lib/hospital-branch-api";

interface BranchFormProps {
  branch?: HospitalBranch | null;
  onClose: () => void;
  onSubmit: (data: HospitalBranchInput) => Promise<void>;
}

const emptyForm: HospitalBranchInput = {
  branchName: "",
  branchCode: "",
  registrationNumber: "",
  contactPerson: "",
  phone: "",
  alternatePhone: "",
  email: "",
  address: "",
  city: "",
  state: "",
  country: "India",
  pincode: "",
  totalBeds: 0,
  status: "active",
};

export default function BranchForm({
  branch,
  onClose,
  onSubmit,
}: BranchFormProps) {
  const [form, setForm] = useState<HospitalBranchInput>(emptyForm);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");

  useEffect(() => {
    if (branch) {
      setForm({
        branchName: branch.branchName || "",
        branchCode: branch.branchCode || "",
        registrationNumber: branch.registrationNumber || "",
        contactPerson: branch.contactPerson || "",
        phone: branch.phone || "",
        alternatePhone: branch.alternatePhone || "",
        email: branch.email || "",
        address: branch.address || "",
        city: branch.city || "",
        state: branch.state || "",
        country: branch.country || "India",
        pincode: branch.pincode || "",
        totalBeds: Number(branch.totalBeds || 0),
        status: branch.status || "active",
      });
    } else {
      setForm(emptyForm);
    }
    setErrors({});
    setSubmitError("");
  }, [branch]);

  const updateField = <K extends keyof HospitalBranchInput>(
    field: K,
    value: HospitalBranchInput[K],
  ) => {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: "" }));
  };

  const validate = () => {
    const next: Record<string, string> = {};
    if (!form.branchName.trim()) next.branchName = "Branch name is required";
    if (!form.branchCode.trim()) next.branchCode = "Branch code is required";
    if (!form.phone.trim()) {
      next.phone = "Phone number is required";
    } else if (!/^\+?[0-9]{10,15}$/.test(form.phone.trim())) {
      next.phone = "Enter a valid phone number";
    }
    if (
      form.alternatePhone?.trim() &&
      !/^\+?[0-9]{10,15}$/.test(form.alternatePhone.trim())
    ) {
      next.alternatePhone = "Enter a valid alternate phone";
    }
    if (
      form.email?.trim() &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())
    ) {
      next.email = "Enter a valid email address";
    }
    if (!form.address.trim()) next.address = "Address is required";
    if (!form.city.trim()) next.city = "City is required";
    if (!form.state.trim()) next.state = "State is required";
    if (!/^[0-9]{6}$/.test(form.pincode.trim())) {
      next.pincode = "Pincode must contain 6 digits";
    }
    if (!Number.isFinite(Number(form.totalBeds)) || Number(form.totalBeds) < 0) {
      next.totalBeds = "Enter a valid bed count";
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!validate()) return;

    try {
      setSubmitting(true);
      setSubmitError("");
      await onSubmit({
        ...form,
        branchName: form.branchName.trim(),
        branchCode: form.branchCode.trim().toUpperCase(),
        registrationNumber: form.registrationNumber?.trim() || "",
        contactPerson: form.contactPerson?.trim() || "",
        phone: form.phone.trim(),
        alternatePhone: form.alternatePhone?.trim() || "",
        email: form.email?.trim().toLowerCase() || "",
        address: form.address.trim(),
        city: form.city.trim(),
        state: form.state.trim(),
        country: form.country.trim() || "India",
        pincode: form.pincode.trim(),
        totalBeds: Number(form.totalBeds || 0),
      });
    } catch (error) {
      setSubmitError(
        error instanceof Error ? error.message : "Unable to save branch",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass =
    "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100";
  const labelClass = "mb-2 block text-sm font-semibold text-slate-700";
  const renderError = (field: string) =>
    errors[field] ? (
      <p className="mt-1 text-xs text-red-600">{errors[field]}</p>
    ) : null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-3 backdrop-blur-sm">
      <div className="flex max-h-[94vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-emerald-50 p-3 text-emerald-600">
              <Building2 size={21} />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                {branch ? "Edit Branch" : "Add New Branch"}
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Enter branch details, contact information and bed capacity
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

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="flex-1 space-y-6 overflow-y-auto p-5 sm:p-6">
            <section>
              <div className="mb-4 flex items-center gap-2">
                <Building2 size={17} className="text-emerald-600" />
                <h3 className="font-bold text-slate-900">Branch Information</h3>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className={labelClass}>Branch Name <span className="text-red-500">*</span></label>
                  <input value={form.branchName} onChange={(e) => updateField("branchName", e.target.value)} placeholder="Enter branch name" className={inputClass} />
                  {renderError("branchName")}
                </div>
                <div>
                  <label className={labelClass}>Branch Code <span className="text-red-500">*</span></label>
                  <input value={form.branchCode} onChange={(e) => updateField("branchCode", e.target.value.toUpperCase())} placeholder="e.g. MAIN-001" className={inputClass} />
                  {renderError("branchCode")}
                </div>
                <div>
                  <label className={labelClass}>Registration Number</label>
                  <input value={form.registrationNumber} onChange={(e) => updateField("registrationNumber", e.target.value)} placeholder="Branch registration number" className={inputClass} />
                </div>
                <div>
                  <label className={labelClass}>Contact Person</label>
                  <div className="relative">
                    <UserRound size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input value={form.contactPerson} onChange={(e) => updateField("contactPerson", e.target.value)} placeholder="Contact person name" className={`${inputClass} pl-10`} />
                  </div>
                </div>
                <div>
                  <label className={labelClass}>Total Beds</label>
                  <div className="relative">
                    <BedDouble size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input type="number" min="0" value={form.totalBeds} onChange={(e) => updateField("totalBeds", Number(e.target.value))} className={`${inputClass} pl-10`} />
                  </div>
                  {renderError("totalBeds")}
                </div>
                <div>
                  <label className={labelClass}>Branch Status</label>
                  <select value={form.status} onChange={(e) => updateField("status", e.target.value as BranchStatus)} className={inputClass}>
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </div>
              </div>
            </section>

            <div className="border-t border-slate-100" />

            <section>
              <div className="mb-4 flex items-center gap-2">
                <Phone size={17} className="text-emerald-600" />
                <h3 className="font-bold text-slate-900">Contact Information</h3>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className={labelClass}>Phone Number <span className="text-red-500">*</span></label>
                  <input value={form.phone} onChange={(e) => updateField("phone", e.target.value)} placeholder="9876543210" className={inputClass} />
                  {renderError("phone")}
                </div>
                <div>
                  <label className={labelClass}>Alternate Phone</label>
                  <input value={form.alternatePhone} onChange={(e) => updateField("alternatePhone", e.target.value)} placeholder="Alternate phone number" className={inputClass} />
                  {renderError("alternatePhone")}
                </div>
                <div className="sm:col-span-2">
                  <label className={labelClass}>Email Address</label>
                  <div className="relative">
                    <Mail size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input type="email" value={form.email} onChange={(e) => updateField("email", e.target.value)} placeholder="branch@example.com" className={`${inputClass} pl-10`} />
                  </div>
                  {renderError("email")}
                </div>
              </div>
            </section>

            <div className="border-t border-slate-100" />

            <section>
              <div className="mb-4 flex items-center gap-2">
                <MapPin size={17} className="text-emerald-600" />
                <h3 className="font-bold text-slate-900">Address Information</h3>
              </div>
              <div className="space-y-4">
                <div>
                  <label className={labelClass}>Address <span className="text-red-500">*</span></label>
                  <textarea rows={2} value={form.address} onChange={(e) => updateField("address", e.target.value)} placeholder="Street, building, area..." className={`${inputClass} resize-none`} />
                  {renderError("address")}
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className={labelClass}>City <span className="text-red-500">*</span></label>
                    <input value={form.city} onChange={(e) => updateField("city", e.target.value)} placeholder="Chennai" className={inputClass} />
                    {renderError("city")}
                  </div>
                  <div>
                    <label className={labelClass}>State <span className="text-red-500">*</span></label>
                    <input value={form.state} onChange={(e) => updateField("state", e.target.value)} placeholder="Tamil Nadu" className={inputClass} />
                    {renderError("state")}
                  </div>
                  <div>
                    <label className={labelClass}>Country</label>
                    <input value={form.country} onChange={(e) => updateField("country", e.target.value)} className={inputClass} />
                  </div>
                  <div>
                    <label className={labelClass}>Pincode <span className="text-red-500">*</span></label>
                    <input value={form.pincode} onChange={(e) => updateField("pincode", e.target.value.replace(/\D/g, "").slice(0, 6))} maxLength={6} placeholder="600001" className={inputClass} />
                    {renderError("pincode")}
                  </div>
                </div>
              </div>
            </section>

            {submitError && (
              <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                {submitError}
              </div>
            )}
          </div>

          <div className="flex flex-wrap justify-end gap-3 border-t border-slate-100 bg-white px-5 py-4 sm:px-6">
            <button type="button" onClick={onClose} disabled={submitting} className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50">
              Cancel
            </button>
            <button type="submit" disabled={submitting} className="flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60">
              {submitting ? <Loader2 size={17} className="animate-spin" /> : <Save size={17} />}
              {submitting ? "Saving..." : branch ? "Update Branch" : "Create Branch"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
