"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { ArrowLeft, ArrowUpRight, CreditCard, LayoutDashboard, PlusCircle, ShieldCheck } from "lucide-react";
const tabs = [
  { label: "Overview", href: "/dashboard/payments", exact: true, icon: LayoutDashboard },
  { label: "Collect payment", href: "/dashboard/payments/collect", exact: false, icon: PlusCircle },
];
export default function PaymentsShell({ children, title = "Payments", description = "Collect payments, review receipts and manage refunds." }: { children: ReactNode; title?: string; description?: string }) {
  const pathname = usePathname();
  return <div className="min-h-screen space-y-6 bg-slate-50/70 p-4 text-slate-900 sm:p-6 lg:p-8">
    <header className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex flex-col gap-5 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex items-start gap-4"><div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700"><CreditCard size={23}/></div><div>
          <div className="mb-1 flex items-center gap-2 text-xs font-semibold uppercase tracking-[.16em] text-emerald-700"><span>Finance Management</span><span className="h-1 w-1 rounded-full bg-emerald-500"/><span>Hospital ERP</span></div>
          <h1 className="text-2xl font-bold tracking-tight">{title}</h1><p className="mt-1 max-w-2xl text-sm text-slate-500">{description}</p>
        </div></div>
        <div className="flex flex-wrap gap-2"><Link href="/dashboard" className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-semibold text-slate-600 hover:border-emerald-200 hover:bg-emerald-50"><ArrowLeft size={16}/> Dashboard</Link><Link href="/dashboard/payments/collect" className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"><PlusCircle size={16}/> Collect payment <ArrowUpRight size={15}/></Link></div>
      </div>
      <nav className="mt-6 flex flex-wrap gap-2 border-t border-slate-100 pt-4">{tabs.map(t => { const I=t.icon; const active=t.exact ? pathname===t.href : pathname.startsWith(t.href); return <Link key={t.href} href={t.href} className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold ${active ? "bg-emerald-600 text-white shadow-sm" : "bg-slate-50 text-slate-600 hover:bg-emerald-50 hover:text-emerald-700"}`}><I size={16}/>{t.label}</Link>; })}<span className="ml-auto hidden items-center gap-2 self-center text-xs font-medium text-slate-400 lg:inline-flex"><ShieldCheck size={14}/> Secure payment records</span></nav>
    </header>
    {children}
    <footer className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-slate-400"><span>PharmaOS · Payments Management</span><span>Hospital-scoped payment records</span></footer>
  </div>;
}
