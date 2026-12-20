
"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";

import IPDShell from "@/components/hospital/ipd/ipd-shell";

import {
  getAdmissions,
  unwrapList,
  displayName,
} from "@/lib/hospital-ipd-api";

export default function AdmissionsPage() {
  const [items, setItems] = useState<any[]>([]);
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async (search = "") => {
    setLoading(true);
    setError("");

    try {
      const response = await getAdmissions(search);
      setItems(unwrapList(response));
    } catch (e: any) {
      setError(e.message || "Unable to load admission records.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void load(q.trim());
  }

  function handleClear() {
    setQ("");
    void load("");
  }

  return (
    <IPDShell>
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

        {/* Header */}
        <div className="flex flex-col gap-4 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              Admission Records
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Search and manage inpatient admissions.
            </p>
          </div>

          <Link
            href="/dashboard/hospital/ipd/admissions/new"
            className="inline-flex items-center justify-center rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700"
          >
            + New Admission
          </Link>
        </div>

        {/* Search */}
        <div className="border-b border-slate-100 p-5">
          <form
            onSubmit={handleSearch}
            className="flex flex-col gap-3 sm:flex-row"
          >
            <div className="relative flex-1">
              <input
                type="text"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search admission number or patient..."
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10"
              />
            </div>

            <div className="flex gap-2">
              <button
                type="submit"
                disabled={loading}
                className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? "Searching..." : "Search"}
              </button>

              <button
                type="button"
                onClick={handleClear}
                disabled={loading}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-60"
              >
                Clear
              </button>
            </div>
          </form>
        </div>

        {/* Error */}
        {error && (
          <div className="mx-5 mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {error}
          </div>
        )}

        {/* Records Count */}
        <div className="flex items-center justify-between px-5 py-4">
          <p className="text-sm text-slate-500">
            Admission Records
          </p>

          <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
            {items.length} Records
          </span>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[850px] text-left text-sm">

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
                  Ward
                </th>

                <th className="px-5 py-4 font-semibold">
                  Admission Date
                </th>

                <th className="px-5 py-4 font-semibold">
                  Status
                </th>

                <th className="px-5 py-4 text-right font-semibold">
                  Action
                </th>
              </tr>
            </thead>

            <tbody>
              {items.map((a: any) => {
                const status = String(
                  a.status || "ADMITTED"
                ).toUpperCase();

                const isDischarged = status === "DISCHARGED";
                const isCancelled = status === "CANCELLED";

                return (
                  <tr
                    key={a._id}
                    className="border-t border-slate-100 transition hover:bg-emerald-50/40"
                  >
                    <td className="px-5 py-4 font-semibold text-slate-800">
                      {a.admissionNumber || "—"}
                    </td>

                    <td className="px-5 py-4">
                      <p className="font-medium text-slate-800">
                        {displayName(a.patientId)}
                      </p>
                    </td>

                    <td className="px-5 py-4 text-slate-600">
                      {displayName(a.doctorId)}
                    </td>

                    <td className="px-5 py-4 text-slate-600">
                      {a.wardId?.wardName || "—"}
                    </td>

                    <td className="px-5 py-4 text-slate-600">
                      {a.admissionDate
                        ? new Date(
                          a.admissionDate
                        ).toLocaleDateString("en-IN")
                        : "—"}
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${isDischarged
                          ? "bg-blue-50 text-blue-700"
                          : isCancelled
                            ? "bg-rose-50 text-rose-700"
                            : "bg-emerald-50 text-emerald-700"
                          }`}
                      >
                        {status}
                      </span>
                    </td>

                    <td className="px-5 py-4 text-right">
                      <Link
                        href={`/dashboard/hospital/ipd/admissions/${a._id}`}
                        className="inline-flex items-center rounded-lg border border-emerald-200 px-3 py-1.5 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-50"
                      >
                        View Details →
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {/* Loading */}
          {loading && (
            <div className="flex items-center justify-center gap-3 py-12">
              <span className="h-5 w-5 animate-spin rounded-full border-2 border-emerald-600 border-t-transparent" />
              <p className="text-sm text-slate-500">
                Loading admission records...
              </p>
            </div>
          )}

          {/* Empty */}
          {!loading && items.length === 0 && !error && (
            <div className="py-14 text-center">
              <div className="mb-3 text-4xl">📋</div>

              <h3 className="font-semibold text-slate-800">
                No Admission Records Found
              </h3>

              <p className="mt-1 text-sm text-slate-500">
                No inpatient records are available.
              </p>

              <Link
                href="/dashboard/hospital/ipd/admissions/new"
                className="mt-4 inline-flex rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700"
              >
                + Create Admission
              </Link>
            </div>
          )}
        </div>

      </section>
    </IPDShell>
  );
}
