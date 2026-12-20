"use client";

import { FormEvent, useState } from "react";
import { InsuranceProvider, insuranceApi } from "@/lib/insurance-api";

export default function ProviderForm({
  initial,
  onSaved,
  onCancel,
}: {
  initial?: InsuranceProvider;
  onSaved: (provider: InsuranceProvider) => void;
  onCancel?: () => void;
}) {
  const [form, setForm] = useState({
    name: initial?.name ?? "",
    code: initial?.code ?? "",
    contactPerson: initial?.contactPerson ?? "",
    email: initial?.email ?? "",
    phone: initial?.phone ?? "",
    address: initial?.address ?? "",
    website: initial?.website ?? "",
    notes: initial?.notes ?? "",
    status: initial?.status ?? "active",
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const change = (key: string, value: string) => setForm((old) => ({ ...old, [key]: value }));

  async function submit(event: FormEvent) {
    event.preventDefault();
    setSaving(true); setError("");
    try {
      const result = initial
        ? await insuranceApi.updateProvider(initial._id, form)
        : await insuranceApi.createProvider(form);
      onSaved(result);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to save provider");
    } finally {
      setSaving(false);
    }
  }

  const input = "mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100";
  const label = "block text-sm font-medium text-slate-700";

  return (
    <form onSubmit={submit} className="space-y-5">
      {error && <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>}
      <div className="grid gap-4 sm:grid-cols-2">
        <label className={label}>Provider name <span className="text-rose-500">*</span><input required className={input} value={form.name} onChange={(e) => change("name", e.target.value)} placeholder="e.g. Star Health Insurance" /></label>
        <label className={label}>Provider code<input className={input} value={form.code} onChange={(e) => change("code", e.target.value)} placeholder="STAR" /></label>
        <label className={label}>Contact person<input className={input} value={form.contactPerson} onChange={(e) => change("contactPerson", e.target.value)} /></label>
        <label className={label}>Email<input type="email" className={input} value={form.email} onChange={(e) => change("email", e.target.value)} /></label>
        <label className={label}>Phone<input className={input} value={form.phone} onChange={(e) => change("phone", e.target.value)} /></label>
        <label className={label}>Website<input className={input} value={form.website} onChange={(e) => change("website", e.target.value)} placeholder="https://" /></label>
        <label className={`${label} sm:col-span-2`}>Address<textarea rows={2} className={input} value={form.address} onChange={(e) => change("address", e.target.value)} /></label>
        <label className={label}>Status<select className={input} value={form.status} onChange={(e) => change("status", e.target.value)}><option value="active">Active</option><option value="inactive">Inactive</option></select></label>
        <label className={label}>Notes<input className={input} value={form.notes} onChange={(e) => change("notes", e.target.value)} /></label>
      </div>
      <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
        {onCancel && <button type="button" onClick={onCancel} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600">Cancel</button>}
        <button disabled={saving} className="rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60">{saving ? "Saving..." : initial ? "Update Provider" : "Save Provider"}</button>
      </div>
    </form>
  );
}
