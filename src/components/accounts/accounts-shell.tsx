"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { ArrowLeft, BookOpen, ChartNoAxesCombined, LayoutDashboard, ListTree, PlusCircle, ReceiptText, Wallet } from "lucide-react";

const tabs = [
  { label: "Overview", href: "/dashboard/accounts", exact: true, icon: LayoutDashboard },
  { label: "Chart of accounts", href: "/dashboard/accounts/chart", exact: false, icon: ListTree },
  { label: "Journal entries", href: "/dashboard/accounts/journals", exact: false, icon: BookOpen },
  { label: "Financial reports", href: "/dashboard/accounts/reports", exact: false, icon: ChartNoAxesCombined },
];
export default function AccountsShell({ children, title, description }: { children: ReactNode; title: string; description: string }) {
  const pathname = usePathname();
  return (
    <div className="min-h-screen space-y-6 bg-slate-50/70 p-4 text-slate-900 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <Link href="/dashboard" className="mb-3 inline-flex items-center gap-2 text-xs font-semibold text-slate-500 transition hover:text-emerald-700">
              <ArrowLeft size={14} /> Back to dashboard
            </Link>
            <div className="flex items-center gap-3">
              <div className="rounded-2xl bg-emerald-600 p-3 text-white shadow-sm"><Wallet size={23}/></div>
              <div><p className="text-xs font-bold uppercase tracking-[.16em] text-emerald-700">PharmaOS · Finance</p><h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">{title}</h1><p className="mt-1 text-sm text-slate-500">{description}</p></div>
            </div>
          </div>
          <Link href="/dashboard/accounts/journals/create" className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700"><PlusCircle size={17}/> New journal entry</Link>
        </div>
        <div className="flex gap-1 overflow-x-auto rounded-2xl border border-slate-200 bg-white p-1.5 shadow-sm">
          {tabs.map((tab) => {
            const active = tab.exact ? pathname === tab.href : pathname.startsWith(tab.href);
            const Icon = tab.icon;
            return <Link key={tab.href} href={tab.href} className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${active ? "bg-emerald-600 text-white shadow-sm" : "text-slate-500 hover:bg-emerald-50 hover:text-emerald-700"}`}><Icon size={16}/>{tab.label}</Link>;
          })}
        </div>
        {children}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-5 text-xs text-slate-400"><span>PharmaOS Accounting</span><span className="inline-flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-emerald-500"/> Secure financial workspace</span></div>
      </div>
    </div>
  );
}
