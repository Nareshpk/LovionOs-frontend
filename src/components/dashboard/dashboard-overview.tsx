"use client";

import { useCallback, useEffect, useState } from "react";
import { Activity, AlertCircle, BedDouble, CalendarDays, CheckCircle2, Clock3, CreditCard, Package, Pill, RefreshCw, Users, Wallet } from "lucide-react";
import { getDashboardOverview, type DashboardOverview as Data } from "@/lib/dashboard-api";

const money = (v: number, currency = "INR") => new Intl.NumberFormat("en-IN", { style: "currency", currency, maximumFractionDigits: 0 }).format(v || 0);
const shortDate = (v: string) => new Date(v).toLocaleDateString("en-IN", { day: "2-digit", month: "short" });

function Stat({ title, value, note, icon: Icon, tone = "green" }: { title: string; value: string | number; note: string; icon: React.ElementType; tone?: string }) {
  const tones: Record<string,string> = { green:"bg-emerald-50 text-emerald-700", blue:"bg-blue-50 text-blue-700", violet:"bg-violet-50 text-violet-700", amber:"bg-amber-50 text-amber-700", rose:"bg-rose-50 text-rose-700" };
  return <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex justify-between gap-3"><div><p className="text-sm text-slate-500">{title}</p><p className="mt-2 text-2xl font-bold text-slate-900">{value}</p></div><span className={`rounded-xl p-3 ${tones[tone] || tones.green}`}><Icon size={20}/></span></div><p className="mt-3 text-xs text-slate-500">{note}</p></div>;
}

function RevenueChart({ rows }: { rows: Data["revenueByDay"] }) {
  const max = Math.max(1, ...rows.map(x => Math.max(x.billed, x.collected)));
  return <div><div className="mb-4 flex gap-5 text-xs text-slate-500"><span>🟢 Billed</span><span>🔵 Collected</span></div><div className="flex h-52 items-end gap-3 sm:gap-5">{rows.map(row => <div key={row.date} className="flex min-w-0 flex-1 flex-col items-center gap-2"><div className="flex h-40 w-full items-end justify-center gap-1"><div title={`Billed ${money(row.billed)}`} className="w-3/5 max-w-7 rounded-t bg-emerald-600" style={{height:`${Math.max(2,row.billed/max*100)}%`}}/><div title={`Collected ${money(row.collected)}`} className="w-3/5 max-w-7 rounded-t bg-sky-400" style={{height:`${Math.max(2,row.collected/max*100)}%`}}/></div><span className="text-[11px] text-slate-500">{shortDate(row.date)}</span></div>)}</div></div>;
}

