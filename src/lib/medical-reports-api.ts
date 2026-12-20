import { API_URL } from "@/lib/api";

export type MedicalReport = {
  _id: string;
  reportNumber: string;
  patientId: any;
  title: string;
  category: string;
  reportType?: string;
  sourceModule?: string;
  sourceRecordId?: string;
  reportDate: string;
  status: string;
  findings?: string;
  impression?: string;
  recommendations?: string;
  clinicalNotes?: string;
  attachments?: {
    _id?: string;
    fileName: string;
    fileUrl: string;
    mimeType: string;
    fileSize?: number;
    storageKey?: string;
  }[];
  tags?: string[];
  rejectionReason?: string;
  createdAt?: string;
  updatedAt?: string;
  verifiedAt?: string;
  patient?: any;
};

export type ApiRecord = Record<string, any>;

function getToken() {
  if (typeof window === "undefined") return "";
  return localStorage.getItem("pharmaos_token") || "";
}

export async function medicalReportsRequest<T = any>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getToken();
  const response = await fetch(`${API_URL}/hospital/medical-reports${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
    cache: "no-store",
  });
  const json = await response.json().catch(() => ({}));
  if (!response.ok || json?.success === false) {
    throw new Error(json?.message || `Request failed (${response.status})`);
  }
  return json as T;
}

export function responseData<T = any>(response: any): T {
  return (response?.data ?? response) as T;
}

export function responseItems<T = ApiRecord>(response: any, rootKey?: string): T[] {
  if (rootKey && Array.isArray(response?.[rootKey])) return response[rootKey];
  const data = responseData<any>(response);
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.items)) return data.items;
  if (Array.isArray(data?.reports)) return data.reports;
  if (Array.isArray(data?.patients)) return data.patients;
  return [];
}

export function getId(value: any): string {
  if (typeof value === "string") return value;
  if (typeof value === "number") return String(value);
  if (value && typeof value === "object") {
    if (typeof value.toHexString === "function") return value.toHexString();
    return getId(value._id ?? value.id ?? value.$oid ?? "");
  }
  return "";
}

export function getPatientName(patient: any): string {
  if (!patient) return "Unknown patient";
  if (typeof patient === "string") return patient;
  return [patient.firstName, patient.lastName].filter(Boolean).join(" ")
    || patient.name || patient.fullName || patient.uhid || "Unknown patient";
}

export function formatReportLabel(value?: string) {
  if (!value) return "—";
  return value.toLowerCase().split("_").map((part) => part.charAt(0).toUpperCase() + part.slice(1)).join(" ");
}

export function formatReportDate(value?: string | Date | null) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

export function formatReportDateTime(value?: string | Date | null) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}
