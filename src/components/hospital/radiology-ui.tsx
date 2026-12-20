"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import {
  Activity, CalendarDays, ClipboardList, FileText, FlaskConical,
  LayoutDashboard, ScanLine, Settings2, Stethoscope,
} from "lucide-react";

const nav = [
  { label: "Overview", href: "/dashboard/hospital/radiology", icon: LayoutDashboard },
  { label: "Orders", href: "/dashboard/hospital/radiology/orders", icon: ClipboardList },
  { label: "Imaging Tests", href: "/dashboard/hospital/radiology/tests", icon: ScanLine },
  { label: "Categories", href: "/dashboard/hospital/radiology/categories", icon: Settings2 },
  { label: "Appointments", href: "/dashboard/hospital/radiology/appointments", icon: CalendarDays },
  { label: "Results", href: "/dashboard/hospital/radiology/results", icon: FileText },
];

export function PageShell({
  title, description, children,
}: { title: string; description: string; children: ReactNode }) {
  const pathname = usePathname();
  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-emerald-700">
              <Activity className="h-4 w-4" /> Clinical Management / Radiology
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">{title}</h1>
            <p className="mt-1 text-sm text-slate-500">{description}</p>
          </div>
          <div className="hidden rounded-xl bg-emerald-50 p-3 text-emerald-700 sm:block">
            <ScanLine className="h-7 w-7" />
          </div>
        </div>
        <nav className="mt-5 flex gap-2 overflow-x-auto border-t border-slate-100 pt-4">
          {nav.map((item) => {
            const Icon = item.icon;
            const active = item.href === "/dashboard/hospital/radiology"
              ? pathname === item.href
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

export function Panel({ title, description, action, children }: {
  title: string; description?: string; action?: ReactNode; children: ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-col gap-2 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div><h2 className="font-semibold text-slate-900">{title}</h2>
          {description && <p className="mt-1 text-xs text-slate-500">{description}</p>}</div>
        {action}
      </div>
      <div className="p-5">{children}</div>
    </section>
  );
}

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return <label className="block space-y-1.5">
    <span className="text-sm font-medium text-slate-700">{label}</span>
    {children}
    {hint && <span className="block text-xs text-slate-400">{hint}</span>}
  </label>;
}

export const inputClass = "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-50";
export const buttonClass = "inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50";
export const secondaryButtonClass = "inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50";

export function Notice({ type = "error", children }: { type?: "error" | "success" | "info"; children: ReactNode }) {
  const styles = {
    error: "border-rose-200 bg-rose-50 text-rose-700",
    success: "border-emerald-200 bg-emerald-50 text-emerald-700",
    info: "border-blue-200 bg-blue-50 text-blue-700",
  };
  return <div className={`rounded-xl border px-4 py-3 text-sm ${styles[type]}`}>{children}</div>;
}

export function Empty({ children = "No records found." }: { children?: ReactNode }) {
  return <div className="rounded-xl border border-dashed border-slate-200 px-5 py-10 text-center text-sm text-slate-500">{children}</div>;
}

export function Loading() {
  return <div className="flex items-center justify-center gap-2 py-12 text-sm text-slate-500">
    <span className="h-4 w-4 animate-spin rounded-full border-2 border-emerald-600 border-t-transparent" /> Loading...
  </div>;
}

export function StatCard({ label, value, detail, icon: Icon }: {
  label: string; value: string | number; detail: string; icon: typeof Activity;
}) {
  return <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
    <div className="flex items-start justify-between">
      <div><p className="text-sm font-medium text-slate-500">{label}</p>
        <p className="mt-2 text-3xl font-bold tracking-tight text-slate-900">{value}</p>
        <p className="mt-1 text-xs text-slate-400">{detail}</p></div>
      <div className="rounded-xl bg-emerald-50 p-3 text-emerald-700"><Icon className="h-5 w-5" /></div>
    </div>
  </div>;
}

export const formatDate = (value?: string) => value
  ? new Date(value).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })
  : "—";
export const money = (value?: number) => `₹${Number(value || 0).toLocaleString("en-IN")}`;
