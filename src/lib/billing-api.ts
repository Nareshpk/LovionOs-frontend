import { API_URL } from "@/lib/api";

const TOKEN_KEY = "pharmaos_token";

const BASE_URL = `${API_URL.replace(/\/+$/, "")}/hospital/billing`;

// ========================================
// TYPES
// ========================================

export type BillingItemType =
  | "consultation"
  | "procedure"
  | "lab"
  | "radiology"
  | "medicine"
  | "room"
  | "other";

export type BillingStatus = "draft" | "issued" | "cancelled";

export type PaymentStatus = "unpaid" | "partially_paid" | "paid" | "refunded";

// ========================================
// PATIENT TYPES
// ========================================

export interface PatientReference {
  _id: string;
  name?: string;
  firstName?: string;
  lastName?: string;
  uhid?: string;
  phone?: string;
}

export interface PatientOption extends PatientReference {
  email?: string;
}

// ========================================
// DOCTOR TYPES
// ========================================

export interface DoctorOption {
  _id: string;
  firstName?: string;
  lastName?: string;
  name?: string;
  fullName?: string;
  specialization?: string;
}

// ========================================
// BILLING ITEM
// ========================================

export interface BillingItem {
  _id?: string;
  itemType: BillingItemType;
  description: string;
  serviceCode?: string;
  quantity: number;
  unitPrice: number;
  discountAmount: number;
  taxPercent: number;
  taxableAmount?: number;
  taxAmount?: number;
  totalAmount?: number;
}

// ========================================
// BILLING RECORD
// ========================================

export interface BillingRecord {
  _id: string;
  invoiceNumber: string;
  invoiceDate: string;
  dueDate?: string;

  status: BillingStatus;
  paymentStatus: PaymentStatus;

  patientId: string | PatientReference;

  doctorId?: string;

  patientSnapshot?: {
    uhid?: string;
    name?: string;
    phone?: string;
  };

  items: BillingItem[];

  subTotal: number;
  discountAmount: number;
  taxAmount: number;
  totalAmount: number;
  amountPaid: number;
  balanceDue: number;

  currency?: string;
  notes?: string;
  termsAndConditions?: string;

  createdAt?: string;
  updatedAt?: string;
}

// ========================================
// BILLING SUMMARY
// ========================================

export interface BillingSummary {
  totalInvoices: number;
  issuedInvoices: number;
  draftInvoices: number;
  cancelledInvoices: number;

  billedAmount: number;
  collectedAmount: number;
  outstandingAmount: number;

  unpaidCount: number;
  partiallyPaidCount: number;
  paidCount: number;
}

// ========================================
// PAGINATION
// ========================================

export interface PaginatedBillings {
  data: BillingRecord[];

  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

// ========================================
// API RESPONSE
// ========================================

interface ApiResponse<T> {
  success?: boolean;
  message?: string;
  data?: T;
  error?: string;
}

interface BillingListResponse {
  success?: boolean;
  data?: BillingRecord[];
  pagination?: PaginatedBillings["pagination"];
}

// ========================================
// AUTH TOKEN
// ========================================

function getToken(): string {
  if (typeof window === "undefined") {
    return "";
  }

  return localStorage.getItem(TOKEN_KEY) || "";
}

// ========================================
// COMMON API REQUEST
// ========================================

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const authToken = getToken();

  const headers = new Headers(init.headers);

  headers.set("Content-Type", "application/json");

  if (authToken) {
    headers.set("Authorization", `Bearer ${authToken}`);
  }

  const response = await fetch(`${BASE_URL}${path}`, {
    ...init,
    headers,
    cache: "no-store",
  });

  const payload: ApiResponse<T> | null = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(payload?.message || payload?.error || `Request failed (${response.status})`);
  }

  if (!payload) {
    throw new Error("Invalid server response.");
  }

  if (payload.success === false) {
    throw new Error(payload.message || "Something went wrong.");
  }

  return payload as ApiResponse<T> & T;
}

// ========================================
// BILLING SUMMARY
// ========================================

export async function getBillingSummary(): Promise<BillingSummary> {
  const response = await request<{
    success?: boolean;
    data: BillingSummary;
  }>("/summary");

  if (!response.data) {
    throw new Error("Billing summary not found.");
  }

  return response.data;
}

// ========================================
// GET BILLINGS
// ========================================

export async function getBillings(
  params: Record<string, string | number | undefined> = {},
): Promise<PaginatedBillings> {
  const searchParams = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== "") {
      searchParams.set(key, String(value));
    }
  });

  const query = searchParams.toString();
  const path = query ? `?${query}` : "";

  const response = await request<BillingListResponse>(path);

  return {
    data: Array.isArray(response.data) ? response.data : [],

    pagination: response.pagination || {
      page: 1,
      limit: 10,
      total: 0,
      totalPages: 1,
    },
  };
}

// ========================================
// GET SINGLE BILLING
// ========================================

