"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import {
  ArrowLeft, ChartNoAxesCombined, LayoutDashboard, Scale, FileText,
  Landmark, BookOpen, Wallet,
} from "lucide-react";

const tabs = [
  { label: "Reports overview", href: "/dashboard/financial-reports", exact: true, icon: LayoutDashboard },
  { label: "Trial balance", href: "/dashboard/financial-reports?report=trial-balance", exact: false, icon: Scale },
  { label: "Profit & loss", href: "/dashboard/financial-reports?report=profit-and-loss", exact: false, icon: ChartNoAxesCombined },
  { label: "Balance sheet", href: "/dashboard/financial-reports?report=balance-sheet", exact: false, icon: FileText },
];

export default function FinancialReportsShell({
  children,
  title = "Financial reports",
  description = "Understand your hospital's financial position and performance.",
}: {
  children: ReactNode;
  title?: string;
  description?: string;
}) {
  const pathname = usePathname();
  return (
    <main className="min-h-screen bg-slate-50/80 p-4 text-slate-900 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <Link href="/dashboard" className="mb-3 inline-flex items-center gap-2 text-xs font-semibold text-slate-500 hover:text-emerald-700">
              <ArrowLeft size={14}/> Back to dashboard
            </Link>
            <div className="flex items-center gap-3">
              <div className="rounded-2xl bg-emerald-600 p-3 text-white shadow-sm"><Wallet size={24}/></div>
              <div>
                <p className="text-xs font-bold uppercase tracking-[.16em] text-emerald-700">PharmaOS · Finance</p>
                <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">{title}</h1>
                <p className="mt-1 text-sm text-slate-500">{description}</p>
              </div>
            </div>
          </div>
          <Link href="/dashboard/accounts/journals/create" className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700">
            <BookOpen size={17}/> New journal entry
          </Link>
        </header>
        {children}
        <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-5 text-xs text-slate-400">
          <span>PharmaOS Financial Reports</span>
          <span className="inline-flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-emerald-500"/> Secure financial workspace</span>
        </footer>
      </div>
    </main>
  );
}
