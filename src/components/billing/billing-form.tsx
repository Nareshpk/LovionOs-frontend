"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, ArrowLeft, Check, Loader2, Plus, Save, Trash2 } from "lucide-react";
import Link from "next/link";
import {
  BillingItemType, DoctorOption, PatientOption, createBilling, doctorName,
  formatCurrency, getDoctors, getPatients,
} from "@/lib/billing-api";

type ItemDraft = {
  itemType: BillingItemType;
  description: string;
  serviceCode: string;
  quantity: string;
  unitPrice: string;
  discountAmount: string;
  taxPercent: string;
};

const newItem = (): ItemDraft => ({
  itemType: "other", description: "", serviceCode: "", quantity: "1",
  unitPrice: "0", discountAmount: "0", taxPercent: "0",
});

const inputClass = "h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-emerald-400 focus:ring-4 focus:ring-emerald-50";
const labelClass = "mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500";

function Panel({ title, description, children, action }: { title: string; description?: string; children: React.ReactNode; action?: React.ReactNode }) {
  return <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"><div className="flex flex-col gap-2 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"><div><h2 className="font-bold text-slate-900">{title}</h2>{description && <p className="mt-1 text-xs text-slate-400">{description}</p>}</div>{action}</div><div className="p-5">{children}</div></section>;
}

