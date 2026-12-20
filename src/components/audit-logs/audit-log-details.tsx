"use client";

import { useEffect } from "react";
import {
  X, Clock3, UserRound, Globe2, Monitor, FileJson,
  ArrowRight, CheckCircle2, CircleAlert, Copy,
} from "lucide-react";
import type { AuditLog } from "@/lib/audit-logs-api";

interface Props {
  log: AuditLog | null;
  open: boolean;
  onClose: () => void;
}

function pretty(value: unknown) {
  if (value === undefined) return "—";
  if (typeof value === "string") return value;
  try { return JSON.stringify(value, null, 2); } catch { return String(value); }
}

function Detail({ label, value }: { label: string; value?: string | number }) {
  return (
    <div className="min-w-0">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">{label}</p>
      <p className="mt-1 break-words text-sm font-medium text-slate-700">{value || "—"}</p>
    </div>
  );
}

export default function AuditLogDetails({ log, open, onClose }: Props) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open || !log) return null;

  const copyDetails = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(log, null, 2));
    } catch {
      // Clipboard may be unavailable in non-secure browser contexts.
    }
  };

  return (
    <div className="fixed inset-0 z-[80] flex justify-end bg-slate-950/40 backdrop-blur-[2px]" onMouseDown={onClose}>
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Audit log details"
        onMouseDown={(event) => event.stopPropagation()}
        className="flex h-full w-full max-w-2xl flex-col bg-white shadow-2xl"
      >
        <div className="flex items-start justify-between border-b border-slate-100 px-6 py-5">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-700">
              <span className="h-2 w-2 rounded-full bg-emerald-500" /> Audit trail
            </div>
            <h2 className="mt-2 text-xl font-bold tracking-tight text-slate-900">Activity details</h2>
            <p className="mt-1 text-xs text-slate-500">Full record of this system activity</p>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={copyDetails} className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-600 hover:bg-slate-50">
              <Copy className="h-3.5 w-3.5" /> Copy JSON
            </button>
            <button onClick={onClose} aria-label="Close details" className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700">
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto p-6">
          <div className="rounded-2xl border border-emerald-100 bg-gradient-to-br from-emerald-50 to-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="rounded-lg bg-white px-3 py-1.5 text-xs font-bold text-emerald-800 shadow-sm ring-1 ring-emerald-100">
                {log.action}
              </span>
              {log.status === "SUCCESS" ? (
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700"><CheckCircle2 className="h-4 w-4" /> Successful</span>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-rose-700"><CircleAlert className="h-4 w-4" /> Failed</span>
              )}
            </div>
            <p className="mt-4 text-base font-semibold leading-6 text-slate-900">{log.description}</p>
            <p className="mt-2 text-xs text-slate-500">{new Date(log.createdAt).toLocaleString("en-IN")}</p>
          </div>

          <section>
            <h3 className="mb-4 flex items-center gap-2 text-sm font-bold text-slate-900"><UserRound className="h-4 w-4 text-emerald-700" /> User information</h3>
            <div className="grid grid-cols-1 gap-4 rounded-xl border border-slate-200 p-4 sm:grid-cols-2">
              <Detail label="User name" value={log.userName} />
              <Detail label="Email" value={log.userEmail} />
              <Detail label="Role" value={log.userRole} />
              <Detail label="User ID" value={log.userId} />
            </div>
          </section>

          <section>
            <h3 className="mb-4 flex items-center gap-2 text-sm font-bold text-slate-900"><Clock3 className="h-4 w-4 text-emerald-700" /> Activity information</h3>
            <div className="grid grid-cols-1 gap-4 rounded-xl border border-slate-200 p-4 sm:grid-cols-2">
              <Detail label="Module" value={log.module} />
              <Detail label="Entity" value={log.entity} />
              <Detail label="Entity ID" value={log.entityId} />
              <Detail label="HTTP method" value={log.method} />
              <Detail label="HTTP status code" value={log.statusCode} />
              <Detail label="Audit log ID" value={log._id} />
            </div>
          </section>

          {!!log.changes?.length && (
            <section>
              <h3 className="mb-4 text-sm font-bold text-slate-900">Changed fields</h3>
              <div className="overflow-hidden rounded-xl border border-slate-200">
                {log.changes.map((change, index) => (
                  <div key={`${change.field}-${index}`} className="border-b border-slate-100 p-4 last:border-0">
                    <p className="mb-3 text-xs font-bold text-slate-700">{change.field}</p>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_auto_1fr] sm:items-center">
                      <div className="rounded-lg bg-rose-50 p-3">
                        <p className="text-[10px] font-bold uppercase text-rose-600">Old value</p>
                        <pre className="mt-1 whitespace-pre-wrap break-words text-xs text-slate-700">{pretty(change.oldValue)}</pre>
                      </div>
                      <ArrowRight className="hidden h-4 w-4 text-slate-400 sm:block" />
                      <div className="rounded-lg bg-emerald-50 p-3">
                        <p className="text-[10px] font-bold uppercase text-emerald-700">New value</p>
                        <pre className="mt-1 whitespace-pre-wrap break-words text-xs text-slate-700">{pretty(change.newValue)}</pre>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          <section>
            <h3 className="mb-4 flex items-center gap-2 text-sm font-bold text-slate-900"><Globe2 className="h-4 w-4 text-emerald-700" /> Request information</h3>
            <div className="grid grid-cols-1 gap-4 rounded-xl border border-slate-200 p-4 sm:grid-cols-2">
              <Detail label="IP address" value={log.ipAddress} />
              <Detail label="Endpoint" value={log.endpoint} />
              <div className="sm:col-span-2">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">User agent</p>
                <p className="mt-1 break-all text-xs leading-5 text-slate-600">{log.userAgent || "—"}</p>
              </div>
            </div>
          </section>

          {log.metadata && Object.keys(log.metadata).length > 0 && (
            <section>
              <h3 className="mb-4 flex items-center gap-2 text-sm font-bold text-slate-900"><FileJson className="h-4 w-4 text-emerald-700" /> Additional metadata</h3>
              <pre className="max-h-72 overflow-auto rounded-xl bg-slate-950 p-4 text-xs leading-5 text-emerald-100">{JSON.stringify(log.metadata, null, 2)}</pre>
            </section>
          )}
          {log.userAgent && <div className="flex items-center gap-2 text-[11px] text-slate-400"><Monitor className="h-3.5 w-3.5" /> Device and browser details captured with this event.</div>}
        </div>
      </aside>
    </div>
  );
}
