"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, RefreshCw, XCircle } from "lucide-react";

import IPDShell from "@/components/hospital/ipd/ipd-shell";
import {
  acceptEmergencyIPDRequest,
  displayName,
  getEmergencyIPDRequests,
  rejectEmergencyIPDRequest,
  type EmergencyIPDRequest,
} from "@/lib/hospital-ipd-api";

function getId(value: any): string {
  if (!value) return "";
  return typeof value === "string" ? value : String(value._id || "");
}

function formatDate(value?: string) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString("en-IN");
}

export default function EmergencyIPDRequestsPage() {
  const router = useRouter();
  const [items, setItems] = useState<EmergencyIPDRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const response = await getEmergencyIPDRequests("PENDING");
      setItems(Array.isArray(response?.data) ? response.data : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load emergency requests.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleApprove(item: EmergencyIPDRequest) {
    if (busyId) return;
    const confirmed = window.confirm(
      "Approve this Emergency IPD request? The existing IPD admission form will open next.",
    );
    if (!confirmed) return;

    try {
      setBusyId(item._id);
      setError("");
      setNotice("");
      await acceptEmergencyIPDRequest(item._id);

      // Accept only changes request status. Admission is created later by the admission form.
      router.push(
        `/dashboard/hospital/ipd/admissions/new?emergencyRequestId=${encodeURIComponent(item._id)}`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to approve request.");
      setBusyId(null);
    }
  }

  async function handleReject(item: EmergencyIPDRequest) {
    if (busyId) return;
    const reason = window.prompt("Enter the reason for rejecting this request:");
    if (reason === null) return;
    if (!reason.trim()) {
      setError("Rejection reason is required.");
      return;
    }

    try {
      setBusyId(item._id);
      setError("");
      setNotice("");
      await rejectEmergencyIPDRequest(item._id, reason.trim());
      setNotice("Emergency IPD request rejected.");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to reject request.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <IPDShell>
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Emergency IPD Requests</h2>
            <p className="mt-1 text-sm text-slate-500">
              Review emergency patients waiting for IPD admission approval.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void load()}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>
        </div>

        {error && (
          <div className="mx-5 mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {error}
          </div>
        )}
        {notice && (
          <div className="mx-5 mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
            {notice}
          </div>
        )}

        <div className="flex items-center justify-between px-5 py-4">
          <p className="text-sm text-slate-500">Pending approval</p>
          <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700">
            {items.length} Requests
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-4 font-semibold">Patient</th>
                <th className="px-5 py-4 font-semibold">Emergency ID</th>
                <th className="px-5 py-4 font-semibold">Doctor</th>
                <th className="px-5 py-4 font-semibold">Reason</th>
                <th className="px-5 py-4 font-semibold">Requested At</th>
                <th className="px-5 py-4 font-semibold">Status</th>
                <th className="px-5 py-4 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item._id} className="border-t border-slate-100 hover:bg-emerald-50/40">
                  <td className="px-5 py-4 font-semibold text-slate-800">
                    {displayName(item.patientId)}
                  </td>
                  <td className="px-5 py-4 text-slate-600">{getId(item.emergencyId) || "—"}</td>
                  <td className="px-5 py-4 text-slate-600">{displayName(item.doctorId)}</td>
                  <td className="max-w-[260px] px-5 py-4 text-slate-600">
                    <span className="line-clamp-2">{item.reason || "—"}</span>
                  </td>
                  <td className="px-5 py-4 text-slate-500">{formatDate(item.requestedAt)}</td>
                  <td className="px-5 py-4">
                    <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700">
                      {item.status}
                    </span>
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => void handleApprove(item)}
                        disabled={busyId !== null}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                      >
                        <CheckCircle2 size={14} />
                        {busyId === item._id ? "Please wait..." : "Approve"}
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleReject(item)}
                        disabled={busyId !== null}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-50"
                      >
                        <XCircle size={14} />
                        Reject
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {!loading && items.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-5 py-14 text-center">
                    <p className="font-semibold text-slate-700">No pending emergency requests</p>
                    <p className="mt-1 text-sm text-slate-500">
                      New requests from Emergency will appear here.
                    </p>
                  </td>
                </tr>
              )}
              {loading && (
                <tr>
                  <td colSpan={7} className="px-5 py-12 text-center text-sm text-slate-500">
                    Loading emergency requests...
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </IPDShell>
  );
}
