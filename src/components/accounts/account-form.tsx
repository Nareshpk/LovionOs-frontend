"use client";

import type { FormEvent } from "react";
import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, Loader2 } from "lucide-react";
import AccountsShell from "./accounts-shell";
import { createAccount, getAccounts, type AccountType } from "@/lib/accounts-api";

export default function AccountForm() {
  const [accounts,setAccounts]=useState<Array<{_id:string;code:string;name:string;type:AccountType}>>([]);
  const [form,setForm]=useState({code:"",name:"",type:"asset" as AccountType,group:"Current Assets",description:"",parentAccountId:"",openingBalance:"0",openingBalanceSide:"debit" as "debit"|"credit"});
  const [busy,setBusy]=useState(false);const [error,setError]=useState("");
  useEffect(()=>{getAccounts({status:"active"}).then(setAccounts).catch(()=>setAccounts([]));},[]);
  const groups:Record<AccountType,string[]>={asset:["Current Assets","Fixed Assets"],liability:["Current Liabilities","Long-term Liabilities"],equity:["Capital","Reserves & Surplus"],income:["Operating Income","Other Income"],expense:["Operating Expenses","Administrative Expenses","Other Expenses"]};
  async function submit(e:FormEvent){e.preventDefault();setBusy(true);setError("");try{await createAccount({...form,openingBalance:Number(form.openingBalance),parentAccountId:form.parentAccountId||null});window.location.href="/dashboard/accounts/chart";}catch(e){setError(e instanceof Error?e.message:"Unable to create account.");}finally{setBusy(false);}}
  return <AccountsShell title="Create account" description="Add a new account head to your hospital chart of accounts.">
    <div className="mx-auto max-w-3xl"><Link href="/dashboard/accounts/chart" className="mb-4 inline-flex items-center gap-2 text-sm font-semibold text-slate-500 hover:text-emerald-700"><ArrowLeft size={16}/> Back to chart of accounts</Link><form onSubmit={submit} className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
      <div><h2 className="text-lg font-bold">Account information</h2><p className="mt-1 text-sm text-slate-500">Fields marked with * are required.</p></div>
      {error&&<div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error}</div>}
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="text-sm font-semibold text-slate-700">Account code *<input required maxLength={30} value={form.code} onChange={e=>setForm(p=>({...p,code:e.target.value.toUpperCase()}))} placeholder="e.g. 5400" className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 px-3 font-normal outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10"/></label>
        <label className="text-sm font-semibold text-slate-700">Account name *<input required maxLength={120} value={form.name} onChange={e=>setForm(p=>({...p,name:e.target.value}))} placeholder="e.g. Internet Expense" className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 px-3 font-normal outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10"/></label>
        <label className="text-sm font-semibold text-slate-700">Account type *<select value={form.type} onChange={e=>setForm(p=>({...p,type:e.target.value as AccountType,group:groups[e.target.value as AccountType][0],parentAccountId:""}))} className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 bg-white px-3 font-normal"><option value="asset">Asset</option><option value="liability">Liability</option><option value="equity">Equity</option><option value="income">Income</option><option value="expense">Expense</option></select></label>
        <label className="text-sm font-semibold text-slate-700">Account group *<select value={form.group} onChange={e=>setForm(p=>({...p,group:e.target.value}))} className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 bg-white px-3 font-normal">{groups[form.type].map(g=><option key={g}>{g}</option>)}</select></label>
        <label className="text-sm font-semibold text-slate-700">Parent account<select value={form.parentAccountId} onChange={e=>setForm(p=>({...p,parentAccountId:e.target.value}))} className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 bg-white px-3 font-normal"><option value="">No parent account</option>{accounts.filter(a=>a.type===form.type).map(a=><option key={a._id} value={a._id}>{a.code} - {a.name}</option>)}</select></label>
        <label className="text-sm font-semibold text-slate-700">Opening balance<input type="number" min="0" step="0.01" value={form.openingBalance} onChange={e=>setForm(p=>({...p,openingBalance:e.target.value}))} className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 px-3 font-normal"/></label>
        <label className="text-sm font-semibold text-slate-700">Opening balance side<select value={form.openingBalanceSide} onChange={e=>setForm(p=>({...p,openingBalanceSide:e.target.value as "debit"|"credit"}))} className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 bg-white px-3 font-normal"><option value="debit">Debit</option><option value="credit">Credit</option></select></label>
      </div>
      <label className="block text-sm font-semibold text-slate-700">Description<textarea rows={3} maxLength={500} value={form.description} onChange={e=>setForm(p=>({...p,description:e.target.value}))} placeholder="Optional account description..." className="mt-1.5 w-full rounded-xl border border-slate-200 p-3 font-normal outline-none focus:border-emerald-500"/></label>
      <div className="flex flex-col-reverse justify-end gap-2 border-t border-slate-100 pt-5 sm:flex-row"><Link href="/dashboard/accounts/chart" className="rounded-xl border border-slate-200 px-5 py-3 text-center text-sm font-semibold text-slate-600">Cancel</Link><button disabled={busy} className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-6 py-3 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50">{busy?<Loader2 size={16} className="animate-spin"/>:<CheckCircle2 size={16}/>} Create account</button></div>
    </form></div>
  </AccountsShell>;
}
