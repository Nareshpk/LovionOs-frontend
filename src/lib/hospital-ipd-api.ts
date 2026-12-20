import { API_URL } from "@/lib/api";

// =====================================================
// TYPES
// =====================================================

export type LookupItem = {
  _id: string;
  label: string;
  subtitle?: string;
  status?: string;
  wardId?: string | { _id: string };
  roomNumber?: string;
};

export type AdmissionStatus = "ADMITTED" | "DISCHARGED" | "CANCELLED";
export type AdmissionType = "EMERGENCY" | "PLANNED" | "REFERRAL" | "OPD";
export type DischargeType =
  | "NORMAL"
  | "AGAINST_MEDICAL_ADVICE"
  | "REFERRED"
  | "ABSCONDED"
  | "EXPIRED";

export type Admission = {
  _id: string;
  admissionNumber: string;
  patientId: any;
  doctorId: any;
  wardId: any;
  roomId: any;
  bedId: any;
  emergencyId?: any;
  emergencyRequestId?: any;
  admissionDate: string;
  admissionType: AdmissionType;
  admissionReason?: string;
  diagnosis?: string[];
  notes?: string;
  status: AdmissionStatus;
  dischargeDate?: string;
  dischargeType?: DischargeType;
  dischargeSummary?: string;
  createdAt?: string;
  updatedAt?: string;
};

export type CreateAdmissionInput = {
  patientId: string;
  emergencyId?: string;
  emergencyRequestId?: string;
  doctorId?: string;
  admissionDate?: string;
  admissionType: AdmissionType;
  admissionReason: string;
  diagnosis?: string[];
  notes?: string;
  wardId: string;
  roomId: string;
  bedId: string;
};

export type TransferBedInput = {
  wardId: string;
  roomId: string;
  bedId: string;
  reason: string;
  notes?: string;
  transferDate?: string;
};

export type DischargeAdmissionInput = {
  dischargeDate?: string;
  dischargeType: DischargeType;
  dischargeSummary: string;
};

export type IPDResponse<T> = {
  success: boolean;
  message?: string;
  data: T;
};

export type AdmissionsResponse = {
  success: boolean;
  admissions: Admission[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
};

export type EmergencyIPDRequestStatus = "PENDING" | "ACCEPTED" | "REJECTED" | "COMPLETED";

export type EmergencyIPDRequest = {
  _id: string;
  emergencyId: any;
  patientId: any;
  doctorId?: any;
  reason: string;
  status: EmergencyIPDRequestStatus;
  ipdAdmissionId?: any;
  rejectionReason?: string;
  requestedAt?: string;
  reviewedAt?: string;
};

export type EmergencyIPDRequestResponse = IPDResponse<EmergencyIPDRequest>;
export type EmergencyIPDRequestListResponse = IPDResponse<EmergencyIPDRequest[]>;

// =====================================================
// API BASE PATH
// =====================================================

const IPD_BASE = "/hospital/ipd";
const EMERGENCY_IPD_REQUESTS = "/hospital/emergency-ipd-requests";

const LOOKUP_ENDPOINTS = {
  patients: "/hospital/patients",
  doctors: "/hospital/doctors",
  wards: "/hospital/wards",
  rooms: "/hospital/rooms",
  beds: "/hospital/beds",
} as const;

function getToken(): string {
  if (typeof window === "undefined") return "";
  return localStorage.getItem("pharmaos_token") || "";
}

export async function ipdRequest<T = any>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers = new Headers(options.headers);
  headers.set("Accept", "application/json");

  if (options.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  if (token) headers.set("Authorization", `Bearer ${token}`);

  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers,
    cache: "no-store",
  });

  if (response.status === 204) return { success: true } as T;

  const raw = await response.text();
  let json: any = null;
  if (raw.trim()) {
    try {
      json = JSON.parse(raw);
    } catch {
      json = raw;
    }
  }

  if (!response.ok || json?.success === false) {
    throw new Error(
      json?.message ||
        json?.Message ||
        json?.error ||
        (typeof json === "string" ? json : "") ||
        `Request failed with status ${response.status}`,
    );
  }

  return json as T;
}

export function unwrapList(value: any): any[] {
  if (Array.isArray(value)) return value;
  if (!value || typeof value !== "object") return [];

  for (const key of [
    "admissions",
    "data",
    "items",
    "patients",
    "doctors",
    "wards",
    "rooms",
    "beds",
  ]) {
    if (Array.isArray(value[key])) return value[key];
  }

  if (value.data && typeof value.data === "object") return unwrapList(value.data);
  return [];
}

const idOf = (value: any): string => {
  if (!value) return "";
  if (typeof value === "string") return value;
  if (typeof value === "object") return String(value._id || value.id || "");
  return "";
};

export const getId = idOf;

function validateObjectId(id: string, label = "ID"): string {
  if (typeof id !== "string" || !/^[a-fA-F0-9]{24}$/.test(id)) {
    throw new Error(`Invalid ${label}: ${String(id)}`);
  }
  return id;
}

