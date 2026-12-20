
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ReactNode } from "react";
import {
  LayoutDashboard,
  BedDouble,
  HeartPulse,
  Activity,
  Wind,
  ClipboardList,
  Stethoscope,
  FileText,
} from "lucide-react";

interface IcuShellProps {
  children: ReactNode;
}

const navigation = [
  {
    label: "Overview",
    href: "/dashboard/hospital/icu",
    icon: LayoutDashboard,
  },
  {
    label: "ICU Beds",
    href: "/dashboard/hospital/icu/beds",
    icon: BedDouble,
  },
  {
    label: "Admissions",
    href: "/dashboard/hospital/icu/admissions",
    icon: HeartPulse,
  },
  {
    label: "Patient Monitoring",
    href: "/dashboard/hospital/icu/monitoring",
    icon: Activity,
  },
  {
    label: "Ventilators",
    href: "/dashboard/hospital/icu/ventilators",
    icon: Wind,
  },
  {
    label: "Nursing Records",
    href: "/dashboard/hospital/icu/nursing",
    icon: ClipboardList,
  },
  {
    label: "Doctor Rounds",
    href: "/dashboard/hospital/icu/doctor-rounds",
    icon: Stethoscope,
  },
  {
    label: "Reports",
    href: "/dashboard/hospital/icu/reports",
    icon: FileText,
  },
];

export default function IcuShell({ children }: IcuShellProps) {
  const pathname = usePathname();

  const isActive = (href: string) => {
    if (href === "/dashboard/hospital/icu") {
      return pathname === href;
    }

    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <div className="w-full space-y-6">
      {/* ICU Header - Light Theme */}
      <div className="relative overflow-hidden rounded-2xl border border-teal-100 bg-gradient-to-r from-teal-50 via-white to-cyan-50 px-6 py-6 shadow-sm md:px-8">
        <div className="flex flex-col items-start justify-between gap-5 sm:flex-row sm:items-center">
          <div className="space-y-2">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-teal-700">
              Clinical Management
            </p>

            <h1 className="text-2xl font-bold tracking-tight text-slate-900 md:text-3xl">
              ICU Management
            </h1>

            <p className="text-sm text-slate-600">
              Critical care operations, beds and patient monitoring
            </p>
          </div>

          <div className="flex items-center gap-3 rounded-xl border border-teal-200 bg-white/80 px-4 py-3 shadow-sm">
            <Activity className="h-5 w-5 text-teal-600" />

            <span className="text-sm font-semibold text-slate-800">
              Intensive Care Unit
            </span>
          </div>
        </div>
      </div>

      {/* ICU Navigation */}
      <nav className="flex flex-wrap items-center gap-2">
        {navigation.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.href);

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`
                inline-flex items-center gap-2 rounded-xl border
                px-3.5 py-2.5 text-sm font-medium
                transition-all duration-200
                ${active
                  ? "border-teal-700 bg-teal-700 text-white shadow-sm"
                  : "border-slate-200 bg-white text-slate-600 hover:border-teal-300 hover:bg-teal-50 hover:text-teal-700"
                }
              `}
            >
              <Icon className="h-4 w-4 shrink-0" />

              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Page Content */}
      <div className="min-w-0">
        {children}
      </div>
    </div>
  );
}
