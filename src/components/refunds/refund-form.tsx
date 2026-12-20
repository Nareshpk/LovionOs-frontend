
"use client";

import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Info,
  Loader2,
  RotateCcw,
  Wallet,
  CreditCard,
  UserRound,
  FileText,
  CalendarDays,
} from "lucide-react";

import RefundShell from "./refund-shell";

import {
  createRefund,
  getCompletedCollectionPayments,
  invoiceLabel,
  methodLabel,
  money,
  patientLabel,
  type RefundMethod,
} from "@/lib/refund-api";

import type { PaymentRecord } from "@/lib/payments-api";

const methods: RefundMethod[] = [
  "cash",
  "upi",
  "card",
  "net_banking",
  "cheque",
  "insurance",
  "other",
];

export default function RefundForm() {
  const router = useRouter();

  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [paymentId, setPaymentId] = useState("");
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState<RefundMethod>("cash");
  const [reason, setReason] = useState("");
  const [referenceNumber, setReferenceNumber] = useState("");
  const [notes, setNotes] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Load completed collection payments
  useEffect(() => {
    let active = true;

    (async () => {
      setLoading(true);

      try {
        const rows = await getCompletedCollectionPayments();

        if (active) {
          setPayments(rows);
        }
      } catch (e) {
        if (active) {
          setError(
            e instanceof Error
              ? e.message
              : "Unable to load payments."
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    })();

    return () => {
      active = false;
    };
  }, []);

  // Selected payment
  const selected = useMemo(
    () => payments.find((p) => p._id === paymentId) || null,
    [payments, paymentId]
  );

  useEffect(() => {
    if (selected) {
      setMethod(selected.method);
      setAmount("");
    } else {
      setAmount("");
    }
  }, [selected]);

  // Submit refund request
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (!selected) {
      setError("Please select a completed collection payment.");
      return;
    }

    if (!reason.trim()) {
      setError("Please enter a refund reason.");
      return;
    }

    const numeric = Number(amount);

    if (!Number.isFinite(numeric) || numeric <= 0) {
      setError("Enter a valid refund amount.");
      return;
    }

    if (numeric > Number(selected.amount)) {
      setError(
        `Refund amount cannot exceed the original payment amount (${money(
          selected.amount
        )}).`
      );
      return;
    }

    setSaving(true);

    try {
      const refund = await createRefund({
        paymentId: selected._id,
        amount: numeric,
        reason: reason.trim(),
        method,
        referenceNumber: referenceNumber.trim() || undefined,
        notes: notes.trim() || undefined,
      });

      setSuccess(
        `Refund request ${refund.refundNumber} created successfully.`
      );

      router.push(`/dashboard/refunds/${refund._id}`);
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "Unable to create refund request."
      );
    } finally {
      setSaving(false);
    }
  }

  const inputClass =
    "mt-1.5 h-12 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-normal text-slate-700 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-50 disabled:cursor-not-allowed disabled:bg-slate-50";

  const textareaClass =
    "mt-1.5 w-full rounded-xl border border-slate-200 bg-white p-3 text-sm font-normal text-slate-700 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-50";

  return (
    <RefundShell
      title="Create refund request"
      description="Select a completed payment and submit a refund for approval."
    >
      <div className="mx-auto max-w-6xl space-y-6">

        {/* Back Navigation */}
        <Link
          href="/dashboard/refunds"
          className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 transition hover:text-emerald-700"
        >
          <ArrowLeft size={16} />
          Back to refunds
        </Link>

        {/* Error Message */}
        {error && (
          <div className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
            <AlertCircle size={18} className="mt-0.5 shrink-0" />
            <p>{error}</p>
          </div>
        )}

        {/* Success Message */}
        {success && (
          <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">
            <CheckCircle2 size={18} className="mt-0.5 shrink-0" />
            <p>{success}</p>
          </div>
        )}

        <form
          onSubmit={submit}
          className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_340px]"
        >

          {/* Main Form */}
          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

            {/* Form Header */}
            <div className="flex items-center gap-3 border-b border-slate-100 px-5 py-5 sm:px-6">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                <RotateCcw size={20} />
              </div>

              <div>
                <h2 className="font-bold text-slate-900">
                  Refund information
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  Only completed collection payments are eligible.
                </p>
              </div>
            </div>

            {/* Form Fields */}
            <div className="space-y-5 p-5 sm:p-6">

              {/* Original Payment */}
              <div>
                <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                  Original payment
                  <span className="ml-1 text-rose-500">*</span>
                </label>

                <select
                  required
                  value={paymentId}
                  onChange={(e) => setPaymentId(e.target.value)}
                  disabled={loading}
                  className={inputClass}
                >
                  <option value="">
                    {loading
                      ? "Loading payments..."
                      : "Select payment receipt"}
                  </option>

                  {payments.map((p) => (
                    <option key={p._id} value={p._id}>
                      {p.receiptNumber} · {money(p.amount)} ·{" "}
                      {invoiceLabel(p.billingId)}
                    </option>
                  ))}
                </select>

                {!loading && payments.length === 0 && (
                  <div className="mt-3 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
                    <Info size={17} className="mt-0.5 shrink-0" />
                    <p>
                      No completed collection payments are available
                      for refund.
                    </p>
                  </div>
                )}
              </div>

              {/* Amount and Method */}
              <div className="grid gap-5 sm:grid-cols-2">

                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                    Refund amount (₹)
                    <span className="ml-1 text-rose-500">*</span>
                  </label>

                  <input
                    required
                    type="number"
                    min="0.01"
                    step="0.01"
                    max={selected?.amount}
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="0.00"
                    className={inputClass}
                  />

                  {selected && (
                    <p className="mt-1.5 text-xs text-slate-400">
                      Maximum refundable amount:{" "}
                      <span className="font-semibold text-slate-600">
                        {money(selected.amount)}
                      </span>
                    </p>
                  )}
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                    Refund method
                    <span className="ml-1 text-rose-500">*</span>
                  </label>

                  <select
                    value={method}
                    onChange={(e) =>
                      setMethod(e.target.value as RefundMethod)
                    }
                    className={inputClass}
                  >
                    {methods.map((m) => (
                      <option key={m} value={m}>
                        {methodLabel(m)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Reason */}
              <div>
                <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                  Refund reason
                  <span className="ml-1 text-rose-500">*</span>
                </label>

                <textarea
                  required
                  rows={4}
                  maxLength={500}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Explain why this refund is requested..."
                  className={textareaClass}
                />

                <p className="mt-1 text-right text-xs text-slate-400">
                  {reason.length}/500 characters
                </p>
              </div>

              {/* Reference and Notes */}
              <div className="grid gap-5 sm:grid-cols-2">

                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                    Reference number
                  </label>

                  <input
                    maxLength={120}
                    value={referenceNumber}
                    onChange={(e) => setReferenceNumber(e.target.value)}
                    placeholder="Optional transaction reference"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                    Additional notes
                  </label>

                  <input
                    maxLength={1000}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Additional notes"
                    className={inputClass}
                  />
                </div>
              </div>
            </div>

            {/* Footer Actions */}
            <div className="flex flex-wrap justify-end gap-3 border-t border-slate-100 bg-slate-50/60 px-5 py-4 sm:px-6">

              <Link
                href="/dashboard/refunds"
                className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-100"
              >
                Cancel
              </Link>

              <button
                type="submit"
                disabled={saving || loading || !payments.length}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 focus:outline-none focus:ring-4 focus:ring-emerald-100 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {saving ? (
                  <Loader2 size={17} className="animate-spin" />
                ) : (
                  <RotateCcw size={17} />
                )}

                {saving ? "Submitting..." : "Submit refund request"}
              </button>
            </div>
          </section>

          {/* Right Sidebar */}
          <aside className="space-y-5">

            {/* Payment Summary */}
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

              <div className="flex items-center gap-3 border-b border-slate-100 px-5 py-4">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                  <Wallet size={18} />
                </div>

                <h3 className="font-bold text-slate-900">
                  Payment summary
                </h3>
              </div>

              <div className="p-5">
                {selected ? (
                  <div className="space-y-4">

                    <div className="flex items-start gap-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-50 text-slate-500">
                        <CreditCard size={17} />
                      </div>

                      <div className="min-w-0">
                        <p className="text-xs text-slate-400">
                          Receipt number
                        </p>
                        <p className="break-all text-sm font-semibold text-slate-800">
                          {selected.receiptNumber}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-50 text-slate-500">
                        <UserRound size={17} />
                      </div>

                      <div className="min-w-0">
                        <p className="text-xs text-slate-400">
                          Patient
                        </p>
                        <p className="text-sm font-semibold text-slate-800">
                          {patientLabel(selected.patientId)}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-50 text-slate-500">
                        <FileText size={17} />
                      </div>

                      <div className="min-w-0">
                        <p className="text-xs text-slate-400">
                          Invoice
                        </p>
                        <p className="text-sm font-semibold text-slate-800">
                          {invoiceLabel(selected.billingId)}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-50 text-slate-500">
                        <CalendarDays size={17} />
                      </div>

                      <div className="min-w-0">
                        <p className="text-xs text-slate-400">
                          Payment date
                        </p>
                        <p className="text-sm font-semibold text-slate-800">
                          {new Date(selected.receivedAt).toLocaleString(
                            "en-IN"
                          )}
                        </p>
                      </div>
                    </div>

                    <div className="space-y-3 border-t border-slate-100 pt-4">

                      <div className="flex items-center justify-between gap-3 text-sm">
                        <span className="text-slate-500">
                          Original amount
                        </span>

                        <b className="text-slate-900">
                          {money(selected.amount)}
                        </b>
                      </div>

                      <div className="flex items-center justify-between gap-3 text-sm">
                        <span className="text-slate-500">
                          Refund requested
                        </span>

                        <b className="text-emerald-700">
                          {money(Number(amount) || 0)}
                        </b>
                      </div>

                      <div className="rounded-xl bg-emerald-50 p-3">
                        <p className="text-xs font-medium text-emerald-700">
                          Refund request amount
                        </p>

                        <p className="mt-1 text-xl font-bold text-emerald-800">
                          {money(Number(amount) || 0)}
                        </p>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="py-6 text-center">
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-slate-50 text-slate-400">
                      <Wallet size={22} />
                    </div>

                    <p className="mt-3 text-sm font-semibold text-slate-700">
                      No payment selected
                    </p>

                    <p className="mt-1 text-xs leading-5 text-slate-400">
                      Choose an original payment to view its details.
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Approval Workflow */}
            <div className="rounded-2xl border border-emerald-100 bg-emerald-50/70 p-5">

              <div className="flex items-center gap-2 text-emerald-800">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-emerald-600">
                  <Info size={18} />
                </div>

                <h3 className="font-bold">
                  Approval workflow
                </h3>
              </div>

              <p className="mt-3 text-sm leading-6 text-emerald-700">
                Submitting creates a pending request. An authorized user
                must approve it before the refund can be completed. The
                invoice balance is updated only when completion succeeds.
              </p>

              <div className="mt-4 flex items-center gap-2 border-t border-emerald-200/70 pt-3 text-xs font-semibold text-emerald-700">
                <CheckCircle2 size={15} />
                Approval required before processing
              </div>
            </div>
          </aside>
        </form>
      </div>
    </RefundShell>
  );
}