export async function getBilling(id: string): Promise<BillingRecord> {
  const response = await request<{
    success?: boolean;
    data: BillingRecord;
  }>(`/${encodeURIComponent(id)}`);

  if (!response.data) {
    throw new Error("Billing record not found.");
  }

  return response.data;
}

// ========================================
// CREATE BILLING INPUT
// ========================================

export interface CreateBillingInput {
  patientId: string;
  doctorId?: string;

  invoiceDate?: string;
  dueDate?: string;

  status?: "draft" | "issued";
  currency?: string;

  items: Array<{
    itemType: BillingItemType;
    description: string;
    serviceCode?: string;

    quantity: number;
    unitPrice: number;
    discountAmount: number;
    taxPercent: number;
  }>;

  notes?: string;
  termsAndConditions?: string;
}

// ========================================
// CREATE BILLING
// ========================================

export async function createBilling(input: CreateBillingInput): Promise<BillingRecord> {
  const response = await request<{
    success?: boolean;
    data: BillingRecord;
  }>("", {
    method: "POST",
    body: JSON.stringify(input),
  });

  if (!response.data) {
    throw new Error("Invoice creation failed.");
  }

  return response.data;
}

// ========================================
// UPDATE BILLING
// ========================================

export async function updateBilling(
  id: string,
  input: Record<string, unknown>,
): Promise<BillingRecord> {
  const response = await request<{
    success?: boolean;
    data: BillingRecord;
  }>(`/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });

  if (!response.data) {
    throw new Error("Invoice update failed.");
  }

  return response.data;
}

// ========================================
// UPDATE BILLING STATUS
// ========================================

export async function updateBillingStatus(
  id: string,
  status: BillingStatus,
): Promise<BillingRecord> {
  const response = await request<{
    success?: boolean;
    data: BillingRecord;
  }>(`/${encodeURIComponent(id)}/status`, {
    method: "PATCH",
    body: JSON.stringify({ status }),
  });

  if (!response.data) {
    throw new Error("Invoice status update failed.");
  }

  return response.data;
}

// ========================================
// DELETE BILLING
// ========================================

export async function deleteBilling(id: string): Promise<{ success: boolean; message: string }> {
  return request<{
    success: boolean;
    message: string;
  }>(`/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}

// ========================================
// RESPONSE ARRAY NORMALIZER
// ========================================

function extractArray<T>(payload: unknown, key: string): T[] {
  const data = payload as Record<string, unknown> | null;

  if (!data) {
    return [];
  }

  const candidates: unknown[] = [
    data[key],
    (data.data as Record<string, unknown> | undefined)?.[key],
    (data.data as Record<string, unknown> | undefined)?.data,
    data.data,
    data.items,
  ];

  for (const candidate of candidates) {
    if (Array.isArray(candidate)) {
      return candidate as T[];
    }
  }

  return [];
}

// ========================================
// GET PATIENTS
// ========================================

export async function getPatients(): Promise<PatientOption[]> {
  const authToken = getToken();

  const response = await fetch(
    `${API_URL.replace(/\/+$/, "")}/hospital/patients?page=1&limit=100`,
    {
      method: "GET",

      headers: authToken
        ? {
            Authorization: `Bearer ${authToken}`,
          }
        : {},

      cache: "no-store",
    },
  );

  const payload: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    const errorPayload = payload as ApiResponse<unknown> | null;

    throw new Error(errorPayload?.message || "Unable to load patients.");
  }

  return extractArray<PatientOption>(payload, "patients");
}

// ========================================
// GET DOCTORS
// ========================================

export async function getDoctors(): Promise<DoctorOption[]> {
  const authToken = getToken();

  const response = await fetch(`${API_URL.replace(/\/+$/, "")}/hospital/doctors?page=1&limit=100`, {
    method: "GET",

    headers: authToken
      ? {
          Authorization: `Bearer ${authToken}`,
        }
      : {},

    cache: "no-store",
  });

  const payload: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    const errorPayload = payload as ApiResponse<unknown> | null;

    throw new Error(errorPayload?.message || "Unable to load doctors.");
  }

  return extractArray<DoctorOption>(payload, "doctors");
}

// ========================================
// FORMAT CURRENCY
// ========================================

export const formatCurrency = (value: number, currency = "INR"): string => {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(Number(value || 0));
};

// ========================================
// PATIENT NAME
// ========================================

export const patientName = (
  patient?: PatientOption | PatientReference | string,
  snapshot?: BillingRecord["patientSnapshot"],
): string => {
  if (snapshot?.name) {
    return snapshot.name;
  }

  if (!patient || typeof patient === "string") {
    return "Patient";
  }

  return (
    patient.name || [patient.firstName, patient.lastName].filter(Boolean).join(" ") || "Patient"
  );
};

// ========================================
// DOCTOR NAME
// ========================================

export const doctorName = (doctor?: DoctorOption): string => {
  if (!doctor) {
    return "";
  }

  return (
    doctor.fullName || doctor.name || [doctor.firstName, doctor.lastName].filter(Boolean).join(" ")
  );
};
