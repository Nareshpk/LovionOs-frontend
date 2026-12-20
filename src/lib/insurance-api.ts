import { API_URL } from "@/lib/api";

const BASE_URL = `${API_URL.replace(/\/+$/, "")}/hospital/insurance`;
const TOKEN_KEY = "pharmaos_token";

export type InsuranceProviderStatus = "active" | "inactive";
export type PolicyStatus = "active" | "expired" | "cancelled";
export type ClaimStatus =
  | "draft"
  | "submitted"
  | "under_review"
  | "approved"
  | "partially_approved"
  | "rejected"
  | "settled"
  | "cancelled";

export interface PatientOption {
  _id: string;
  name?: string;
  firstName?: string;
  lastName?: string;
  uhid?: string;
  phone?: string;
}

export interface InsuranceProvider {
  _id: string;
  name: string;
  code?: string;
  contactPerson?: string;
  email?: string;
  phone?: string;
  address?: string;
  website?: string;
  notes?: string;
  status: InsuranceProviderStatus;
  createdAt?: string;
}

export interface PatientPolicy {
  _id: string;
  patientId: string | PatientOption;
  providerId: string | InsuranceProvider;
  policyNumber: string;
  memberId?: string;
  groupNumber?: string;
  planName?: string;
  policyHolderName: string;
  relationshipToPatient?: "self" | "spouse" | "child" | "parent" | "other";
  coverageAmount: number;
  deductibleAmount?: number;
  copayAmount?: number;
  validFrom: string;
  validTo: string;
  status: PolicyStatus;
  notes?: string;
  createdAt?: string;
}

export interface InsuranceClaim {
  _id: string;
  claimNumber: string;
  patientId: string | PatientOption;
  policyId: string | (Pick<PatientPolicy, "_id" | "policyNumber" | "planName" | "coverageAmount">);
  providerId: string | InsuranceProvider;
  invoiceId?: string;
  invoiceNumber?: string;
  claimType: "cashless" | "reimbursement";
  diagnosis?: string;
  treatmentDetails?: string;
  claimedAmount: number;
  approvedAmount: number;
  settledAmount: number;
  status: ClaimStatus;
  submittedAt?: string;
  reviewedAt?: string;
  settledAt?: string;
  rejectionReason?: string;
  insurerReference?: string;
  notes?: string;
  createdAt?: string;
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  pages: number;
}

export interface ListResult<T> {
  data: T[];
  pagination: Pagination;
}

export interface InsuranceSummary {
  activeProviders: number;
  activePolicies: number;
  totalClaims: number;
  totalClaimed: number;
  totalApproved: number;
  totalSettled: number;
  claimsByStatus: Record<string, number>;
}

type ApiEnvelope<T> = {
  success?: boolean;
  message?: string;
  data?: T;
  pagination?: Pagination;
  providers?: T;
  policies?: T;
  claims?: T;
  patients?: T;
  [key: string]: unknown;
};

function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(TOKEN_KEY);
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers = new Headers(init.headers);
  if (init.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  if (token) headers.set("Authorization", `Bearer ${token}`);

  const response = await fetch(`${BASE_URL}${path}`, {
    ...init,
    headers,
    cache: "no-store",
  });

  const text = await response.text();
  let payload: ApiEnvelope<T> | T | null = null;
  if (text) {
    try {
      payload = JSON.parse(text) as ApiEnvelope<T> | T;
    } catch {
      throw new Error(`Server returned an invalid response (${response.status})`);
    }
  }

  if (!response.ok) {
    const message =
      payload && typeof payload === "object" && "message" in payload
        ? String((payload as ApiEnvelope<T>).message)
        : `Request failed (${response.status})`;
    throw new Error(message);
  }
  return payload as T;
}

function unwrapList<T>(
  payload: unknown,
  possibleKeys: string[]
): ListResult<T> {
  if (Array.isArray(payload)) {
    return {
      data: payload as T[],
      pagination: { page: 1, limit: payload.length, total: payload.length, pages: 1 },
    };
  }
  const object = (payload ?? {}) as Record<string, unknown>;
  const nested = (object.data ?? object) as Record<string, unknown> | T[];
  if (Array.isArray(nested)) {
    return {
      data: nested as T[],
      pagination: (object.pagination as Pagination) ?? {
        page: 1, limit: nested.length, total: nested.length, pages: 1,
      },
    };
  }
  const nestedObject = nested as Record<string, unknown>;
  for (const key of possibleKeys) {
    const value = nestedObject[key] ?? object[key];
    if (Array.isArray(value)) {
      return {
        data: value as T[],
        pagination: (nestedObject.pagination ?? object.pagination) as Pagination ?? {
          page: 1, limit: value.length, total: value.length, pages: 1,
        },
      };
    }
  }
  return {
    data: [],
    pagination: (nestedObject.pagination ?? object.pagination) as Pagination ?? {
      page: 1, limit: 10, total: 0, pages: 0,
    },
  };
}

