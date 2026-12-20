"use client";

import { useEffect, useState, FormEvent } from "react";
import {
  Ward, WardPayload, WardType, WardStatus,
} from "@/lib/hospital-ward-api";
import { getDepartments } from "@/lib/hospital-department-api";

interface DepartmentOption {
  _id: string;
  departmentName: string;
  departmentCode: string;
}
interface Props {
  initialData?: Ward | null;
  onSubmit: (data: WardPayload) => Promise<void>;
  onCancel: () => void;
  submitting?: boolean;
}

const wardTypes: { value: WardType; label: string }[] = [
  { value: "GENERAL", label: "General" },
  { value: "PRIVATE", label: "Private" },
  { value: "SEMI_PRIVATE", label: "Semi Private" },
  { value: "ICU", label: "ICU" },
  { value: "NICU", label: "NICU" },
  { value: "PICU", label: "PICU" },
  { value: "EMERGENCY", label: "Emergency" },
  { value: "MATERNITY", label: "Maternity" },
  { value: "ISOLATION", label: "Isolation" },
  { value: "SPECIALITY", label: "Speciality" },
];

const fieldClass = "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10";
const labelClass = "mb-1.5 block text-sm font-medium text-slate-700";

export default function WardForm({ initialData, onSubmit, onCancel, submitting }: Props) {
  const [departments, setDepartments] = useState<DepartmentOption[]>([]);
  const [loadingDepartments, setLoadingDepartments] = useState(true);
  const [error, setError] = useState("");

  const [form, setForm] = useState<WardPayload>({
    wardName: initialData?.wardName || "",
    wardCode: initialData?.wardCode || "",
    wardType: initialData?.wardType || "GENERAL",
    departmentId: typeof initialData?.departmentId === "string"
      ? initialData.departmentId
      : initialData?.departmentId?._id || "",
    floor: initialData?.floor || "",
    totalBeds: initialData?.totalBeds ?? 0,
    description: initialData?.description || "",
    nurseInCharge: initialData?.nurseInCharge || "",
    phone: initialData?.phone || "",
    status: initialData?.status || "ACTIVE",
  });

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const result = await getDepartments({ page: 1, limit: 100, status: "ACTIVE" });
        if (active) setDepartments(result.departments || []);
      } catch {
        if (active) setDepartments([]);
      } finally {
        if (active) setLoadingDepartments(false);
      }
    })();
    return () => { active = false; };
  }, []);

  function change<K extends keyof WardPayload>(key: K, value: WardPayload[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError("");
    if (!form.wardName.trim() || !form.wardCode.trim() || !form.floor.trim()) {
      setError("Ward name, ward code and floor are required.");
      return;
    }
    if (!Number.isInteger(Number(form.totalBeds)) || Number(form.totalBeds) < 0) {
      setError("Total beds must be a non-negative whole number.");
      return;
    }
    try {
      await onSubmit({
        ...form,
        wardName: form.wardName.trim(),
        wardCode: form.wardCode.trim().toUpperCase(),
        floor: form.floor.trim(),
        totalBeds: Number(form.totalBeds),
        departmentId: form.departmentId || undefined,
        description: form.description?.trim(),
        nurseInCharge: form.nurseInCharge?.trim(),
        phone: form.phone?.trim(),
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to save ward.");
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {error && <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className={labelClass}>Ward Name <span className="text-rose-500">*</span></label>
          <input className={fieldClass} value={form.wardName} onChange={(e) => change("wardName", e.target.value)} placeholder="General Ward - Male" required />
        </div>
        <div>
          <label className={labelClass}>Ward Code <span className="text-rose-500">*</span></label>
          <input className={fieldClass} value={form.wardCode} onChange={(e) => change("wardCode", e.target.value.toUpperCase())} placeholder="GWM-001" required />
        </div>
        <div>
          <label className={labelClass}>Ward Type <span className="text-rose-500">*</span></label>
          <select className={fieldClass} value={form.wardType} onChange={(e) => change("wardType", e.target.value as WardType)}>
            {wardTypes.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
          </select>
        </div>
        <div>
          <label className={labelClass}>Department</label>
          <select className={fieldClass} value={form.departmentId || ""} onChange={(e) => change("departmentId", e.target.value)} disabled={loadingDepartments}>
            <option value="">No department</option>
            {departments.map((department) => <option key={department._id} value={department._id}>{department.departmentName} ({department.departmentCode})</option>)}
          </select>
          {loadingDepartments && <p className="mt-1 text-xs text-slate-400">Loading departments...</p>}
        </div>
        <div>
          <label className={labelClass}>Floor <span className="text-rose-500">*</span></label>
          <input className={fieldClass} value={form.floor} onChange={(e) => change("floor", e.target.value)} placeholder="First Floor" required />
        </div>
        <div>
          <label className={labelClass}>Total Beds <span className="text-rose-500">*</span></label>
          <input type="number" min="0" step="1" className={fieldClass} value={form.totalBeds} onChange={(e) => change("totalBeds", Number(e.target.value))} required />
        </div>
        <div>
          <label className={labelClass}>Nurse In Charge</label>
          <input className={fieldClass} value={form.nurseInCharge || ""} onChange={(e) => change("nurseInCharge", e.target.value)} placeholder="Nurse Priya" />
        </div>
        <div>
          <label className={labelClass}>Contact Phone</label>
          <input className={fieldClass} value={form.phone || ""} onChange={(e) => change("phone", e.target.value)} placeholder="9876543210" />
        </div>
        <div>
          <label className={labelClass}>Status</label>
          <select className={fieldClass} value={form.status || "ACTIVE"} onChange={(e) => change("status", e.target.value as WardStatus)}>
            <option value="ACTIVE">Active</option>
            <option value="INACTIVE">Inactive</option>
          </select>
        </div>
        <div className="sm:col-span-2">
          <label className={labelClass}>Description</label>
          <textarea rows={3} className={fieldClass} value={form.description || ""} onChange={(e) => change("description", e.target.value)} placeholder="Enter ward details..." />
        </div>
      </div>
      <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
        <button type="button" onClick={onCancel} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50">Cancel</button>
        <button type="submit" disabled={submitting} className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60">{submitting ? "Saving..." : initialData ? "Update Ward" : "Create Ward"}</button>
      </div>
    </form>
  );
}
