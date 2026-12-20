
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

import {
  ArrowLeft,
  ArrowUpRight,
  LayoutDashboard,
  PlusCircle,
  RotateCcw,
  ShieldCheck,
} from "lucide-react";

const tabs = [
  {
    label: "Overview & history",
    href: "/dashboard/refunds",
    exact: true,
    icon: LayoutDashboard,
  },
  {
    label: "New refund request",
    href: "/dashboard/refunds/create",
    exact: false,
    icon: PlusCircle,
  },
];

interface RefundShellProps {
  children: ReactNode;
  title?: string;
  description?: string;
}

export default function RefundShell({
  children,
  title = "Refund Management",
  description = "Review refund requests, approve eligible refunds and track completed transactions.",
}: RefundShellProps) {
  const pathname = usePathname();

  return (
    <div className="min-h-screen space-y-6 bg-slate-50/70 p-4 text-slate-900 sm:p-6 lg:p-8">

      {/* Page Header */}
      <header className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

        <div className="p-5 sm:p-6">
          <div className="flex flex-col gap-5 xl:flex-row xl:items-center xl:justify-between">

            {/* Title Section */}
            <div className="flex min-w-0 items-start gap-4">

              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
                <RotateCcw size={23} />
              </div>

              <div className="min-w-0">
                <div className="mb-1.5 flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-emerald-700">
                  <span>Finance Management</span>

                  <span className="h-1 w-1 rounded-full bg-emerald-500" />

                  <span>Hospital ERP</span>
                </div>

                <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                  {title}
                </h1>

                <p className="mt-1 max-w-2xl text-sm leading-6 text-slate-500">
                  {description}
                </p>
              </div>
            </div>

            {/* Header Actions */}
            <div className="flex flex-wrap items-center gap-2">

              <Link
                href="/dashboard"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-600 transition hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-700"
              >
                <ArrowLeft size={16} />
                Dashboard
              </Link>

              <Link
                href="/dashboard/refunds/create"
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 focus:outline-none focus:ring-4 focus:ring-emerald-100"
              >
                <PlusCircle size={16} />
                New refund
                <ArrowUpRight size={15} />
              </Link>
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <nav className="flex flex-wrap items-center gap-2 border-t border-slate-100 bg-slate-50/50 px-5 py-4 sm:px-6">

          {tabs.map((tab) => {
            const Icon = tab.icon;

            const active = tab.exact
              ? pathname === tab.href
              : pathname.startsWith(tab.href);

            return (
              <Link
                key={tab.href}
                href={tab.href}
                aria-current={active ? "page" : undefined}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all duration-200 ${active
                  ? "bg-emerald-600 text-white shadow-sm shadow-emerald-600/20"
                  : "border border-transparent bg-white text-slate-600 hover:border-emerald-100 hover:bg-emerald-50 hover:text-emerald-700"
                  }`}
              >
                <Icon size={16} />
                {tab.label}
              </Link>
            );
          })}

          {/* Security Indicator */}
          <div className="ml-auto hidden items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-slate-400 lg:inline-flex">
            <ShieldCheck size={15} className="text-emerald-600" />
            Secure refund records
          </div>
        </nav>
      </header>

      {/* Page Content */}
      <main className="min-w-0">
        {children}
      </main>

      {/* Footer */}
      <footer className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-slate-400">
        <span>PharmaOS · Refund Management</span>

        <span className="inline-flex items-center gap-1.5">
          <ShieldCheck size={13} />
          Hospital-scoped refund records
        </span>
      </footer>
    </div>
  );
}
