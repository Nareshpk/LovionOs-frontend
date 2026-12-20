import { API_URL } from "@/lib/api";
import type { PaymentMethod, PaymentRecord } from "@/lib/payments-api";

const TOKEN_KEY = "pharmaos_token";
const BASE_URL = `${API_URL.replace(/\/+$/, "")}/hospital/refunds`;

export type RefundStatus = "pending" | "approved" | "rejected" | "completed" | "cancelled";
export type RefundMethod = PaymentMethod;

export interface BillingRef {
  _id: string;
  invoiceNumber?: string;
  invoiceDate?: string;
  totalAmount?: number;
  amountPaid?: number;
  balanceDue?: number;
  paymentStatus?: string;
}

export interface PaymentRef {
  _id: string;
  receiptNumber?: string;
  amount?: number;
  method?: RefundMethod;
  receivedAt?: string;
}

export interface RefundRecord {
  _id: string;
  hospitalId: string;
  billingId: string | BillingRef;
  patientId: string | { _id: string; firstName?: string; lastName?: string; name?: string; uhid?: string };
  originalPaymentId: string | PaymentRef;
  paymentRefundId?: string | PaymentRef;
  refundNumber: string;
  amount: number;
  method: RefundMethod;
  status: RefundStatus;
  reason: string;
  referenceNumber?: string;
  notes?: string;
  rejectionReason?: string;
  requestedAt: string;
  approvedAt?: string;
  rejectedAt?: string;
  completedAt?: string;
  cancelledAt?: string;
  createdAt?: string;
  updatedAt?: string;
  requestedBy?: string;
  approvedBy?: string;
  processedBy?: string;
}

export interface RefundSummary {
  totalRequests: number;
  totalRequestedAmount: number;
  pendingCount: number;
  approvedCount: number;
  completedCount: number;
  rejectedCount: number;
  cancelledCount: number;
  completedAmount: number;
  pendingAmount: number;
  approvedAmount: number;
  byStatus?: Array<{ _id: RefundStatus; count: number; amount: number }>;
}

export interface PaginatedRefunds {
  data: RefundRecord[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
}

export interface CreateRefundInput {
  paymentId: string;
  amount: number;
  reason: string;
  method?: RefundMethod;
  referenceNumber?: string;
  notes?: string;
}

interface ApiEnvelope<T> {
  success?: boolean;
  message?: string;
  error?: string;
  data?: T;
}

function getToken() {
  return typeof window === "undefined" ? "" : localStorage.getItem(TOKEN_KEY) || "";
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  headers.set("Content-Type", "application/json");
  const token = getToken();
  if (token) headers.set("Authorization", `Bearer ${token}`);

  const response = await fetch(`${BASE_URL}${path}`, {
    ...init,
    headers,
    cache: "no-store",
  });
  const payload = await response.json().catch(() => null);
  if (!response.ok || payload?.success === false) {
    throw new Error(payload?.message || payload?.error || `Request failed (${response.status})`);
  }
  if (!payload) throw new Error("Invalid server response.");
  return payload as T;
}

export async function getRefundSummary(params: { fromDate?: string; toDate?: string } = {}) {
  const query = new URLSearchParams();
  if (params.fromDate) query.set("fromDate", params.fromDate);
  if (params.toDate) query.set("toDate", params.toDate);
  const suffix = query.toString() ? `?${query.toString()}` : "";
  const result = await request<ApiEnvelope<RefundSummary>>(`/summary${suffix}`);
  if (!result.data) throw new Error("Refund summary not found.");
  return result.data;
}

export async function getRefunds(params: Record<string, string | number | undefined> = {}): Promise<PaginatedRefunds> {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== "") query.set(key, String(value));
  });
  const suffix = query.toString() ? `?${query.toString()}` : "";
  const result = await request<{ success: boolean; data: RefundRecord[]; pagination: PaginatedRefunds["pagination"] }>(suffix);
  return {
    data: Array.isArray(result.data) ? result.data : [],
    pagination: result.pagination || { page: 1, limit: 10, total: 0, totalPages: 1 },
  };
}

