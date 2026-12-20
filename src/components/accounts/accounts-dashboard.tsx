"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, BookOpen, ChartNoAxesCombined, CircleDollarSign, ListTree, Loader2, Plus, RefreshCw, TrendingUp, Wallet } from "lucide-react";
import AccountsShell from "./accounts-shell";
import { getAccountsSummary, money, dateLabel, seedDefaultAccounts, type AccountsSummary } from "@/lib/accounts-api";

const tiles = [
  { key: "asset", label: "Assets", color: "text-sky-700", bg: "bg-sky-50" },
  { key: "liability", label: "Liabilities", color: "text-amber-700", bg: "bg-amber-50" },
  { key: "income", label: "Income accounts", color: "text-emerald-700", bg: "bg-emerald-50" },
  { key: "expense", label: "Expense accounts", color: "text-violet-700", bg: "bg-violet-50" },
] as const;

export default function AccountsDashboard() {
  const [data, setData] = useState<AccountsSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function load() {
    setLoading(true); setError("");
    try { setData(await getAccountsSummary()); }
    catch (e) { setError(e instanceof Error ? e.message : "Unable to load accounts summary."); }
    finally { setLoading(false); }
  }
  useEffect(() => { void load(); }, []);
  async function initialize() {
    setBusy(true); setError("");
    try { await seedDefaultAccounts(); await load(); }
    catch (e) { setError(e instanceof Error ? e.message : "Unable to initialize accounts."); }
    finally { setBusy(false); }
  }
  return <AccountsShell title="Accounts overview" description="Monitor your hospital's financial position, ledgers and journal activity.">
    {error && <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{error}</div>}
    {loading ? <div className="flex min-h-64 items-center justify-center rounded-2xl border border-slate-200 bg-white"><Loader2 className="animate-spin text-emerald-600"/></div> : <>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[{label:"Total accounts",value:data?.totalAccounts ?? 0,icon:ListTree,bg:"bg-emerald-50",color:"text-emerald-700"},{label:"Journal entries",value:data?.totalJournalEntries ?? 0,icon:BookOpen,bg:"bg-blue-50",color:"text-blue-700"},{label:"Total debit posted",value:money(data?.totalDebit),icon:TrendingUp,bg:"bg-violet-50",color:"text-violet-700"},{label:"Total credit posted",value:money(data?.totalCredit),icon:CircleDollarSign,bg:"bg-amber-50",color:"text-amber-700"}].map((item) => { const Icon=item.icon; return <div key={item.label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex items-center justify-between"><span className="text-sm font-medium text-slate-500">{item.label}</span><span className={`rounded-xl p-2.5 ${item.bg} ${item.color}`}><Icon size={19}/></span></div><p className="mt-4 text-2xl font-bold tracking-tight text-slate-900">{item.value}</p></div>; })}
      </div>
      <div className="grid gap-5 xl:grid-cols-[1.3fr_.7fr]">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-bold text-slate-900">Chart of accounts</h2><p className="mt-1 text-sm text-slate-500">Active accounts grouped by financial category</p></div><Link href="/dashboard/accounts/chart" className="text-sm font-semibold text-emerald-700 hover:underline">View all <ArrowRight className="ml-1 inline" size={15}/></Link></div>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">{tiles.map((tile) => <div key={tile.key} className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 p-4"><div><p className="text-sm font-semibold text-slate-700">{tile.label}</p><p className={`mt-1 text-2xl font-bold ${tile.color}`}>{data?.byType?.[tile.key] ?? 0}</p></div><div className={`rounded-xl p-3 ${tile.bg}`}><Wallet className={tile.color} size={19}/></div></div>)}</div>
          {!data?.totalAccounts && <div className="mt-5 rounded-xl border border-dashed border-emerald-300 bg-emerald-50/50 p-5 text-center"><p className="font-semibold text-slate-800">Initialize your chart of accounts</p><p className="mt-1 text-sm text-slate-500">Create the standard hospital account heads to get started.</p><button disabled={busy} onClick={initialize} className="mt-4 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50">{busy?<Loader2 size={16} className="animate-spin"/>:<Plus size={16}/>} Initialize default accounts</button></div>}
        </section>
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"><h2 className="font-bold text-slate-900">Quick actions</h2><p className="mt-1 text-sm text-slate-500">Common accounting workflows</p><div className="mt-5 space-y-2">{[{label:"Manage chart of accounts",href:"/dashboard/accounts/chart",icon:ListTree},{label:"Post journal entry",href:"/dashboard/accounts/journals/create",icon:Plus},{label:"View journal register",href:"/dashboard/accounts/journals",icon:BookOpen},{label:"Financial reports",href:"/dashboard/accounts/reports",icon:ChartNoAxesCombined}].map((item)=>{const Icon=item.icon;return <Link key={item.href} href={item.href} className="flex items-center justify-between rounded-xl border border-slate-100 p-3.5 text-sm font-semibold text-slate-700 transition hover:border-emerald-200 hover:bg-emerald-50/50 hover:text-emerald-700"><span className="flex items-center gap-3"><Icon size={17}/>{item.label}</span><ArrowRight size={15}/></Link>})}</div></section>
      </div>
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"><div className="flex items-center justify-between"><div><h2 className="font-bold text-slate-900">Recent journal entries</h2><p className="mt-1 text-sm text-slate-500">Latest posted accounting transactions</p></div><Link href="/dashboard/accounts/journals" className="text-sm font-semibold text-emerald-700 hover:underline">View register</Link></div><div className="mt-4 overflow-x-auto"><table className="w-full min-w-[600px] text-left text-sm"><thead><tr className="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-400"><th className="py-3">Entry number</th><th>Date</th><th>Narration</th><th className="text-right">Debit</th><th className="text-right">Credit</th></tr></thead><tbody>{data?.recentEntries?.map((row)=><tr key={row._id} className="border-b border-slate-50 last:border-0"><td className="py-3 font-semibold text-emerald-700">{row.entryNumber}</td><td className="text-slate-500">{dateLabel(row.date)}</td><td className="max-w-[220px] truncate text-slate-700">{row.narration}</td><td className="text-right font-medium">{money(row.totalDebit)}</td><td className="text-right font-medium">{money(row.totalCredit)}</td></tr>)}{!data?.recentEntries?.length&&<tr><td colSpan={5} className="py-8 text-center text-slate-400">No journal entries found.</td></tr>}</tbody></table></div></section>
    </>}
  </AccountsShell>;
}
