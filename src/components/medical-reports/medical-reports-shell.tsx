"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import {
  Activity, ArrowLeft, BarChart3, ClipboardList, FileText,
  HeartPulse, LayoutDashboard, Plus, ScanLine, Users,
} from "lucide-react";

const base = "/dashboard/hospital/medical-reports";
const navigation = [
  { label: "Overview", href: base, icon: LayoutDashboard },
  { label: "All Reports", href: `${base}/`, icon: ClipboardList },
  { label: "Create Report", href: `${base}/create`, icon: Plus },
];

export default function MedicalReportsShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-emerald-700">
              <HeartPulse className="h-4 w-4" /> Clinical Management / Medical Reports
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">Medical Reports</h1>
            <p className="mt-1 text-sm text-slate-500">Lab, radiology and other clinical reports in one place</p>
          </div>
          <div className="hidden rounded-xl bg-emerald-50 p-3 text-emerald-700 sm:block">
            <FileText className="h-7 w-7" />
          </div>
        </div>
        <nav className="mt-5 flex gap-2 overflow-x-auto border-t border-slate-100 pt-4">
          {navigation.map((item, index) => {
            const Icon = item.icon;
            const active = index === 0
              ? pathname === base
              : index === 1
                ? pathname === `${base}/` || (pathname.startsWith(base) && !pathname.startsWith(`${base}/create`) && !pathname.includes("/patient/") && !/^.*\/[a-f\d]{24}$/i.test(pathname))
                : pathname.startsWith(item.href);
            return (
              <Link key={item.href} href={item.href}
                className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium transition ${
                  active ? "bg-emerald-600 text-white shadow-sm" : "text-slate-600 hover:bg-slate-100"
                }`}>
                <Icon className="h-4 w-4" />{item.label}
              </Link>
            );
          })}
        </nav>
      </div>
      {children}
    </div>
  );
}
