"use client";

import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import {
  X, Building2, Hospital as HospitalIcon, MapPin, Phone, Mail,
  Globe, FileText, Save, Loader2,
} from "lucide-react";
import type { Hospital, HospitalInput, HospitalType, HospitalStatus } from "@/lib/hospital-api";

interface HospitalFormState {
  hospitalName: string;
  hospitalCode: string;
  registrationNumber: string;
  hospitalType: HospitalType;
  email: string;
  phone: string;
  website: string;
  logo: string;
  address: string;
  city: string;
  state: string;
  country: string;
  pincode: string;
  totalBeds: string;
  specialities: string;
  status: HospitalStatus;
}

const emptyForm: HospitalFormState = {
  hospitalName: "",
  hospitalCode: "",
  registrationNumber: "",
  hospitalType: "MULTI_SPECIALITY",
  email: "",
  phone: "",
  website: "",
  logo: "",
  address: "",
  city: "",
  state: "",
  country: "India",
  pincode: "",
  totalBeds: "0",
  specialities: "",
  status: "ACTIVE",
};

const toFormState = (hospital: Hospital): HospitalFormState => ({
  hospitalName: hospital.hospitalName || "",
  hospitalCode: hospital.hospitalCode || "",
  registrationNumber: hospital.registrationNumber || "",
  hospitalType: hospital.hospitalType || "MULTI_SPECIALITY",
  email: hospital.email || "",
  phone: hospital.phone || "",
  website: hospital.website || "",
  logo: hospital.logo || "",
  address: hospital.address || "",
  city: hospital.city || "",
  state: hospital.state || "",
  country: hospital.country || "India",
  pincode: hospital.pincode || "",
  totalBeds: String(hospital.totalBeds ?? 0),
  specialities: (hospital.specialities || []).join(", "),
  status: hospital.status || "ACTIVE",
});

const toHospitalInput = (form: HospitalFormState): HospitalInput => ({
  hospitalName: form.hospitalName.trim(),
  hospitalCode: form.hospitalCode.trim().toUpperCase(),
  registrationNumber: form.registrationNumber.trim(),
  hospitalType: form.hospitalType,
  email: form.email.trim().toLowerCase(),
  phone: form.phone.trim(),
  website: form.website.trim(),
  logo: form.logo.trim(),
  address: form.address.trim(),
  city: form.city.trim(),
  state: form.state.trim(),
  country: form.country.trim(),
  pincode: form.pincode.trim(),
  totalBeds: Number(form.totalBeds),
  specialities: form.specialities.split(",").map((item) => item.trim()).filter(Boolean),
  status: form.status,
});


