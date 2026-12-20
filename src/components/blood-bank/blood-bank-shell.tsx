"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import {
  Activity, ArrowLeft, BarChart3, ClipboardList, Droplets, FlaskConical,
  HeartPulse, LayoutDashboard, Package, TestTube2, Users,
} from "lucide-react";

const navigation = [
  { label: "Overview", href: "/dashboard/hospital/blood-bank", icon: LayoutDashboard },
  { label: "Donors", href: "/dashboard/hospital/blood-bank/donors", icon: Users },
  { label: "Donations", href: "/dashboard/hospital/blood-bank/donations", icon: Droplets },
  { label: "Screening", href: "/dashboard/hospital/blood-bank/screening", icon: FlaskConical },
  { label: "Inventory", href: "/dashboard/hospital/blood-bank/inventory", icon: Package },
  { label: "Blood Requests", href: "/dashboard/hospital/blood-bank/requests", icon: ClipboardList },
  { label: "Cross Match", href: "/dashboard/hospital/blood-bank/crossmatch", icon: TestTube2 },
  { label: "Blood Issues", href: "/dashboard/hospital/blood-bank/issues", icon: Activity },
  { label: "Reports", href: "/dashboard/hospital/blood-bank/reports", icon: BarChart3 },
];

export default function BloodBankShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-emerald-700">
              <HeartPulse className="h-4 w-4" /> Clinical Management / Blood Bank
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">Blood Bank Management</h1>
            <p className="mt-1 text-sm text-slate-500">Donors, donations, screening, blood inventory and issue workflows</p>
          </div>
          <div className="hidden rounded-xl bg-emerald-50 p-3 text-emerald-700 sm:block">
            <Droplets className="h-7 w-7" />
          </div>
        </div>
        <nav className="mt-5 flex gap-2 overflow-x-auto border-t border-slate-100 pt-4">
          {navigation.map((item) => {
            const Icon = item.icon;
            const active = item.href === "/dashboard/hospital/blood-bank"
              ? pathname === item.href
              : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium transition ${active ? "bg-emerald-600 text-white shadow-sm" : "text-slate-600 hover:bg-slate-100"
                  }`}
              >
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
