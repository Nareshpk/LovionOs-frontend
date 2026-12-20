"use client";

import { FormEvent, useEffect, useState } from "react";
import { Loader2, Send, X } from "lucide-react";
import {
  createNotification, getActiveDepartments, DepartmentOption,
  NotificationPayload, NotificationPriority, NotificationType
} from "@/lib/notifications-api";

const types: NotificationType[] = ["GENERAL","STAFF","PAYROLL","PHARMACY","BILLING","APPOINTMENT","INVENTORY","SYSTEM"];
const priorities: NotificationPriority[] = ["LOW","MEDIUM","HIGH","URGENT"];
const field = "w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100";

export default function NotificationComposer({ onClose, onSent }: { onClose: () => void; onSent: () => void }) {
  const [audience,setAudience] = useState<"ALL_STAFF"|"DEPARTMENT">("ALL_STAFF");
  const [departments,setDepartments] = useState<DepartmentOption[]>([]);
  const [departmentId,setDepartmentId] = useState("");
  const [loadingDepartments,setLoadingDepartments] = useState(false);
  const [sending,setSending] = useState(false);
  const [error,setError] = useState("");
  const [form,setForm] = useState({ title:"", message:"", type:"GENERAL" as NotificationType, priority:"MEDIUM" as NotificationPriority, actionUrl:"" });

  useEffect(() => {
    setLoadingDepartments(true);
    getActiveDepartments().then(setDepartments).catch(e=>setError(e instanceof Error?e.message:"Unable to load departments")).finally(()=>setLoadingDepartments(false));
  }, []);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); setError("");
    if (audience==="DEPARTMENT" && !departmentId) { setError("Please select a department."); return; }
    const payload: NotificationPayload = {
      ...form, title:form.title.trim(), message:form.message.trim(), audience,
      ...(audience==="DEPARTMENT" ? { departmentId } : {}),
      ...(form.actionUrl.trim() ? { actionUrl:form.actionUrl.trim() } : {}),
    };
    setSending(true);
    try { await createNotification(payload); onSent(); }
    catch(e) { setError(e instanceof Error?e.message:"Unable to send notification"); }
    finally { setSending(false); }
  }

  return <div className="rounded-2xl border border-emerald-100 bg-white p-5 shadow-sm md:p-6">
    <div className="mb-5 flex items-center justify-between">
      <div><h2 className="text-lg font-bold text-slate-900">Send notification</h2><p className="mt-1 text-sm text-slate-500">Choose all departments or one department</p></div>
      <button onClick={onClose} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"><X size={19}/></button>
    </div>
    <form onSubmit={submit} className="space-y-4">
      <div><label className="mb-2 block text-sm font-semibold text-slate-700">Recipients</label>
        <div className="grid gap-3 sm:grid-cols-2">
          <button type="button" onClick={()=>setAudience("ALL_STAFF")} className={`rounded-xl border p-4 text-left ${audience==="ALL_STAFF"?"border-emerald-500 bg-emerald-50 ring-2 ring-emerald-100":"border-slate-200"}`}>
            <span className="block text-sm font-bold text-slate-900">All departments</span><span className="mt-1 block text-xs leading-5 text-slate-500">Send to all active staff across every department</span>
          </button>
          <button type="button" onClick={()=>setAudience("DEPARTMENT")} className={`rounded-xl border p-4 text-left ${audience==="DEPARTMENT"?"border-emerald-500 bg-emerald-50 ring-2 ring-emerald-100":"border-slate-200"}`}>
            <span className="block text-sm font-bold text-slate-900">Specific department</span><span className="mt-1 block text-xs leading-5 text-slate-500">Send only to staff in the selected department</span>
          </button>
        </div>
      </div>
      {audience==="DEPARTMENT" && <div><label className="mb-1.5 block text-sm font-semibold text-slate-700">Department *</label>
        <select required value={departmentId} onChange={e=>setDepartmentId(e.target.value)} className={field}>
          <option value="">{loadingDepartments?"Loading departments...":"Select department"}</option>
          {departments.map(d=><option key={d._id} value={d._id}>{d.departmentName}{d.departmentCode?` (${d.departmentCode})`:""}</option>)}
        </select>
        {!loadingDepartments && departments.length===0 && <p className="mt-1 text-xs text-amber-700">No active departments found. Verify the departments API.</p>}
      </div>}
      <div className="grid gap-4 md:grid-cols-2">
        <div><label className="mb-1.5 block text-sm font-semibold text-slate-700">Title *</label><input required maxLength={120} value={form.title} onChange={e=>setForm(v=>({...v,title:e.target.value}))} className={field} placeholder="Notification title"/></div>
        <div><label className="mb-1.5 block text-sm font-semibold text-slate-700">Type</label><select value={form.type} onChange={e=>setForm(v=>({...v,type:e.target.value as NotificationType}))} className={field}>{types.map(t=><option key={t}>{t}</option>)}</select></div>
      </div>
      <div><label className="mb-1.5 block text-sm font-semibold text-slate-700">Message *</label><textarea required rows={4} maxLength={3000} value={form.message} onChange={e=>setForm(v=>({...v,message:e.target.value}))} className={field} placeholder="Write your message..."/></div>
      <div className="grid gap-4 md:grid-cols-2">
        <div><label className="mb-1.5 block text-sm font-semibold text-slate-700">Priority</label><select value={form.priority} onChange={e=>setForm(v=>({...v,priority:e.target.value as NotificationPriority}))} className={field}>{priorities.map(p=><option key={p}>{p}</option>)}</select></div>
        <div><label className="mb-1.5 block text-sm font-semibold text-slate-700">Action URL (optional)</label><input value={form.actionUrl} onChange={e=>setForm(v=>({...v,actionUrl:e.target.value}))} className={field} placeholder="/dashboard/attendance"/></div>
      </div>
      {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
        <button type="button" onClick={onClose} className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-600">Cancel</button>
        <button type="submit" disabled={sending || (audience==="DEPARTMENT" && !departmentId)} className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-50">{sending?<Loader2 size={16} className="animate-spin"/>:<Send size={16}/>} {sending?"Sending...":"Send notification"}</button>
      </div>
    </form>
  </div>;
}
