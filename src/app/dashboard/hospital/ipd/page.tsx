
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  BedDouble,
  ClipboardList,
  RefreshCw,
  Users,
} from "lucide-react";

import IPDShell from "@/components/hospital/ipd/ipd-shell";

import {
  getDashboard,
  getAdmissions,
  displayName,
  type Admission,
} from "@/lib/hospital-ipd-api";

// =====================================================
// TYPES
// =====================================================

type DashboardStats = {
  totalAdmissions: number;
  activeAdmissions: number;
  dischargedAdmissions: number;
  availableBeds: number;
  occupiedBeds: number;
};

const initialStats: DashboardStats = {
  totalAdmissions: 0,
  activeAdmissions: 0,
  dischargedAdmissions: 0,
  availableBeds: 0,
  occupiedBeds: 0,
};

// =====================================================
// HELPERS
// =====================================================

function formatDate(value?: string) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function getStatusStyle(status?: string) {
  switch (status) {
    case "ADMITTED":
      return "bg-emerald-50 text-emerald-700";

    case "DISCHARGED":
      return "bg-blue-50 text-blue-700";

    case "CANCELLED":
      return "bg-rose-50 text-rose-700";

    default:
      return "bg-slate-100 text-slate-600";
  }
}

// =====================================================
// DASHBOARD PAGE
// =====================================================

export default function IPDDashboardPage() {
  const [stats, setStats] = useState<DashboardStats>(initialStats);
  const [recent, setRecent] = useState<Admission[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  // =================================================
  // LOAD DASHBOARD
  // =================================================

  const loadDashboard = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const [dashboardResponse, admissionsResponse] =
        await Promise.all([
          getDashboard(),
          getAdmissions(),
        ]);

      // Dashboard response:
      // { success: true, data: { totalAdmissions, ... } }

      const dashboardData = dashboardResponse?.data;

      setStats({
        totalAdmissions: Number(
          dashboardData?.totalAdmissions ?? 0,
        ),
        activeAdmissions: Number(
          dashboardData?.activeAdmissions ?? 0,
        ),
        dischargedAdmissions: Number(
          dashboardData?.dischargedAdmissions ?? 0,
        ),
        availableBeds: Number(
          dashboardData?.availableBeds ?? 0,
        ),
        occupiedBeds: Number(
          dashboardData?.occupiedBeds ?? 0,
        ),
      });

      // Admissions response:
      // {
      //   success: true,
      //   admissions: [],
      //   pagination: {}
      // }

      const admissionList = Array.isArray(
        admissionsResponse?.admissions,
      )
        ? admissionsResponse.admissions
        : [];

      setRecent(admissionList.slice(0, 6));

    } catch (err) {
      console.error("IPD Dashboard Error:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Unable to load IPD dashboard.",
      );

      setStats(initialStats);
      setRecent([]);
    } finally {
      setLoading(false);
    }
  }, []);

  // =================================================
  // INITIAL LOAD
  // =================================================

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  // =================================================
  // STATISTICS CARDS
  // =================================================

  const cards = [
    {
      label: "Total Admissions",
      value: stats.totalAdmissions,
      icon: ClipboardList,
      iconStyle: "bg-blue-50 text-blue-600",
    },
    {
      label: "Currently Admitted",
      value: stats.activeAdmissions,
      icon: Activity,
      iconStyle: "bg-emerald-50 text-emerald-600",
    },
    {
      label: "Available Beds",
      value: stats.availableBeds,
      icon: BedDouble,
      iconStyle: "bg-amber-50 text-amber-600",
    },
    {
      label: "Occupied Beds",
      value: stats.occupiedBeds,
      icon: Users,
      iconStyle: "bg-violet-50 text-violet-600",
    },
  ];

  // =================================================
  // RENDER
  // =================================================

  return (
    <IPDShell>
      <div className="space-y-6">

        {/* Error Message */}

        {error && (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            <span>{error}</span>

            <button
              type="button"
              onClick={() => void loadDashboard()}
              className="shrink-0 font-semibold hover:underline"
            >
              Retry
            </button>
          </div>
        )}

        {/* Statistics Cards */}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {cards.map((card) => {
            const Icon = card.icon;

            return (
              <div
                key={card.label}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
              >
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium text-slate-500">
                    {card.label}
                  </p>

                  <span
                    className={`flex h-11 w-11 items-center justify-center rounded-xl ${card.iconStyle}`}
                  >
                    <Icon size={21} />
                  </span>
                </div>

                <p className="mt-4 text-3xl font-bold text-slate-900">
                  {loading ? "—" : card.value}
                </p>

                <div className="mt-3 h-1 w-12 rounded-full bg-emerald-500" />
              </div>
            );
          })}
        </div>

        {/* Recent Admissions */}

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

          {/* Section Header */}

          <div className="flex flex-col gap-3 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">
                Recent Admissions
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Latest inpatient records
              </p>
            </div>

            <div className="flex items-center gap-2">

              <button
                type="button"
                onClick={() => void loadDashboard()}
                disabled={loading}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
              >
                <RefreshCw
                  size={15}
                  className={loading ? "animate-spin" : ""}
                />
                Refresh
              </button>

              <Link
                className="inline-flex items-center justify-center rounded-xl border border-emerald-200 px-4 py-2 text-sm font-semibold text-emerald-700 transition hover:bg-emerald-50"
                href="/dashboard/hospital/ipd/admissions"
              >
                View All Admissions →
              </Link>
            </div>
          </div>

          {/* Table */}

          <div className="overflow-x-auto">
            <table className="w-full min-w-[650px] text-left text-sm">

              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-4 font-semibold">
                    Admission No.
                  </th>

                  <th className="px-5 py-4 font-semibold">
                    Patient
                  </th>

                  <th className="px-5 py-4 font-semibold">
                    Doctor
                  </th>

                  <th className="px-5 py-4 font-semibold">
                    Admission Date
                  </th>

                  <th className="px-5 py-4 font-semibold">
                    Status
                  </th>
                </tr>
              </thead>

              <tbody>
                {loading ? (
                  Array.from({ length: 5 }).map((_, index) => (
                    <tr
                      key={index}
                      className="border-t border-slate-100"
                    >
                      {Array.from({ length: 5 }).map(
                        (_, cellIndex) => (
                          <td
                            key={cellIndex}
                            className="px-5 py-5"
                          >
                            <div className="h-4 w-24 animate-pulse rounded bg-slate-100" />
                          </td>
                        ),
                      )}
                    </tr>
                  ))
                ) : recent.length > 0 ? (
                  recent.map((r) => (
                    <tr
                      key={r._id}
                      className="border-t border-slate-100 transition hover:bg-emerald-50/40"
                    >
                      <td className="px-5 py-4 font-semibold text-slate-800">
                        {r.admissionNumber || "—"}
                      </td>

                      <td className="px-5 py-4 text-slate-700">
                        {displayName(r.patientId)}
                      </td>

                      <td className="px-5 py-4 text-slate-700">
                        {displayName(r.doctorId)}
                      </td>

                      <td className="px-5 py-4 text-slate-600">
                        {formatDate(r.admissionDate)}
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${getStatusStyle(r.status)}`}
                        >
                          {r.status || "ADMITTED"}
                        </span>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-5 py-12 text-center"
                    >
                      <div className="mb-3 flex justify-center text-slate-400">
                        <ClipboardList size={36} />
                      </div>

                      <p className="font-medium text-slate-700">
                        No admissions found
                      </p>

                      <p className="mt-1 text-sm text-slate-500">
                        Patient admission records will appear here.
                      </p>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

        </section>
      </div>
    </IPDShell>
  );
}
