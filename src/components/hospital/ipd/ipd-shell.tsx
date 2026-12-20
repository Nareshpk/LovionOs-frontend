
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { getEmergencyIPDRequests } from "@/lib/hospital-ipd-api";

const links = [
  { href: "/dashboard/hospital/ipd", label: "Overview" },
  {
    href: "/dashboard/hospital/ipd/emergency-requests",
    label: "Emergency Requests",
    showBadge: true,
  },
  {
    href: "/dashboard/hospital/ipd/admissions",
    label: "Admissions",
  },
  {
    href: "/dashboard/hospital/ipd/admissions/new",
    label: "New Admission",
  },
];

export default function IPDShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const path = usePathname();

  const [pendingCount, setPendingCount] = useState(0);

  const loadPendingRequests = useCallback(async () => {
    try {
      const response = await getEmergencyIPDRequests("PENDING");

      const requests = Array.isArray(response?.data)
        ? response.data
        : [];

      setPendingCount(requests.length);
    } catch (error) {
      console.error(
        "Unable to load pending Emergency IPD requests:",
        error
      );
    }
  }, []);

  useEffect(() => {
    void loadPendingRequests();

    // Refresh request count every 30 seconds.
    const interval = window.setInterval(() => {
      void loadPendingRequests();
    }, 30000);

    return () => window.clearInterval(interval);
  }, [loadPendingRequests]);

  return (
    <div className="space-y-6">

      {/* HEADER */}
      <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">

        <div>
          <p className="text-xs font-semibold uppercase tracking-[.2em] text-emerald-600">
            Hospital Management
          </p>

          <h1 className="mt-1 text-2xl font-bold text-slate-900">
            Inpatient Department
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Manage admissions, emergency requests, bed allocation,
            transfers and discharge.
          </p>
        </div>

        <Link
          href="/dashboard/hospital/ipd/admissions/new"
          className="rounded-xl bg-emerald-600 px-4 py-2.5 text-center text-sm font-semibold text-white transition hover:bg-emerald-700"
        >
          + New Admission
        </Link>
      </div>

      {/* NAVIGATION */}
      <nav className="flex flex-wrap gap-2">

        {links.map((item) => {
          const isActive =
            path === item.href ||
            (
              item.href ===
              "/dashboard/hospital/ipd/admissions" &&
              path.startsWith(
                "/dashboard/hospital/ipd/admissions/"
              ) &&
              !path.endsWith("/new")
            );

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition ${isActive
                ? "bg-emerald-600 text-white shadow-sm"
                : "border border-slate-200 bg-white text-slate-600 hover:bg-emerald-50 hover:text-emerald-700"
                }`}
            >
              {item.label}

              {item.showBadge && pendingCount > 0 && (
                <span
                  className={`inline-flex min-w-5 h-5 items-center justify-center rounded-full px-1.5 text-[11px] font-bold ${isActive
                    ? "bg-white text-emerald-700"
                    : "bg-rose-600 text-white"
                    }`}
                >
                  {pendingCount > 99
                    ? "99+"
                    : pendingCount}
                </span>
              )}
            </Link>
          );
        })}

      </nav>

      {/* PAGE CONTENT */}
      {children}

    </div>
  );
}