export default function DashboardOverview() {
  const [data,setData] = useState<Data|null>(null);
  const [loading,setLoading] = useState(true);
  const [refreshing,setRefreshing] = useState(false);
  const [error,setError] = useState("");

  const load = useCallback(async (refresh = false) => {
    refresh ? setRefreshing(true) : setLoading(true);
    setError("");
    try { setData(await getDashboardOverview()); }
    catch(e) { setError(e instanceof Error ? e.message : "Unable to load dashboard."); }
    finally { setLoading(false); setRefreshing(false); }
  }, []);

  useEffect(() => { void load(); }, [load]);

  if (loading) return <div className="flex min-h-80 items-center justify-center gap-3 text-sm text-slate-500"><RefreshCw size={18} className="animate-spin"/> Loading dashboard...</div>;
  if (!data && error) return <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6"><p className="flex items-center gap-2 font-semibold text-rose-800"><AlertCircle size={18}/> Dashboard could not be loaded</p><p className="mt-2 text-sm text-rose-700">{error}</p><button onClick={()=>void load()} className="mt-4 rounded-lg bg-rose-700 px-4 py-2 text-sm font-semibold text-white">Try again</button></div>;
  if (!data) return null;

  const occupancy = data.beds.total ? Math.round(data.beds.occupied/data.beds.total*100) : 0;
  const maxDept = Math.max(1,...data.departmentAppointments.map(x=>x.appointments));
  const bedRows = [["Available",data.beds.available,"bg-emerald-500"],["Occupied",data.beds.occupied,"bg-blue-500"],["Reserved",data.beds.reserved,"bg-amber-500"],["Maintenance",data.beds.maintenance,"bg-rose-500"]] as const;

  return <div className="space-y-6">
    <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between"><div><p className="text-xs font-bold uppercase tracking-[.18em] text-emerald-700">Hospital overview</p><h1 className="mt-1 text-2xl font-bold text-slate-900">Dashboard Overview</h1><p className="mt-1 text-sm text-slate-500">A snapshot of your hospital operations.</p></div><button onClick={()=>void load(true)} disabled={refreshing} className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"><RefreshCw size={16} className={refreshing?"animate-spin":""}/> Refresh</button></header>
    {error && <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">{error} Showing last loaded data.</p>}
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <Stat title="Total Patients" value={data.patients.total.toLocaleString("en-IN")} note={`${data.patients.active} active · ${data.patients.newToday} new today`} icon={Users}/>
      <Stat title="Today's Appointments" value={data.appointments.today} note={`${data.appointments.checkedIn} checked in · ${data.appointments.completed} completed`} icon={CalendarDays} tone="blue"/>
      <Stat title="Currently Admitted" value={data.admissions.currentlyAdmitted} note={`${data.admissions.today} admissions today`} icon={Activity} tone="violet"/>
      <Stat title="Available Beds" value={`${data.beds.available} / ${data.beds.total}`} note={`${occupancy}% beds occupied`} icon={BedDouble} tone="amber"/>
      <Stat title="Today's Collection" value={money(data.billing.collectedToday,data.currency)} note={`${money(data.billing.billedToday,data.currency)} billed today`} icon={Wallet}/>
      <Stat title="Pending Balance" value={money(data.billing.outstandingToday,data.currency)} note={`${data.billing.pendingInvoices} invoices with balance due`} icon={CreditCard} tone="rose"/>
      <Stat title="Low Stock Medicines" value={data.pharmacy.lowStock} note={`${data.pharmacy.totalMedicines} medicine records`} icon={Package} tone="amber"/>
      <Stat title="Expiry Alerts" value={data.pharmacy.expired+data.pharmacy.expiringInNext30Days} note={`${data.pharmacy.expired} expired · ${data.pharmacy.expiringInNext30Days} expiring in 30 days`} icon={Pill} tone="rose"/>
    </div>
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1.5fr)_minmax(320px,1fr)]">
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><h2 className="font-bold text-slate-900">Revenue overview</h2><p className="mb-5 mt-1 text-xs text-slate-500">Billed and collected · Last 7 days</p><RevenueChart rows={data.revenueByDay}/></section>
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><h2 className="font-bold text-slate-900">Bed availability</h2><p className="mt-1 text-xs text-slate-500">Current bed status breakdown</p><div className="mt-5 space-y-4">{bedRows.map(([label,value,color])=><div key={label}><div className="mb-1.5 flex justify-between text-sm"><span className="text-slate-600">{label}</span><strong>{value}</strong></div><div className="h-2 rounded-full bg-slate-100"><div className={`h-2 rounded-full ${color}`} style={{width:`${data.beds.total?value/data.beds.total*100:0}%`}}/></div></div>)}</div><div className="mt-5 grid grid-cols-2 gap-3 border-t border-slate-100 pt-4"><div><p className="text-xs text-slate-500">OPD registrations today</p><p className="mt-1 text-xl font-bold">{data.appointments.opdRegistrationsToday}</p></div><div><p className="text-xs text-slate-500">Confirmed appointments</p><p className="mt-1 text-xl font-bold">{data.appointments.confirmed}</p></div></div></section>
    </div>
    <div className="grid gap-5 xl:grid-cols-2">
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><h2 className="font-bold text-slate-900">Department appointments</h2><p className="mt-1 text-xs text-slate-500">Today's appointments by department</p><div className="mt-5 space-y-4">{data.departmentAppointments.length?data.departmentAppointments.map(x=><div key={x.department}><div className="mb-1.5 flex justify-between text-sm"><span className="truncate text-slate-600">{x.department}</span><strong>{x.appointments}</strong></div><div className="h-2 rounded-full bg-slate-100"><div className="h-2 rounded-full bg-emerald-600" style={{width:`${x.appointments/maxDept*100}%`}}/></div></div>):<p className="py-6 text-sm text-slate-500">No department appointment data today.</p>}</div></section>
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="mb-3 flex items-center justify-between"><div><h2 className="font-bold text-slate-900">Recent activities</h2><p className="mt-1 text-xs text-slate-500">Latest records across key modules</p></div><Activity size={18} className="text-emerald-700"/></div><div className="divide-y divide-slate-100">{data.recentActivities.length?data.recentActivities.slice(0,7).map(x=><div key={`${x.type}-${x.id}`} className="flex items-start gap-3 py-3"><span className="mt-0.5 rounded-lg bg-emerald-50 p-2 text-emerald-700"><CheckCircle2 size={16}/></span><div className="min-w-0 flex-1"><p className="text-sm font-semibold text-slate-800">{x.title}</p><p className="mt-0.5 truncate text-xs text-slate-500">{x.description}</p></div><span className="whitespace-nowrap text-[11px] text-slate-400">{new Date(x.date).toLocaleTimeString("en-IN",{hour:"2-digit",minute:"2-digit"})}</span></div>):<p className="py-6 text-sm text-slate-500">No recent activities found.</p>}</div></section>
    </div>
    <div className="grid gap-4 sm:grid-cols-3">
      <div className="rounded-2xl border border-slate-200 bg-white p-4"><div className="flex items-center gap-2 text-sm text-slate-500"><Clock3 size={16}/> Booked appointments</div><p className="mt-2 text-2xl font-bold">{data.appointments.booked}</p></div>
      <div className="rounded-2xl border border-slate-200 bg-white p-4"><div className="flex items-center gap-2 text-sm text-slate-500"><CheckCircle2 size={16}/> Completed appointments</div><p className="mt-2 text-2xl font-bold">{data.appointments.completed}</p></div>
      <div className="rounded-2xl border border-slate-200 bg-white p-4"><div className="flex items-center gap-2 text-sm text-slate-500"><AlertCircle size={16}/> Cancelled appointments</div><p className="mt-2 text-2xl font-bold">{data.appointments.cancelled}</p></div>
    </div>
  </div>;
}
