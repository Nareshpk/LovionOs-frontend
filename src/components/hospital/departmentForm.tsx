"use client";

import { FormEvent, useEffect, useState } from "react";
import {
  DepartmentInput,
  DepartmentType,
  HospitalDepartment,
} from "@/lib/hospital-department-api";

interface Props {
  open: boolean;
  initialData?: HospitalDepartment | null;
  onClose: () => void;
  onSubmit: (data: DepartmentInput) => Promise<void>;
}

const initialForm: DepartmentInput = {
  departmentName: "",
  departmentCode: "",
  departmentType: "CLINICAL",
  description: "",
  headOfDepartment: "",
  phone: "",
  email: "",
  location: "",
  status: "ACTIVE",
};

const types: { value: DepartmentType; label: string }[] = [
  { value: "CLINICAL", label: "Clinical" },
  { value: "NON_CLINICAL", label: "Non Clinical" },
  { value: "DIAGNOSTIC", label: "Diagnostic" },
  { value: "ADMINISTRATIVE", label: "Administrative" },
  { value: "SUPPORT", label: "Support" },
];

const fieldClass =
  "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none placeholder:text-slate-400 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10";
const labelClass = "mb-1.5 block text-sm font-medium text-slate-700";

export default function DepartmentForm({ open, initialData, onClose, onSubmit }: Props) {
  const [form, setForm] = useState<DepartmentInput>(initialForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setForm(initialData ? {
      departmentName: initialData.departmentName || "",
      departmentCode: initialData.departmentCode || "",
      departmentType: initialData.departmentType || "CLINICAL",
      description: initialData.description || "",
      headOfDepartment: initialData.headOfDepartment || "",
      phone: initialData.phone || "",
      email: initialData.email || "",
      location: initialData.location || "",
      status: initialData.status || "ACTIVE",
    } : initialForm);
    setError("");
  }, [open, initialData]);

  if (!open) return null;

  const set = <K extends keyof DepartmentInput>(key: K, value: DepartmentInput[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    try {
      setSaving(true);
      await onSubmit({
        ...form,
        departmentName: form.departmentName.trim(),
        departmentCode: form.departmentCode.trim().toUpperCase(),
        email: form.email?.trim().toLowerCase(),
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to save department");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4 backdrop-blur-[2px]">
      <div className="my-6 w-full max-w-2xl overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-start justify-between border-b border-slate-100 px-6 py-5">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              {initialData ? "Edit Department" : "Add Department"}
            </h2>
            <p className="mt-1 text-sm text-slate-500">Enter department information.</p>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100">✕</button>
        </div>

        <form onSubmit={submit}>
          <div className="grid grid-cols-1 gap-4 px-6 py-5 sm:grid-cols-2">
            <div>
              <label className={labelClass}>Department Name *</label>
              <input className={fieldClass} required value={form.departmentName}
                onChange={(e) => set("departmentName", e.target.value)} placeholder="Cardiology" />
            </div>
            <div>
              <label className={labelClass}>Department Code *</label>
              <input className={fieldClass} required value={form.departmentCode}
                onChange={(e) => set("departmentCode", e.target.value.toUpperCase())} placeholder="CARD-001" />
            </div>
            <div>
              <label className={labelClass}>Department Type *</label>
              <select className={fieldClass} value={form.departmentType}
                onChange={(e) => set("departmentType", e.target.value as DepartmentType)}>
                {types.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
              </select>
            </div>
            <div>
              <label className={labelClass}>Head of Department</label>
              <input className={fieldClass} value={form.headOfDepartment || ""}
                onChange={(e) => set("headOfDepartment", e.target.value)} placeholder="Dr. Kumar" />
            </div>
            <div>
              <label className={labelClass}>Phone</label>
              <input className={fieldClass} value={form.phone || ""}
                onChange={(e) => set("phone", e.target.value)} placeholder="9876543210" />
            </div>
            <div>
              <label className={labelClass}>Email</label>
              <input type="email" className={fieldClass} value={form.email || ""}
                onChange={(e) => set("email", e.target.value)} placeholder="department@hospital.com" />
            </div>
            <div>
              <label className={labelClass}>Location</label>
              <input className={fieldClass} value={form.location || ""}
                onChange={(e) => set("location", e.target.value)} placeholder="Block A - First Floor" />
            </div>
            <div>
              <label className={labelClass}>Status</label>
              <select className={fieldClass} value={form.status || "ACTIVE"}
                onChange={(e) => set("status", e.target.value as "ACTIVE" | "INACTIVE")}>
                <option value="ACTIVE">Active</option>
                <option value="INACTIVE">Inactive</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className={labelClass}>Description</label>
              <textarea rows={3} className={fieldClass} value={form.description || ""}
                onChange={(e) => set("description", e.target.value)} placeholder="Department description..." />
            </div>
          </div>

          {error && <p className="mx-6 mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

          <div className="flex justify-end gap-3 border-t border-slate-100 bg-slate-50/70 px-6 py-4">
            <button type="button" onClick={onClose} disabled={saving}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50">
              Cancel
            </button>
            <button type="submit" disabled={saving}
              className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60">
              {saving ? "Saving..." : initialData ? "Update Department" : "Create Department"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