export default function BillingForm({ patientId }: { patientId?: string }) {
  const router = useRouter();
  const [patients, setPatients] = useState<PatientOption[]>([]);
  const [doctors, setDoctors] = useState<DoctorOption[]>([]);
  const [selectedPatient, setSelectedPatient] = useState(patientId || "");
  const [doctorId, setDoctorId] = useState("");
  const [invoiceDate, setInvoiceDate] = useState(new Date().toISOString().slice(0, 10));
  const [dueDate, setDueDate] = useState("");
  const [status, setStatus] = useState<"draft" | "issued">("issued");
  const [notes, setNotes] = useState("");
  const [terms, setTerms] = useState("Payment is due by the due date shown on this invoice.");
  const [items, setItems] = useState<ItemDraft[]>([newItem()]);
  const [loading, setLoading] = useState(false);
  const [loadingOptions, setLoadingOptions] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    Promise.all([getPatients(), getDoctors()])
      .then(([p, d]) => { if (active) { setPatients(p); setDoctors(d); } })
      .catch((e) => { if (active) setError(e instanceof Error ? e.message : "Unable to load patient and doctor lists."); })
      .finally(() => { if (active) setLoadingOptions(false); });
    return () => { active = false; };
  }, []);

  const totals = useMemo(() => items.reduce((acc, item) => {
    const quantity = Math.max(0, Number(item.quantity) || 0);
    const price = Math.max(0, Number(item.unitPrice) || 0);
    const gross = quantity * price;
    const discount = Math.min(gross, Math.max(0, Number(item.discountAmount) || 0));
    const taxable = gross - discount;
    const tax = taxable * Math.max(0, Number(item.taxPercent) || 0) / 100;
    acc.subtotal += gross; acc.discount += discount; acc.tax += tax; acc.total += taxable + tax;
    return acc;
  }, { subtotal: 0, discount: 0, tax: 0, total: 0 }), [items]);

  const updateItem = (index: number, patch: Partial<ItemDraft>) =>
    setItems((current) => current.map((item, i) => i === index ? { ...item, ...patch } : item));

  const submit = async () => {
    setError("");
    if (!selectedPatient) { setError("Please select a patient."); return; }
    if (items.some((item) => !item.description.trim() || Number(item.quantity) <= 0 || Number(item.unitPrice) < 0)) {
      setError("Enter a description, a quantity greater than zero and a valid unit price for every item."); return;
    }
    setLoading(true);
    try {
      const created = await createBilling({
        patientId: selectedPatient,
        doctorId: doctorId || undefined,
        invoiceDate,
        dueDate: dueDate || undefined,
        status,
        currency: "INR",
        items: items.map((item) => ({
          itemType: item.itemType,
          description: item.description.trim(),
          serviceCode: item.serviceCode.trim() || undefined,
          quantity: Number(item.quantity),
          unitPrice: Number(item.unitPrice),
          discountAmount: Number(item.discountAmount || 0),
          taxPercent: Number(item.taxPercent || 0),
        })),
        notes: notes.trim() || undefined,
        termsAndConditions: terms.trim() || undefined,
      });
      router.push(`/dashboard/billing/${created._id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to create invoice.");
    } finally { setLoading(false); }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><p className="text-xs font-semibold uppercase tracking-[0.16em] text-emerald-700">New billing record</p><h2 className="mt-1 text-xl font-bold text-slate-900">Create patient invoice</h2><p className="mt-1 text-sm text-slate-500">Add patient details and itemised charges.</p></div>
        <Link href="/dashboard/billing" className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50"><ArrowLeft size={16} /> Back to billing</Link>
      </div>

      {error && <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-700"><AlertCircle size={17} className="mt-0.5 shrink-0" />{error}</div>}

      <Panel title="Patient & invoice details" description="Select the patient and set invoice dates.">
        {loadingOptions ? <div className="py-8 text-center text-sm text-slate-400"><Loader2 className="mr-2 inline animate-spin" size={17} />Loading patient details...</div> :
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <div className="md:col-span-2"><label className={labelClass}>Patient <span className="text-rose-500">*</span></label><select value={selectedPatient} onChange={(e) => setSelectedPatient(e.target.value)} className={inputClass}><option value="">Select patient</option>{patients.map((p) => <option key={p._id} value={p._id}>{p.name || [p.firstName, p.lastName].filter(Boolean).join(" ") || "Patient"}{p.uhid ? ` · ${p.uhid}` : ""}</option>)}</select></div>
            <div className="md:col-span-2"><label className={labelClass}>Consulting doctor</label><select value={doctorId} onChange={(e) => setDoctorId(e.target.value)} className={inputClass}><option value="">Select doctor (optional)</option>{doctors.map((d) => <option key={d._id} value={d._id}>{doctorName(d) || "Doctor"}{d.specialization ? ` · ${d.specialization}` : ""}</option>)}</select></div>
            <div><label className={labelClass}>Invoice date</label><input type="date" value={invoiceDate} onChange={(e) => setInvoiceDate(e.target.value)} className={inputClass} /></div>
            <div><label className={labelClass}>Due date</label><input type="date" min={invoiceDate} value={dueDate} onChange={(e) => setDueDate(e.target.value)} className={inputClass} /></div>
            <div><label className={labelClass}>Invoice status</label><select value={status} onChange={(e) => setStatus(e.target.value as "draft" | "issued")} className={inputClass}><option value="issued">Issue invoice</option><option value="draft">Save as draft</option></select></div>
            <div><label className={labelClass}>Currency</label><input value="INR (₹)" readOnly className={`${inputClass} bg-slate-50 text-slate-500`} /></div>
          </div>}
      </Panel>

      <Panel title="Invoice items" description="Enter each service, procedure or product as a separate line item." action={<button type="button" onClick={() => setItems((current) => [...current, newItem()])} className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700 hover:bg-emerald-100"><Plus size={15} /> Add item</button>}>
        <div className="space-y-4">
          {items.map((item, index) => {
            const gross = (Number(item.quantity) || 0) * (Number(item.unitPrice) || 0);
            const discount = Math.min(gross, Number(item.discountAmount) || 0);
            const lineTotal = (gross - discount) * (1 + (Number(item.taxPercent) || 0) / 100);
            return <div key={index} className="rounded-xl border border-slate-200 bg-slate-50/60 p-4">
              <div className="mb-4 flex items-center justify-between"><p className="text-sm font-bold text-slate-700">Item {index + 1}</p><button type="button" disabled={items.length === 1} onClick={() => setItems((current) => current.filter((_, i) => i !== index))} className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 disabled:opacity-30"><Trash2 size={14} /> Remove</button></div>
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-6">
                <div><label className={labelClass}>Category</label><select value={item.itemType} onChange={(e) => updateItem(index, { itemType: e.target.value as BillingItemType })} className={inputClass}><option value="consultation">Consultation</option><option value="procedure">Procedure</option><option value="lab">Laboratory</option><option value="radiology">Radiology</option><option value="medicine">Medicine</option><option value="room">Room</option><option value="other">Other</option></select></div>
                <div className="sm:col-span-2 xl:col-span-3"><label className={labelClass}>Description <span className="text-rose-500">*</span></label><input value={item.description} onChange={(e) => updateItem(index, { description: e.target.value })} placeholder="Enter service or item description" className={inputClass} /></div>
                <div><label className={labelClass}>Service code</label><input value={item.serviceCode} onChange={(e) => updateItem(index, { serviceCode: e.target.value })} placeholder="Optional" className={inputClass} /></div>
                <div><label className={labelClass}>Quantity</label><input type="number" min="0.01" step="0.01" value={item.quantity} onChange={(e) => updateItem(index, { quantity: e.target.value })} className={inputClass} /></div>
                <div><label className={labelClass}>Unit price (₹)</label><input type="number" min="0" step="0.01" value={item.unitPrice} onChange={(e) => updateItem(index, { unitPrice: e.target.value })} className={inputClass} /></div>
                <div><label className={labelClass}>Discount (₹)</label><input type="number" min="0" step="0.01" value={item.discountAmount} onChange={(e) => updateItem(index, { discountAmount: e.target.value })} className={inputClass} /></div>
                <div><label className={labelClass}>Tax (%)</label><input type="number" min="0" max="100" step="0.01" value={item.taxPercent} onChange={(e) => updateItem(index, { taxPercent: e.target.value })} className={inputClass} /></div>
              </div>
              <div className="mt-3 flex justify-end border-t border-slate-200 pt-3 text-sm"><span className="mr-2 text-slate-500">Line total</span><span className="font-bold text-slate-900">{formatCurrency(lineTotal)}</span></div>
            </div>;
          })}
        </div>
      </Panel>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
        <Panel title="Additional information" description="Optional notes and payment terms.">
          <div className="space-y-4"><div><label className={labelClass}>Invoice notes</label><textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Add internal or patient-facing notes..." className="w-full rounded-xl border border-slate-200 p-3 text-sm outline-none focus:border-emerald-400 focus:ring-4 focus:ring-emerald-50" /></div><div><label className={labelClass}>Terms & conditions</label><textarea rows={3} value={terms} onChange={(e) => setTerms(e.target.value)} className="w-full rounded-xl border border-slate-200 p-3 text-sm outline-none focus:border-emerald-400 focus:ring-4 focus:ring-emerald-50" /></div></div>
        </Panel>
        <Panel title="Invoice summary" description="Totals are calculated automatically.">
          <div className="space-y-3 text-sm"><div className="flex justify-between text-slate-500"><span>Subtotal</span><span>{formatCurrency(totals.subtotal)}</span></div><div className="flex justify-between text-slate-500"><span>Discount</span><span className="text-rose-600">− {formatCurrency(totals.discount)}</span></div><div className="flex justify-between text-slate-500"><span>Tax</span><span>{formatCurrency(totals.tax)}</span></div><div className="border-t border-dashed border-slate-200 pt-3"><div className="flex items-center justify-between"><span className="font-bold text-slate-800">Grand total</span><span className="text-xl font-bold text-emerald-700">{formatCurrency(totals.total)}</span></div></div><div className="rounded-xl bg-emerald-50 p-3 text-xs text-emerald-800">Payment collection will be handled separately in the Payments module.</div></div>
          <button type="button" disabled={loading || loadingOptions} onClick={submit} className="mt-5 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60">{loading ? <Loader2 className="animate-spin" size={17} /> : <Save size={17} />}{loading ? "Creating invoice..." : status === "draft" ? "Save draft invoice" : "Create invoice"}</button>
          <p className="mt-2 text-center text-[11px] text-slate-400">Please review the patient and invoice items before saving.</p>
        </Panel>
      </div>
    </div>
  );
}