// =====================================================
// LOOKUPS
// =====================================================

export async function getLookups(kind: keyof typeof LOOKUP_ENDPOINTS): Promise<LookupItem[]> {
  const raw = await ipdRequest(LOOKUP_ENDPOINTS[kind]);
  return unwrapList(raw)
    .map((v: any): LookupItem => {
      let label = "";
      switch (kind) {
        case "patients":
          label = [v.firstName, v.lastName].filter(Boolean).join(" ") || v.name || "Patient";
          break;
        case "doctors":
          label = `Dr. ${[v.firstName, v.lastName].filter(Boolean).join(" ") || v.name || "Doctor"}`;
          break;
        case "wards":
          label = v.wardName || v.name || "Ward";
          break;
        case "rooms":
          label = v.roomNumber || v.name || "Room";
          break;
        case "beds":
          label = v.bedNumber || v.bedCode || v.name || "Bed";
          break;
      }

      let subtitle = "";
      switch (kind) {
        case "patients":
          subtitle = v.uhid || v.phone || "";
          break;
        case "doctors":
          subtitle = v.specialization || "";
          break;
        case "wards":
          subtitle = v.wardCode || "";
          break;
        case "rooms":
          subtitle = v.roomType || "";
          break;
        case "beds":
          subtitle = v.bedType || "";
          break;
      }

      return {
        _id: idOf(v),
        label,
        subtitle,
        status: v.status,
        wardId: v.wardId,
        roomNumber: v.roomNumber,
      };
    })
    .filter((item) => item._id);
}

// =====================================================
// ADMISSIONS
// =====================================================

export const getAdmissions = (query = "") => {
  const params = new URLSearchParams({ page: "1", limit: "50" });
  if (query.trim()) params.set("search", query.trim());
  return ipdRequest<AdmissionsResponse>(`${IPD_BASE}?${params.toString()}`);
};

export const getAdmission = (id: string) =>
  ipdRequest<IPDResponse<Admission>>(`${IPD_BASE}/${validateObjectId(id, "admissionId")}`);

export const getDashboard = () =>
  ipdRequest<
    IPDResponse<{
      totalAdmissions: number;
      activeAdmissions: number;
      dischargedAdmissions: number;
      availableBeds: number;
      occupiedBeds: number;
    }>
  >(`${IPD_BASE}/dashboard`);

export const createAdmission = (body: CreateAdmissionInput) =>
  ipdRequest<IPDResponse<Admission>>(IPD_BASE, {
    method: "POST",
    body: JSON.stringify(body),
  });

export const transferAdmission = (id: string, body: TransferBedInput) =>
  ipdRequest<IPDResponse<Admission>>(
    `${IPD_BASE}/${validateObjectId(id, "admissionId")}/transfer-bed`,
    { method: "PATCH", body: JSON.stringify(body) },
  );

export const dischargeAdmission = (id: string, body: DischargeAdmissionInput) =>
  ipdRequest<IPDResponse<Admission>>(
    `${IPD_BASE}/${validateObjectId(id, "admissionId")}/discharge`,
    { method: "POST", body: JSON.stringify(body) },
  );

export const getTransfers = (id: string) =>
  ipdRequest<IPDResponse<any[]>>(`${IPD_BASE}/${validateObjectId(id, "admissionId")}/transfers`);

// =====================================================
// EMERGENCY -> IPD REQUESTS
// =====================================================

export const getEmergencyIPDRequests = (status = "PENDING") =>
  ipdRequest<EmergencyIPDRequestListResponse>(
    `${EMERGENCY_IPD_REQUESTS}?status=${encodeURIComponent(status)}`,
  );

export const getEmergencyIPDRequestById = (id: string) =>
  ipdRequest<EmergencyIPDRequestResponse>(
    `${EMERGENCY_IPD_REQUESTS}/${validateObjectId(id, "requestId")}`,
  );

export const acceptEmergencyIPDRequest = (id: string) =>
  ipdRequest<EmergencyIPDRequestResponse>(
    `${EMERGENCY_IPD_REQUESTS}/${validateObjectId(id, "requestId")}/accept`,
    { method: "PATCH" },
  );

export const rejectEmergencyIPDRequest = (id: string, rejectionReason: string) =>
  ipdRequest<EmergencyIPDRequestResponse>(
    `${EMERGENCY_IPD_REQUESTS}/${validateObjectId(id, "requestId")}/reject`,
    {
      method: "PATCH",
      body: JSON.stringify({ rejectionReason }),
    },
  );

// =====================================================
// DISPLAY HELPERS
// =====================================================

export const displayName = (value: any): string => {
  if (!value) return "—";
  if (typeof value === "string") return value;
  const fullName = [value.firstName, value.lastName].filter(Boolean).join(" ");
  return fullName || value.name || value.admissionNumber || value.uhid || value.doctorCode || "—";
};
