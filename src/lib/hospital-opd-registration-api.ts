import { API_URL } from "@/lib/api";
const TOKEN_KEY = "pharmaos_token";
const USER_KEY = "pharmaos_user";
const BASE = `${API_URL}/hospital/opd/registrations`;

export type OPDVisitType = "WALK_IN" | "APPOINTMENT";
export type OPDPriority = "NORMAL" | "URGENT";
export type OPDRegistrationStatus = "REGISTERED" | "CANCELLED";
export interface OPDPatientOption {
  _id: string;
  firstName?: string;
  lastName?: string;
  name?: string;
  patientName?: string;
  uhid?: string;
  phone?: string;
  phoneNumber?: string;
  gender?: string;
  [key: string]: any;
}
export interface OPDDoctorOption {
  _id: string;
  firstName?: string;
  lastName?: string;
  name?: string;
  doctorName?: string;
  specialization?: string;
  departmentName?: string;
  phone?: string;
  [key: string]: any;
}
export interface OPDRegistrationPayload {
  patientId: string;
  doctorId: string;
  registrationDate?: string;
  visitType: OPDVisitType;
  departmentName?: string;
  chiefComplaint?: string;
  priority: OPDPriority;
  notes?: string;
  status?: OPDRegistrationStatus;
}
export interface OPDRegistration {
  _id: string;
  registrationNumber: string;
  registrationDate: string;
  patientId: OPDPatientOption | string;
  doctorId: OPDDoctorOption | string;
  visitType: OPDVisitType;
  departmentName?: string;
  chiefComplaint?: string;
  priority: OPDPriority;
  status: OPDRegistrationStatus;
  notes?: string;
  createdAt?: string;
  updatedAt?: string;
}
export interface OPDPagination {
  page?: number;
  limit?: number;
  total?: number;
  totalPages?: number;
  currentPage?: number;
  pageSize?: number;
  totalRecords?: number;
}

function getToken() {
  return typeof window === "undefined" ? "" : localStorage.getItem(TOKEN_KEY) || "";
}
async function apiRequest<T>(url: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(url, {
    ...options,
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      ...(getToken() ? { Authorization: `Bearer ${getToken()}` } : {}),
      ...options.headers,
    },
    cache: "no-store",
  });
  if (response.status === 401) {
    if (typeof window !== "undefined") {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
      window.location.href = "/login";
    }
    throw new Error("Session expired. Please login again.");
  }
  const result = await response.json().catch(() => ({}));
  if (!response.ok || result.success === false)
    throw new Error(
      result.message || result.errors?.join(", ") || "Request failed. Please try again.",
    );
  return result as T;
}
function listFrom<T>(r: any, keys: string[] = []): T[] {
  if (Array.isArray(r)) return r;
  for (const k of keys) if (Array.isArray(r?.[k])) return r[k];
  if (Array.isArray(r?.data)) return r.data;
  if (r?.data && typeof r.data === "object") {
    for (const k of keys) if (Array.isArray(r.data[k])) return r.data[k];
    if (Array.isArray(r.data.items)) return r.data.items;
    if (Array.isArray(r.data.results)) return r.data.results;
  }
  return [];
}
function normalize<T extends { _id?: string; id?: string }>(items: T[]): T[] {
  return items.map((x) => ({ ...x, _id: String(x._id || x.id || "") })).filter((x) => x._id);
}

export async function getOPDRegistrations(
  params: {
    page?: number;
    limit?: number;
    search?: string;
    status?: string;
    patientId?: string;
    doctorId?: string;
    visitType?: string;
    priority?: string;
    fromDate?: string;
    toDate?: string;
  } = {},
) {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && String(v).trim()) q.set(k, String(v));
  });
  return apiRequest<{ data: OPDRegistration[]; pagination: OPDPagination }>(
    `${BASE}${q.toString() ? `?${q}` : ""}`,
  );
}
export const getOPDRegistration = (id: string) =>
  apiRequest<{ data: OPDRegistration }>(`${BASE}/${encodeURIComponent(id)}`);
export const createOPDRegistration = (payload: OPDRegistrationPayload) =>
  apiRequest<{ data: OPDRegistration; message: string }>(BASE, {
    method: "POST",
    body: JSON.stringify(payload),
  });
export const updateOPDRegistration = (id: string, payload: Partial<OPDRegistrationPayload>) =>
  apiRequest<{ data: OPDRegistration; message: string }>(`${BASE}/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
export const cancelOPDRegistration = (id: string) =>
  apiRequest<{ data?: OPDRegistration; message: string }>(
    `${BASE}/${encodeURIComponent(id)}/cancel`,
    { method: "PATCH", body: JSON.stringify({}) },
  );
export async function getOPDPatients(
  search = "",
  page = 1,
  limit = 100,
): Promise<OPDPatientOption[]> {
  const q = new URLSearchParams({ page: String(page), limit: String(limit) });
  if (search.trim()) q.set("search", search.trim());
  return normalize(
    listFrom<OPDPatientOption>(await apiRequest<any>(`${API_URL}/hospital/patients?${q}`), [
      "patients",
      "items",
      "results",
    ]),
  );
}
export async function getOPDDoctors(
  search = "",
  page = 1,
  limit = 100,
): Promise<OPDDoctorOption[]> {
  const q = new URLSearchParams({ page: String(page), limit: String(limit) });
  if (search.trim()) q.set("search", search.trim());
  return normalize(
    listFrom<OPDDoctorOption>(await apiRequest<any>(`${API_URL}/hospital/doctors?${q}`), [
      "doctors",
      "items",
      "results",
    ]),
  );
}
export async function getOPDMasterData() {
  const [patients, doctors] = await Promise.all([getOPDPatients(), getOPDDoctors()]);
  return { patients, doctors };
}
