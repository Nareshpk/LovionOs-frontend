import { API_URL } from "@/lib/api";

const TOKEN_KEY = "pharmaos_token";
export type PaymentMethod = "cash" | "upi" | "card" | "net_banking" | "cheque" | "insurance" | "other";
export type PaymentType = "collection" | "refund";
export interface PatientRef { _id: string; firstName?: string; lastName?: string; name?: string; uhid?: string; phone?: string; }
export interface BillingRef { _id: string; invoiceNumber?: string; invoiceDate?: string; totalAmount?: number; amountPaid?: number; balanceDue?: number; paymentStatus?: string; status?: string; }
export interface PaymentRecord {
  _id: string; billingId: string | BillingRef; patientId: string | PatientRef; receiptNumber: string;
  paymentType: PaymentType; status: "completed" | "voided"; amount: number; method: PaymentMethod;
  referenceNumber?: string; receivedAt: string; notes?: string;
  originalPaymentId?: string | { _id?: string; receiptNumber?: string; amount?: number; method?: PaymentMethod; receivedAt?: string };
  createdAt?: string;
}
export interface PaymentSummary {
  collectionAmount: number; refundAmount: number; netCollection: number; collectionCount: number; refundCount: number;
  todayCollection: number; todayRefunds: number; todayNetCollection: number;
  byMethod: Array<{ _id: PaymentMethod; amount: number; count: number }>;
}
export interface InvoiceOption {
  _id: string; invoiceNumber: string; invoiceDate?: string; status?: string; paymentStatus?: string;
  patientId?: string | PatientRef; patientSnapshot?: { name?: string; uhid?: string; phone?: string };
  totalAmount: number; amountPaid: number; balanceDue: number;
}
export interface PaginatedPayments { data: PaymentRecord[]; pagination: { page: number; limit: number; total: number; totalPages: number }; }

function getToken() { return typeof window === "undefined" ? "" : localStorage.getItem(TOKEN_KEY) || ""; }
const base = `${API_URL.replace(/\/+$/, "")}/hospital/payments`;
async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  headers.set("Content-Type", "application/json");
  const auth = getToken(); if (auth) headers.set("Authorization", `Bearer ${auth}`);
  const response = await fetch(`${base}${path}`, { ...init, headers, cache: "no-store" });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok || payload?.success === false) throw new Error(payload?.message || payload?.error || `Request failed (${response.status})`);
  return payload as T;
}
export async function getPaymentSummary(params: { fromDate?: string; toDate?: string } = {}) {
  const q = new URLSearchParams(); if (params.fromDate) q.set("fromDate", params.fromDate); if (params.toDate) q.set("toDate", params.toDate);
  const result = await request<{ success: boolean; data: PaymentSummary }>(`/summary${q.toString() ? `?${q.toString()}` : ""}`); return result.data;
}
export async function getPayments(params: Record<string, string | number | undefined> = {}) {
  const q = new URLSearchParams(); Object.entries(params).forEach(([k,v]) => { if (v !== undefined && v !== "") q.set(k, String(v)); });
  return request<PaginatedPayments & { success: boolean }>(q.toString() ? `?${q.toString()}` : "");
}
export async function getPayment(id: string) { return (await request<{ success: boolean; data: PaymentRecord }>(`/${id}`)).data; }
export async function getInvoicePayments(invoiceId: string) { return (await request<{ success: boolean; data: { billing: InvoiceOption; payments: PaymentRecord[] } }>(`/invoice/${invoiceId}`)).data; }
export async function collectPayment(input: { billingId: string; amount: number; method: PaymentMethod; referenceNumber?: string; receivedAt?: string; notes?: string }) {
  return (await request<{ success: boolean; data: PaymentRecord }>("", { method: "POST", body: JSON.stringify(input) })).data;
}
export async function refundPayment(id: string, input: { amount: number; method?: PaymentMethod; referenceNumber?: string; receivedAt?: string; notes?: string }) {
  return (await request<{ success: boolean; data: PaymentRecord }>(`/${id}/refund`, { method: "POST", body: JSON.stringify(input) })).data;
}
export async function getIssuedInvoices(): Promise<InvoiceOption[]> {
  const token = getToken();
  const response = await fetch(`${API_URL.replace(/\/+$/, "")}/hospital/billing?page=1&limit=100&status=issued`, { headers: token ? { Authorization: `Bearer ${token}` } : {}, cache: "no-store" });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload?.message || "Unable to load invoices.");
  const rows = payload?.data?.data || payload?.data || payload?.items || [];
  return Array.isArray(rows) ? rows.filter((x: InvoiceOption) => x.status === "issued" && Number(x.balanceDue) > 0) : [];
}
export const money = (n: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 }).format(Number(n || 0));
export const patientLabel = (p?: string | PatientRef, snapshot?: InvoiceOption["patientSnapshot"]) => {
  if (snapshot?.name) return snapshot.name;
  if (!p || typeof p === "string") return "Patient";
  return p.name || [p.firstName, p.lastName].filter(Boolean).join(" ") || "Patient";
};
export const invoiceLabel = (b?: string | BillingRef) => typeof b === "string" ? b : b?.invoiceNumber || "Invoice";
export const methodLabel = (m: PaymentMethod) => ({ cash: "Cash", upi: "UPI", card: "Card", net_banking: "Net banking", cheque: "Cheque", insurance: "Insurance", other: "Other" }[m]);