export default function HospitalProfileForm({
  hospital,
  saving,
  onClose,
  onSubmit,
}: {
  hospital?: Hospital | null;
  saving: boolean;
  onClose: () => void;
  onSubmit: (data: HospitalInput) => Promise<void>;
}) {
  const [form, setForm] = useState<HospitalFormState>(
    hospital ? toFormState(hospital) : emptyForm
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState("");

  const hospitalTypeLabels: Record<HospitalType, string> = {
    MULTI_SPECIALITY: "Multi Speciality",
    GENERAL: "General Hospital",
    SPECIALITY: "Speciality Hospital",
    SUPER_SPECIALITY: "Super Speciality",
    CLINIC: "Clinic",
  };

  useEffect(() => {
    setForm(hospital ? toFormState(hospital) : emptyForm);
    setErrors({});
    setSubmitError("");
  }, [hospital]);

  const updateField = <K extends keyof HospitalFormState>(
    field: K,
    value: HospitalFormState[K]
  ) => {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: "" }));
  };

  const validate = () => {
    const nextErrors: Record<string, string> = {};

    if (!form.hospitalName.trim()) {
      nextErrors.hospitalName = "Hospital name is required";
    }

    if (!form.hospitalCode.trim()) {
      nextErrors.hospitalCode = "Hospital code is required";
    } else if (!/^[A-Za-z0-9-]+$/.test(form.hospitalCode.trim())) {
      nextErrors.hospitalCode = "Use only letters, numbers and hyphens";
    }

    if (!form.registrationNumber.trim()) {
      nextErrors.registrationNumber = "Registration number is required";
    }

    if (!form.email.trim()) {
      nextErrors.email = "Email address is required";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      nextErrors.email = "Enter a valid email address";
    }

    if (!form.phone.trim()) {
      nextErrors.phone = "Phone number is required";
    } else if (!/^\+?[0-9]{10,15}$/.test(form.phone.trim())) {
      nextErrors.phone = "Enter a valid phone number";
    }

    if (!form.address.trim()) nextErrors.address = "Address is required";
    if (!form.city.trim()) nextErrors.city = "City is required";
    if (!form.state.trim()) nextErrors.state = "State is required";
    if (!form.country.trim()) nextErrors.country = "Country is required";

    if (!/^[0-9]{6}$/.test(form.pincode.trim())) {
      nextErrors.pincode = "Pincode must contain 6 digits";
    }

    if (
      form.website.trim() &&
      !/^https?:\/\/.+/i.test(form.website.trim())
    ) {
      nextErrors.website = "Enter a valid URL starting with http:// or https://";
    }

    if (
      !Number.isFinite(Number(form.totalBeds)) ||
      Number(form.totalBeds) < 0 ||
      form.totalBeds.trim() === ""
    ) {
      nextErrors.totalBeds = "Enter a valid non-negative bed count";
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!validate()) return;

    try {
      setSubmitError("");
      await onSubmit(toHospitalInput(form));
    } catch (error) {
      setSubmitError(
        error instanceof Error ? error.message : "Unable to save hospital"
      );
    }
  };

  const inputClass =
    "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100";

  const labelClass =
    "mb-2 block text-sm font-semibold text-slate-700";

  const renderError = (field: string) =>
    errors[field] ? (
      <p className="mt-1 text-xs text-red-600">{errors[field]}</p>
    ) : null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-3 backdrop-blur-sm">
      <div className="flex max-h-[94vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        {/* HEADER */}
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-emerald-50 p-3 text-emerald-600">
              <HospitalIcon size={21} />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                {hospital ? "Edit Hospital" : "Add New Hospital"}
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Enter hospital information and facility details
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50"
          >
            <X size={20} />
          </button>
        </div>

        {/* FORM */}
        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="flex-1 space-y-6 overflow-y-auto p-5 sm:p-6">
            {/* BASIC INFORMATION */}
            <section>
              <div className="mb-4 flex items-center gap-2">
                <Building2 size={17} className="text-emerald-600" />
                <h3 className="font-bold text-slate-900">
                  Basic Information
                </h3>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <FormField
                  label="Hospital Name"
                  required
                  value={form.hospitalName}
                  onChange={(value) => updateField("hospitalName", value)}
                  placeholder="Enter hospital name"
                  inputClass={inputClass}
                  labelClass={labelClass}
                  error={errors.hospitalName}
                />

                <FormField
                  label="Hospital Code"
                  required
                  value={form.hospitalCode}
                  onChange={(value) =>
                    updateField("hospitalCode", value.toUpperCase())
                  }
                  placeholder="ABC-HOSP-001"
                  inputClass={inputClass}
                  labelClass={labelClass}
                  error={errors.hospitalCode}
                />

                <FormField
                  label="Registration Number"
                  required
                  value={form.registrationNumber}
                  onChange={(value) =>
                    updateField("registrationNumber", value)
                  }
                  placeholder="Enter registration number"
                  inputClass={inputClass}
                  labelClass={labelClass}
                  error={errors.registrationNumber}
                />

                <div>
                  <label className={labelClass}>Hospital Type</label>

                  <select
                    value={form.hospitalType}
                    onChange={(event) =>
                      updateField("hospitalType", event.target.value as HospitalType)
                    }
                    className={inputClass}
                  >
                    {Object.entries(hospitalTypeLabels).map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>

                <FormField
                  label="Total Beds"
                  required
                  type="number"
                  value={form.totalBeds}
                  onChange={(value) => updateField("totalBeds", value)}
                  placeholder="500"
                  inputClass={inputClass}
                  labelClass={labelClass}
                  error={errors.totalBeds}
                />

                <div>
                  <label className={labelClass}>Hospital Status</label>
                  <select
                    value={form.status}
                    onChange={(event) =>
                      updateField("status", event.target.value as HospitalStatus)
                    }
                    className={inputClass}
                  >
                    <option value="ACTIVE">Active</option>
                    <option value="INACTIVE">Inactive</option>
                  </select>
                </div>
              </div>
            </section>

            <div className="border-t border-slate-100" />

            {/* CONTACT INFORMATION */}
            <section>
              <div className="mb-4 flex items-center gap-2">
                <Phone size={17} className="text-emerald-600" />
                <h3 className="font-bold text-slate-900">
                  Contact Information
                </h3>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <FormField
                  label="Email Address"
                  required
                  type="email"
                  value={form.email}
                  onChange={(value) => updateField("email", value)}
                  placeholder="admin@hospital.com"
                  inputClass={inputClass}
                  labelClass={labelClass}
                  error={errors.email}
                  icon={<Mail size={16} />}
                />

                <FormField
                  label="Phone Number"
                  required
                  type="tel"
                  value={form.phone}
                  onChange={(value) => updateField("phone", value)}
                  placeholder="9876543210"
                  inputClass={inputClass}
                  labelClass={labelClass}
                  error={errors.phone}
                  icon={<Phone size={16} />}
                />

                <FormField
                  label="Website"
                  value={form.website}
                  onChange={(value) => updateField("website", value)}
                  placeholder="https://hospital.com"
                  inputClass={inputClass}
                  labelClass={labelClass}
                  error={errors.website}
                  icon={<Globe size={16} />}
                />

                <FormField
                  label="Logo URL"
                  value={form.logo}
                  onChange={(value) => updateField("logo", value)}
                  placeholder="https://example.com/logo.png"
                  inputClass={inputClass}
                  labelClass={labelClass}
                />
              </div>
            </section>

            <div className="border-t border-slate-100" />

            {/* ADDRESS INFORMATION */}
            <section>
              <div className="mb-4 flex items-center gap-2">
                <MapPin size={17} className="text-emerald-600" />
                <h3 className="font-bold text-slate-900">
                  Address Information
                </h3>
              </div>

              <div className="space-y-4">
                <FormField
                  label="Address"
                  required
                  value={form.address}
                  onChange={(value) => updateField("address", value)}
                  placeholder="Street, building, area..."
                  inputClass={inputClass}
                  labelClass={labelClass}
                  error={errors.address}
                />

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <FormField
                    label="City"
                    required
                    value={form.city}
                    onChange={(value) => updateField("city", value)}
                    placeholder="Chennai"
                    inputClass={inputClass}
                    labelClass={labelClass}
                    error={errors.city}
                  />

                  <FormField
                    label="State"
                    required
                    value={form.state}
                    onChange={(value) => updateField("state", value)}
                    placeholder="Tamil Nadu"
                    inputClass={inputClass}
                    labelClass={labelClass}
                    error={errors.state}
                  />

                  <FormField
                    label="Pincode"
                    required
                    value={form.pincode}
                    onChange={(value) =>
                      updateField("pincode", value.replace(/\D/g, "").slice(0, 6))
                    }
                    placeholder="600001"
                    inputClass={inputClass}
                    labelClass={labelClass}
                    error={errors.pincode}
                  />
                </div>

                <FormField
                  label="Country"
                  required
                  value={form.country}
                  onChange={(value) => updateField("country", value)}
                  placeholder="India"
                  inputClass={inputClass}
                  labelClass={labelClass}
                  error={errors.country}
                />
              </div>
            </section>

            <div className="border-t border-slate-100" />

            {/* SPECIALITIES */}
            <section>
              <div className="mb-4 flex items-center gap-2">
                <FileText size={17} className="text-emerald-600" />
                <h3 className="font-bold text-slate-900">
                  Hospital Specialities
                </h3>
              </div>

              <label className={labelClass}>Specialities</label>
              <textarea
                rows={3}
                value={form.specialities}
                onChange={(event) =>
                  updateField("specialities", event.target.value)
                }
                placeholder="Cardiology, Neurology, Orthopedics, Pediatrics..."
                className={`${inputClass} resize-none`}
              />
              <p className="mt-1 text-xs text-slate-400">
                Separate each speciality with a comma.
              </p>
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
              disabled={saving}
              className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={saving}
              className="flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? (
                <Loader2 size={17} className="animate-spin" />
              ) : (
                <Save size={17} />
              )}
              {saving
                ? "Saving..."
                : hospital
                  ? "Update Hospital"
                  : "Create Hospital"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// =====================================================
// REUSABLE FORM FIELD
// =====================================================

function FormField({
  label,
  value,
  onChange,
  placeholder,
  type = "text",
  required = false,
  inputClass,
  labelClass,
  error,
  icon,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  type?: string;
  required?: boolean;
  inputClass: string;
  labelClass: string;
  error?: string;
  icon?: ReactNode;
}) {
  return (
    <div>
      <label className={labelClass}>
        {label}
        {required && <span className="ml-1 text-red-500">*</span>}
      </label>

      <div className="relative">
        {icon && (
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
            {icon}
          </span>
        )}
        <input
          type={type}
          min={type === "number" ? 0 : undefined}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          required={required}
          className={`${inputClass} ${icon ? "pl-10" : ""}`}
        />
      </div>

      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  );
}