export async function getRefund(id: string): Promise<RefundRecord> {
  const result = await request<ApiEnvelope<RefundRecord>>(`/${encodeURIComponent(id)}`);
  if (!result.data) throw new Error("Refund request not found.");
  return result.data;
}

export async function createRefund(input: CreateRefundInput): Promise<RefundRecord> {
  const result = await request<ApiEnvelope<RefundRecord>>("", {
    method: "POST",
    body: JSON.stringify(input),
  });
  if (!result.data) throw new Error("Refund request creation failed.");
  return result.data;
}

export async function approveRefund(id: string): Promise<RefundRecord> {
  const result = await request<ApiEnvelope<RefundRecord>>(`/${encodeURIComponent(id)}/approve`, { method: "PATCH" });
  if (!result.data) throw new Error("Unable to approve refund.");
  return result.data;
}

export async function rejectRefund(id: string, reason: string): Promise<RefundRecord> {
  const result = await request<ApiEnvelope<RefundRecord>>(`/${encodeURIComponent(id)}/reject`, {
    method: "PATCH",
    body: JSON.stringify({ reason }),
  });
  if (!result.data) throw new Error("Unable to reject refund.");
  return result.data;
}

export async function completeRefund(id: string, input: { referenceNumber?: string; notes?: string } = {}): Promise<RefundRecord> {
  const result = await request<ApiEnvelope<RefundRecord>>(`/${encodeURIComponent(id)}/complete`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });
  if (!result.data) throw new Error("Unable to complete refund.");
  return result.data;
}

export async function cancelRefund(id: string): Promise<RefundRecord> {
  const result = await request<ApiEnvelope<RefundRecord>>(`/${encodeURIComponent(id)}/cancel`, { method: "PATCH" });
  if (!result.data) throw new Error("Unable to cancel refund.");
  return result.data;
}

// Refund requests must be created against a completed collection payment.
export async function getCompletedCollectionPayments(): Promise<PaymentRecord[]> {
  const token = getToken();
  const query = new URLSearchParams({ page: "1", limit: "100", paymentType: "collection" });
  const response = await fetch(`${API_URL.replace(/\/+$/, "")}/hospital/payments?${query.toString()}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    cache: "no-store",
  });
  const payload = await response.json().catch(() => null);
  if (!response.ok || payload?.success === false) {
    throw new Error(payload?.message || "Unable to load completed payments.");
  }
  const rows = payload?.data;
  return Array.isArray(rows) ? rows.filter((p: PaymentRecord) => p.paymentType === "collection" && p.status === "completed") : [];
}

export const money = (value: number) => new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 2,
}).format(Number(value || 0));

export const methodLabel = (method?: RefundMethod) => ({
  cash: "Cash", upi: "UPI", card: "Card", net_banking: "Net banking",
  cheque: "Cheque", insurance: "Insurance", other: "Other",
}[method || "other"]);

export const statusLabel = (status: RefundStatus) => status.replaceAll("_", " ").replace(/\b\w/g, (letter) => letter.toUpperCase());

export const statusClass = (status: RefundStatus) => ({
  pending: "bg-amber-50 text-amber-700 ring-amber-200",
  approved: "bg-blue-50 text-blue-700 ring-blue-200",
  rejected: "bg-rose-50 text-rose-700 ring-rose-200",
  completed: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  cancelled: "bg-slate-100 text-slate-600 ring-slate-200",
}[status]);

export const invoiceLabel = (billing?: string | BillingRef) =>
  typeof billing === "string" ? billing : billing?.invoiceNumber || "Invoice";

export const paymentLabel = (payment?: string | PaymentRef) =>
  typeof payment === "string" ? payment : payment?.receiptNumber || "Payment";

export const patientLabel = (patient?: RefundRecord["patientId"]) => {
  if (!patient) return "Patient";
  if (typeof patient === "string") return `Patient · ${patient.slice(-6)}`;
  return patient.name || [patient.firstName, patient.lastName].filter(Boolean).join(" ") || patient.uhid || "Patient";
};
