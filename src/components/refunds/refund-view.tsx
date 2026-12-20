
"use client";

import { useCallback, useEffect, useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  CircleCheck,
  Clock3,
  FileText,
  Loader2,
  Printer,
  XCircle,
  Wallet,
  UserRound,
  Receipt,
  CreditCard,
  CalendarDays,
  ShieldCheck,
  RefreshCw,
  Ban,
  Check,
  ArrowUpRight,
} from "lucide-react";

import RefundShell from "./refund-shell";

import {
  approveRefund,
  cancelRefund,
  completeRefund,
  getRefund,
  invoiceLabel,
  methodLabel,
  money,
  paymentLabel,
  patientLabel,
  rejectRefund,
  statusClass,
  statusLabel,
  type RefundRecord,
} from "@/lib/refund-api";

interface RefundViewProps {
  id: string;
}

export default function RefundView({ id }: RefundViewProps) {
  const [record, setRecord] = useState<RefundRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState("");

  const [referenceNumber, setReferenceNumber] = useState("");
  const [notes, setNotes] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const data = await getRefund(id);

      setRecord(data);
      setReferenceNumber(data.referenceNumber || "");
      setNotes(data.notes || "");
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Unable to load refund."
      );
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  async function runAction(
    action: () => Promise<RefundRecord>,
    successText: string
  ) {
    setBusy(true);
    setError("");
    setMessage("");

    try {
      await action();
      setMessage(successText);
      await load();
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Refund action failed."
      );
    } finally {
      setBusy(false);
    }
  }

  async function submitReject(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!rejectReason.trim()) return;

    await runAction(
      () => rejectRefund(id, rejectReason.trim()),
      "Refund request rejected."
    );

    setRejectOpen(false);
    setRejectReason("");
  }

  async function submitComplete(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    await runAction(
      () =>
        completeRefund(id, {
          referenceNumber: referenceNumber.trim() || undefined,
          notes: notes.trim() || undefined,
        }),
      "Refund completed and payment records updated."
    );
  }

  const billing = record?.billingId;
  const original = record?.originalPaymentId;
  const receipt = record?.paymentRefundId;

  const timeline = record
    ? [
      {
        label: "Requested",
        date: record.requestedAt,
        icon: FileText,
        color: "text-emerald-700",
        background: "bg-emerald-50",
      },
      {
        label: "Approved",
        date: record.approvedAt,
        icon: CircleCheck,
        color: "text-emerald-700",
        background: "bg-emerald-50",
      },
      {
        label: "Rejected",
        date: record.rejectedAt,
        icon: XCircle,
        color: "text-rose-700",
        background: "bg-rose-50",
      },
      {
        label: "Completed",
        date: record.completedAt,
        icon: CheckCircle2,
        color: "text-emerald-700",
        background: "bg-emerald-50",
      },
    ].filter((item) => item.date)
    : [];

  return (
    <RefundShell
      title="Refund details"
      description="Review the refund request, its approval history and processing status."
    >
      {loading ? (
        <div className="flex min-h-[360px] items-center justify-center rounded-2xl border border-slate-200 bg-white">
          <div className="text-center">
            <Loader2
              size={32}
              className="mx-auto animate-spin text-emerald-600"
            />
            <p className="mt-3 text-sm font-medium text-slate-500">
              Loading refund details...
            </p>
          </div>
        </div>
      ) : !record ? (
        <div className="mx-auto max-w-5xl rounded-2xl border border-rose-200 bg-rose-50 p-6">
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 text-rose-600" size={22} />
            <div>
              <h3 className="font-bold text-rose-800">
                Unable to load refund
              </h3>
              <p className="mt-1 text-sm text-rose-700">
                {error || "Refund request not found."}
              </p>

              <button
                type="button"
                onClick={() => void load()}
                className="mt-4 inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-rose-700"
              >
                <RefreshCw size={15} />
                Try again
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="mx-auto max-w-5xl space-y-5">

          {/* Top actions */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link
              href="/dashboard/refunds"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-700"
            >
              <ArrowLeft size={16} />
              Back to refunds
            </Link>

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:border-emerald-200 hover:text-emerald-700"
            >
              <Printer size={16} />
              Print details
            </button>
          </div>

          {/* Success message */}
          {message && (
            <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
              <CheckCircle2 size={19} className="shrink-0 text-emerald-600" />
              <p className="font-medium">{message}</p>
            </div>
          )}

          {/* Error message */}
          {error && (
            <div className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
              <AlertCircle size={19} className="shrink-0" />
              <p>{error}</p>
            </div>
          )}

          {/* Main refund card */}
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

            {/* Header */}
            <div className="border-b border-slate-100 bg-gradient-to-r from-emerald-50/80 to-white p-6 sm:p-8">
              <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-start">

                <div>
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-emerald-700">
                    <ShieldCheck size={15} />
                    PharmaOS · Refund request
                  </div>

                  <h2 className="mt-3 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                    {record.refundNumber}
                  </h2>

                  <div className="mt-3 flex flex-wrap items-center gap-2 text-sm text-slate-500">
                    <CalendarDays size={15} />
                    Requested{" "}
                    {new Date(record.requestedAt).toLocaleString("en-IN")}
                  </div>
                </div>

                <span
                  className={`inline-flex w-fit items-center gap-2 rounded-full px-4 py-2 text-xs font-bold ring-1 ring-inset ${statusClass(
                    record.status
                  )}`}
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-current" />
                  {statusLabel(record.status)}
                </span>
              </div>
            </div>

            {/* Amount summary */}
            <div className="grid gap-4 border-b border-slate-100 p-6 sm:grid-cols-3 sm:p-8">

              <div className="rounded-2xl border border-emerald-100 bg-emerald-50/70 p-5 sm:col-span-2">
                <div className="flex items-center gap-2 text-sm font-semibold text-emerald-800">
                  <Wallet size={18} />
                  Refund amount
                </div>

                <p className="mt-3 text-3xl font-bold tracking-tight text-emerald-800 sm:text-4xl">
                  {money(record.amount)}
                </p>

                <p className="mt-2 text-xs font-medium text-emerald-700">
                  Requested refund value
                </p>
              </div>

              <div className="flex flex-col justify-center rounded-2xl border border-slate-200 bg-slate-50 p-5">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Refund method
                </p>

                <div className="mt-3 flex items-center gap-2">
                  <CreditCard size={19} className="text-emerald-700" />
                  <span className="font-bold text-slate-800">
                    {methodLabel(record.method)}
                  </span>
                </div>

                <p className="mt-2 text-xs text-slate-500">
                  Payment return method
                </p>
              </div>
            </div>

            {/* Details */}
            <div className="p-6 sm:p-8">
              <div className="mb-5 flex items-center gap-2">
                <div className="rounded-lg bg-emerald-50 p-2 text-emerald-700">
                  <FileText size={18} />
                </div>

                <h3 className="font-bold text-slate-900">
                  Refund information
                </h3>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">

                {/* Patient */}
                <div className="rounded-xl border border-slate-200 p-4 transition hover:border-emerald-200">
                  <div className="flex items-center gap-3">
                    <div className="rounded-xl bg-emerald-50 p-2.5 text-emerald-700">
                      <UserRound size={19} />
                    </div>

                    <div className="min-w-0">
                      <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                        Patient
                      </p>

                      <p className="mt-1 truncate font-bold text-slate-900">
                        {patientLabel(record.patientId)}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Invoice */}
                <div className="rounded-xl border border-slate-200 p-4 transition hover:border-emerald-200">
                  <div className="flex items-center gap-3">
                    <div className="rounded-xl bg-emerald-50 p-2.5 text-emerald-700">
                      <Receipt size={19} />
                    </div>

                    <div className="min-w-0">
                      <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                        Invoice
                      </p>

                      <p className="mt-1 truncate font-bold text-slate-900">
                        {invoiceLabel(billing)}
                      </p>

                      {billing &&
                        typeof billing !== "string" &&
                        billing._id ? (
                        <Link
                          href={`/dashboard/billing/${billing._id}`}
                          className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:underline"
                        >
                          View invoice
                          <ArrowUpRight size={13} />
                        </Link>
                      ) : null}
                    </div>
                  </div>
                </div>

                {/* Original payment */}
                <div className="rounded-xl border border-slate-200 p-4 transition hover:border-emerald-200">
                  <div className="flex items-center gap-3">
                    <div className="rounded-xl bg-emerald-50 p-2.5 text-emerald-700">
                      <Wallet size={19} />
                    </div>

                    <div className="min-w-0">
                      <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                        Original payment
                      </p>

                      <p className="mt-1 truncate font-bold text-slate-900">
                        {paymentLabel(original)}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Reference */}
                <div className="rounded-xl border border-slate-200 p-4 transition hover:border-emerald-200">
                  <div className="flex items-center gap-3">
                    <div className="rounded-xl bg-emerald-50 p-2.5 text-emerald-700">
                      <CreditCard size={19} />
                    </div>

                    <div className="min-w-0">
                      <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                        Reference number
                      </p>

                      <p className="mt-1 break-all font-bold text-slate-900">
                        {record.referenceNumber || "Not provided"}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Reason and notes */}
              <div className="mt-6 space-y-4">

                <div className="rounded-xl border border-slate-200 p-5">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Refund reason
                  </p>

                  <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-700">
                    {record.reason}
                  </p>
                </div>

                {record.notes && (
                  <div className="rounded-xl border border-slate-200 p-5">
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                      Additional notes
                    </p>

                    <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-700">
                      {record.notes}
                    </p>
                  </div>
                )}
              </div>

              {/* Timeline */}
              <div className="mt-8 border-t border-slate-100 pt-7">
                <div className="mb-5 flex items-center gap-2">
                  <div className="rounded-lg bg-emerald-50 p-2 text-emerald-700">
                    <Clock3 size={18} />
                  </div>

                  <h3 className="font-bold text-slate-900">
                    Refund activity
                  </h3>
                </div>

                {timeline.length > 0 ? (
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    {timeline.map((item) => {
                      const Icon = item.icon;

                      return (
                        <div
                          key={item.label}
                          className="rounded-xl border border-slate-200 p-4"
                        >
                          <div className="flex items-center gap-2">
                            <div
                              className={`rounded-lg p-2 ${item.background} ${item.color}`}
                            >
                              <Icon size={17} />
                            </div>

                            <span className="text-sm font-semibold text-slate-600">
                              {item.label}
                            </span>
                          </div>

                          <p className="mt-3 text-sm font-bold text-slate-800">
                            {new Date(item.date!).toLocaleDateString("en-IN")}
                          </p>

                          <p className="mt-1 text-xs text-slate-500">
                            {new Date(item.date!).toLocaleTimeString("en-IN")}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-sm text-slate-500">
                    No activity available.
                  </p>
                )}
              </div>

              {/* Rejection reason */}
              {record.rejectionReason && (
                <div className="mt-6 rounded-xl border border-rose-200 bg-rose-50 p-5">
                  <div className="flex items-center gap-2 text-rose-800">
                    <XCircle size={18} />
                    <p className="font-bold">Rejection reason</p>
                  </div>

                  <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-rose-700">
                    {record.rejectionReason}
                  </p>
                </div>
              )}

              {/* Receipt */}
              {receipt && (
                <div className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 p-5">
                  <div className="flex items-center gap-2 text-emerald-800">
                    <CheckCircle2 size={19} />
                    <p className="font-bold">Refund payment receipt</p>
                  </div>

                  <p className="mt-2 text-sm text-emerald-700">
                    {paymentLabel(receipt)} ·{" "}
                    {typeof receipt !== "string" &&
                      receipt.amount !== undefined
                      ? money(receipt.amount)
                      : money(record.amount)}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Pending refund actions */}
          {record.status === "pending" && (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-7">
              <div className="flex items-start gap-3">
                <div className="rounded-xl bg-emerald-50 p-3 text-emerald-700">
                  <ShieldCheck size={21} />
                </div>

                <div>
                  <h3 className="font-bold text-slate-900">
                    Review refund request
                  </h3>

                  <p className="mt-1 text-sm leading-6 text-slate-500">
                    Approve this request to enable refund completion, or reject
                    it with a reason.
                  </p>
                </div>
              </div>

              {rejectOpen ? (
                <form onSubmit={submitReject} className="mt-6 space-y-4">
                  <label className="block text-sm font-semibold text-slate-700">
                    Rejection reason

                    <textarea
                      required
                      maxLength={500}
                      rows={4}
                      value={rejectReason}
                      onChange={(e) => setRejectReason(e.target.value)}
                      placeholder="Enter the reason for rejecting this refund..."
                      className="mt-2 w-full rounded-xl border border-slate-200 bg-white p-3 text-sm font-normal outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10"
                    />
                  </label>

                  <div className="flex flex-wrap justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setRejectOpen(false)}
                      className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                    >
                      Back
                    </button>

                    <button
                      type="submit"
                      disabled={busy || !rejectReason.trim()}
                      className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {busy ? (
                        <Loader2 size={16} className="animate-spin" />
                      ) : (
                        <XCircle size={16} />
                      )}
                      {busy ? "Rejecting..." : "Confirm rejection"}
                    </button>
                  </div>
                </form>
              ) : (
                <div className="mt-6 flex flex-wrap gap-3">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      void runAction(
                        () => approveRefund(id),
                        "Refund request approved."
                      )
                    }
                    className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {busy ? (
                      <Loader2 size={16} className="animate-spin" />
                    ) : (
                      <Check size={17} />
                    )}
                    Approve refund
                  </button>

                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => setRejectOpen(true)}
                    className="inline-flex items-center gap-2 rounded-xl border border-rose-200 bg-white px-5 py-3 text-sm font-semibold text-rose-700 transition hover:bg-rose-50 disabled:opacity-50"
                  >
                    <XCircle size={17} />
                    Reject
                  </button>

                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      void runAction(
                        () => cancelRefund(id),
                        "Refund request cancelled."
                      )
                    }
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
                  >
                    <Ban size={16} />
                    Cancel request
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Approved refund completion */}
          {record.status === "approved" && (
            <form
              onSubmit={submitComplete}
              className="rounded-2xl border border-emerald-200 bg-white p-6 shadow-sm sm:p-7"
            >
              <div className="flex items-start gap-3">
                <div className="rounded-xl bg-emerald-50 p-3 text-emerald-700">
                  <Wallet size={21} />
                </div>

                <div>
                  <h3 className="font-bold text-slate-900">
                    Complete approved refund
                  </h3>

                  <p className="mt-1 text-sm leading-6 text-slate-500">
                    Confirm that the refund has been paid back to the patient.
                    This creates the refund payment entry and updates the
                    invoice balance.
                  </p>
                </div>
              </div>

              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                <label className="text-sm font-semibold text-slate-700">
                  Reference number

                  <input
                    maxLength={120}
                    value={referenceNumber}
                    onChange={(e) => setReferenceNumber(e.target.value)}
                    placeholder="Enter transaction reference"
                    className="mt-2 h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-normal outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10"
                  />
                </label>

                <label className="text-sm font-semibold text-slate-700">
                  Notes

                  <input
                    maxLength={1000}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Add completion notes"
                    className="mt-2 h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-normal outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10"
                  />
                </label>
              </div>

              <div className="mt-6 flex flex-col justify-between gap-4 border-t border-slate-100 pt-5 sm:flex-row sm:items-center">
                <p className="text-xs text-slate-500">
                  Refund amount:{" "}
                  <span className="font-bold text-emerald-700">
                    {money(record.amount)}
                  </span>
                </p>

                <button
                  type="submit"
                  disabled={busy}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {busy ? (
                    <Loader2 size={17} className="animate-spin" />
                  ) : (
                    <CheckCircle2 size={17} />
                  )}

                  {busy ? "Completing..." : "Complete refund"}
                </button>
              </div>
            </form>
          )}

          {/* Print footer */}
          <div className="hidden print:block">
            <p className="border-t border-slate-200 pt-4 text-xs text-slate-500">
              PharmaOS · Refund management
            </p>
          </div>
        </div>
      )}

      <style jsx global>{`
        @media print {
          body {
            background: white !important;
          }

          nav,
          aside,
          header,
          button,
          a[href="/dashboard/refunds"] {
            display: none !important;
          }

          .print\\:block {
            display: block !important;
          }

          main {
            padding: 0 !important;
          }
        }
      `}</style>
    </RefundShell>
  );
}
