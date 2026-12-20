import { API_URL } from "@/lib/api";

export type ConsultationStatus = "DRAFT" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED";

export interface ConsultationVitals {
  bloodPressureSystolic?: number;
  bloodPressureDiastolic?: number;
  pulse?: number;
  temperature?: number;
  temperatureUnit?: "C" | "F";
  spo2?: number;
  respiratoryRate?: number;
  height?: number;
  weight?: number;
  bmi?: number;
}

export interface ConsultationPayload {
  appointmentId: string;
  patientId: string;
  doctorId: string;
  departmentId?: string;
  consultationDate?: string;
  vitals?: ConsultationVitals;
  chiefComplaint: string;
  symptoms?: string[];
  clinicalExamination?: string;
  diagnosis?: string[];
  doctorNotes?: string;
  treatmentPlan?: string;
  followUpDate?: string | null;
  status?: ConsultationStatus;
}

export interface ConsultationRecord extends Omit<ConsultationPayload, "appointmentId" | "patientId" | "doctorId" | "departmentId"> {
  _id: string;
  appointmentId: any;
  patientId: any;
  doctorId: any;
  departmentId?: any;
  hospitalId?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface ConsultationListResponse {
  data: ConsultationRecord[];
  pagination: {
    currentPage: number;
    limit: number;
    totalRecords: number;
    totalPages: number;
  };
}

const token = () =>
  typeof window !== "undefined" ? localStorage.getItem("pharmaos_token") : null;

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const authToken = token();
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
      ...(options.headers || {}),
    },
    cache: "no-store",
  });

  if (response.status === 401 && typeof window !== "undefined") {
    localStorage.removeItem("pharmaos_token");
    localStorage.removeItem("pharmaos_user");
    window.location.href = "/login";
    throw new Error("Session expired. Please login again.");
  }

  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(result.message || result.error || "Something went wrong");
  }
  return result as T;
}

export async function getConsultations(params: {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
  patientId?: string;
  doctorId?: string;
  from?: string;
  to?: string;
} = {}) {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") query.set(key, String(value));
  });
  return request<ConsultationListResponse>(
    `/hospital/consultations${query.toString() ? `?${query.toString()}` : ""}`
  );
}

export async function getConsultationById(id: string) {
  const result = await request<{ success: boolean; data: ConsultationRecord }>(
    `/hospital/consultations/${id}`
  );
  return result.data;
}

export async function createConsultation(payload: ConsultationPayload) {
  const result = await request<{ success: boolean; data: ConsultationRecord }>(
    "/hospital/consultations",
    { method: "POST", body: JSON.stringify(payload) }
  );
  return result.data;
}

export async function updateConsultation(id: string, payload: Partial<ConsultationPayload>) {
  const result = await request<{ success: boolean; data: ConsultationRecord }>(
    `/hospital/consultations/${id}`,
    { method: "PATCH", body: JSON.stringify(payload) }
  );
  return result.data;
}

export async function deleteConsultation(id: string) {
  return request<{ success: boolean; message: string }>(
    `/hospital/consultations/${id}`,
    { method: "DELETE" }
  );
}

export interface SelectOption {
  _id: string;
  name?: string;
  firstName?: string;
  lastName?: string;
  uhid?: string;
  phone?: string;
  phones?: string[];
  doctorCode?: string;
  specialization?: string;
  departmentId?: string | { _id: string };
}

function extractArray(result: any, keys: string[]): SelectOption[] {
  let value = result?.data ?? result;
  for (let i = 0; i < 4; i++) {
    if (Array.isArray(value)) return value;
    if (!value || typeof value !== "object") return [];
    const key = keys.find((candidate) => Array.isArray(value[candidate]));
    if (key) return value[key];
    value = value.data ?? value.results ?? value.items ?? value.records;
  }
  return Array.isArray(value) ? value : [];
}

async function getMasterData(endpoint: string, keys: string[]) {
  const result = await request<any>(endpoint);
  return extractArray(result, keys);
}

export const getConsultationAppointments = () =>
  getMasterData("/hospital/appointments?page=1&limit=100", ["appointments"]);
export const getConsultationPatients = () =>
  getMasterData("/hospital/patients?page=1&limit=100", ["patients"]);
export const getConsultationDoctors = () =>
  getMasterData("/hospital/doctors?page=1&limit=100", ["doctors"]);
export const getConsultationDepartments = () =>
  getMasterData("/hospital/departments?page=1&limit=100", ["departments"]);

export function getDisplayName(item: SelectOption | any) {
  if (!item) return "";
  return item.name || [item.firstName, item.lastName].filter(Boolean).join(" ") || item.uhid || "";
}