export const insuranceApi = {
  async summary(): Promise<InsuranceSummary> {
    const result = await request<ApiEnvelope<InsuranceSummary>>("/summary");
    return (result.data ?? result) as InsuranceSummary;
  },

  async providers(params: Record<string, string | number> = {}) {
    const query = new URLSearchParams(
      Object.entries(params).map(([key, value]) => [key, String(value)])
    );
    const result = await request<unknown>(`/providers?${query.toString()}`);
    return unwrapList<InsuranceProvider>(result, ["providers", "items"]);
  },
  async createProvider(input: Partial<InsuranceProvider>) {
    const result = await request<ApiEnvelope<InsuranceProvider>>("/providers", {
      method: "POST", body: JSON.stringify(input),
    });
    return result.data ?? (result as unknown as InsuranceProvider);
  },
  async updateProvider(id: string, input: Partial<InsuranceProvider>) {
    const result = await request<ApiEnvelope<InsuranceProvider>>(`/providers/${id}`, {
      method: "PATCH", body: JSON.stringify(input),
    });
    return result.data ?? (result as unknown as InsuranceProvider);
  },
  async deleteProvider(id: string) {
    return request(`/providers/${id}`, { method: "DELETE" });
  },

  async policies(params: Record<string, string | number> = {}) {
    const query = new URLSearchParams(
      Object.entries(params).map(([key, value]) => [key, String(value)])
    );
    const result = await request<unknown>(`/policies?${query.toString()}`);
    return unwrapList<PatientPolicy>(result, ["policies", "items"]);
  },
  async createPolicy(input: Record<string, unknown>) {
    const result = await request<ApiEnvelope<PatientPolicy>>("/policies", {
      method: "POST", body: JSON.stringify(input),
    });
    return result.data ?? (result as unknown as PatientPolicy);
  },
  async updatePolicy(id: string, input: Record<string, unknown>) {
    const result = await request<ApiEnvelope<PatientPolicy>>(`/policies/${id}`, {
      method: "PATCH", body: JSON.stringify(input),
    });
    return result.data ?? (result as unknown as PatientPolicy);
  },
  async deletePolicy(id: string) {
    return request(`/policies/${id}`, { method: "DELETE" });
  },

  async claims(params: Record<string, string | number> = {}) {
    const query = new URLSearchParams(
      Object.entries(params).map(([key, value]) => [key, String(value)])
    );
    const result = await request<unknown>(`/claims?${query.toString()}`);
    return unwrapList<InsuranceClaim>(result, ["claims", "items"]);
  },
  async createClaim(input: Record<string, unknown>) {
    const result = await request<ApiEnvelope<InsuranceClaim>>("/claims", {
      method: "POST", body: JSON.stringify(input),
    });
    return result.data ?? (result as unknown as InsuranceClaim);
  },
  async claim(id: string) {
    const result = await request<ApiEnvelope<InsuranceClaim>>(`/claims/${id}`);
    return result.data ?? (result as unknown as InsuranceClaim);
  },
  async updateClaimStatus(
    id: string,
    input: {
      status: ClaimStatus;
      approvedAmount?: number;
      settledAmount?: number;
      rejectionReason?: string;
      insurerReference?: string;
      notes?: string;
    }
  ) {
    const result = await request<ApiEnvelope<InsuranceClaim>>(`/claims/${id}/status`, {
      method: "PATCH", body: JSON.stringify(input),
    });
    return result.data ?? (result as unknown as InsuranceClaim);
  },
};

export async function fetchPatients(): Promise<PatientOption[]> {
  const token = getToken();
  const headers = new Headers();
  if (token) headers.set("Authorization", `Bearer ${token}`);
  const response = await fetch(
    `${API_URL.replace(/\/+$/, "")}/hospital/patients?page=1&limit=100`,
    { headers, cache: "no-store" }
  );
  if (!response.ok) throw new Error("Unable to load patients");
  const payload = await response.json();
  const values =
    payload?.patients ??
    payload?.data?.patients ??
    payload?.data ??
    payload?.items ??
    [];
  return Array.isArray(values) ? values : [];
}

export function getPatientName(patient?: PatientOption | string | null): string {
  if (!patient) return "Unknown patient";
  if (typeof patient === "string") return patient;
  return patient.name ||
    [patient.firstName, patient.lastName].filter(Boolean).join(" ") ||
    patient.uhid ||
    "Unknown patient";
}

export function getId(value: string | { _id: string } | undefined): string {
  return typeof value === "string" ? value : value?._id ?? "";
}

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency", currency: "INR", maximumFractionDigits: 2,
  }).format(Number(value || 0));
}

export function formatDate(value?: string): string {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}
