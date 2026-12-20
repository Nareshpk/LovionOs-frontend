"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowLeft, ArrowUpRight, ClipboardList, FilePlus2, LayoutDashboard,
  ReceiptText, ShieldCheck,
} from "lucide-react";
import type { ReactNode } from "react";

const tabs = [
  { label: "Overview", href: "/dashboard/billing", icon: LayoutDashboard, exact: true },
  { label: "Create Invoice", href: "/dashboard/billing/create", icon: FilePlus2 },
];

export default function BillingShell({
  children,
  eyebrow = "Finance Management",
  title = "Billing",
  description = "Manage patient invoices, charges and outstanding balances.",
}: {
  children: ReactNode;
  eyebrow?: string;
  title?: string;
  description?: string;
}) {
  const pathname = usePathname();

  return (
    <div className="min-h-screen space-y-6 bg-slate-50/70 p-4 text-slate-900 sm:p-6 lg:p-8">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-col gap-5 xl:flex-row xl:items-center xl:justify-between">
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
              <ReceiptText size={23} />
            </div>
            <div>
              <div className="mb-1 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-emerald-700">
                <span>{eyebrow}</span><span className="h-1 w-1 rounded-full bg-emerald-500" /><span>Hospital ERP</span>
              </div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">{title}</h1>
              <p className="mt-1 max-w-2xl text-sm text-slate-500">{description}</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link href="/dashboard" className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-semibold text-slate-600 transition hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-700">
              <ArrowLeft size={16} /> Dashboard
            </Link>
            <Link href="/dashboard/billing/create" className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700">
              <FilePlus2 size={16} /> New invoice <ArrowUpRight size={15} />
            </Link>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = tab.exact ? pathname === tab.href : pathname.startsWith(tab.href);
            return (
              <Link key={tab.href} href={tab.href} className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${active ? "bg-emerald-600 text-white shadow-sm" : "bg-slate-50 text-slate-600 hover:bg-emerald-50 hover:text-emerald-700"}`}>
                <Icon size={16} /> {tab.label}
              </Link>
            );
          })}
          <span className="ml-auto hidden items-center gap-2 self-center text-xs font-medium text-slate-400 lg:inline-flex">
            <ShieldCheck size={14} /> Secure hospital billing
          </span>
        </div>
      </div>
      {children}
      <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-slate-400">
        <span>PharmaOS · Billing Management</span>
        <span className="inline-flex items-center gap-1.5"><ClipboardList size={13} /> Invoice records are hospital-scoped</span>
      </div>
    </div>
  );
}
