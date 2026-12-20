// =====================================================

// PharmaOS - Emergency API

// =====================================================

const RAW_API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

const API_BASE_URL = RAW_API_BASE_URL.trim().replace(/\/+$/, "");

const EMERGENCY_URL = `${API_BASE_URL}/hospital/emergency`;

// =====================================================

// TYPES

// =====================================================

export type TriageLevel = "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";

export type EmergencyStatus =
  | "WAITING"
  | "UNDER_TREATMENT"
  | "ADMITTED"
  | "DISCHARGED"
  | "REFERRED";

export interface EmergencyPatient {
  _id: string;

  firstName?: string;

  lastName?: string;

  patientName?: string;

  uhid?: string;

  phone?: string;

  gender?: string;
}

export interface EmergencyDoctor {
  _id: string;

  firstName?: string;

  lastName?: string;

  doctorName?: string;

  specialization?: string;

  doctorCode?: string;
}

export interface EmergencyWard {
  _id: string;

  wardName: string;

  wardCode?: string;

  status?: string;
}

export interface EmergencyBed {
  _id: string;

  bedNumber: string;

  bedCode?: string;

  wardId: string | { _id: string };

  status: string;
}

export interface EmergencyVital {
  _id?: string;

  bloodPressure?: string;

  pulse?: number;

  temperature?: number;

  respiratoryRate?: number;

  spo2?: number;

  weight?: number;

  recordedAt?: string;
}

export interface EmergencyTreatment {
  _id?: string;

  treatment: string;

  notes?: string;

  treatedAt?: string;
}

export interface EmergencyRecord {
  _id: string;

  emergencyNumber: string;

  patientId: EmergencyPatient | string;

  doctorId?: EmergencyDoctor | string | null;

  triageLevel: TriageLevel;

  chiefComplaint: string;

  arrivalMode?: string;

  arrivalDate: string;

  status: EmergencyStatus;

  wardId?: EmergencyWard | string;

  bedId?: EmergencyBed | string;

  vitals?: EmergencyVital[];

  treatments?: EmergencyTreatment[];

  notes?: string;

  dischargeDate?: string;

  dischargeSummary?: string;

  createdAt?: string;

  updatedAt?: string;
}

export interface EmergencyPayload {
  patientId: string;

  doctorId?: string;

  triageLevel: TriageLevel;

  chiefComplaint: string;

  arrivalMode?: string;

  arrivalDate?: string;

  notes?: string;
}

export interface EmergencyUpdatePayload {
  patientId?: string;

  // Send null or an empty string to clear doctor assignment.

  doctorId?: string | null;

  triageLevel?: TriageLevel;

  chiefComplaint?: string;

  arrivalMode?: string;

  arrivalDate?: string;

  notes?: string;
}

export interface EmergencyListResponse {
  success: boolean;

  data: EmergencyRecord[];

  pagination?: {
    total: number;

    page: number;

    limit: number;

    totalPages: number;
  };
}

export interface EmergencySingleResponse {
  success: boolean;

  message?: string;

  data: EmergencyRecord;
}

export interface EmergencyDashboardResponse {
  success: boolean;

  data: {
    summary: {
      total: number;

      waiting: number;

      underTreatment: number;

      critical: number;

      discharged: number;
    };

    recent: EmergencyRecord[];
  };
}

export interface EmergencyDeleteResponse {
  success: boolean;

  message?: string;
}

// =====================================================

// AUTH TOKEN

// =====================================================

function getToken(): string {
  if (typeof window === "undefined") return "";

  return localStorage.getItem("pharmaos_token") || "";
}

// =====================================================

// COMMON API REQUEST

// =====================================================

async function request<T>(url: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers = new Headers(options.headers);

  if (options.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  headers.set("Accept", "application/json");

  if (token) headers.set("Authorization", `Bearer ${token}`);

  const response = await fetch(url, {
    ...options,
    headers,
    cache: options.cache ?? "no-store",
  });

  if (response.status === 204) return { success: true } as T;

  const responseText = await response.text();
  let result: unknown = null;

  if (responseText.trim()) {
    try {
      result = JSON.parse(responseText) as unknown;
    } catch {
      result = responseText;
    }
  }

  if (!response.ok) {
    const data = result && typeof result === "object" ? (result as Record<string, unknown>) : {};

    const errors = Array.isArray(data.errors)
      ? data.errors
          .map((item) =>
            typeof item === "string"
              ? item
              : item && typeof item === "object" && "message" in item
                ? String((item as { message: unknown }).message)
                : "",
          )
          .filter(Boolean)
          .join(", ")
      : "";

    const message =
      (typeof data.message === "string" && data.message) ||
      errors ||
      (typeof result === "string" && result) ||
      `Request failed (${response.status})`;
    throw new Error(message);
  }

  if (
    result &&
    typeof result === "object" &&
    "success" in result &&
    (result as { success?: boolean }).success === false
  ) {
    const data = result as Record<string, unknown>;
    const message =
      (typeof data.message === "string" && data.message) ||
      (Array.isArray(data.errors) ? data.errors.join(", ") : "") ||
      "Something went wrong.";
    throw new Error(message);
  }

  return result as T;
}

// =====================================================

// RESPONSE ARRAY HANDLER

// Supports: [], { data: [] }, { data: { data: [] } }

// =====================================================

function unwrapArray<T>(result: unknown): T[] {
  if (Array.isArray(result)) return result as T[];
  if (!result || typeof result !== "object") return [];

  const response = result as Record<string, unknown>;
  const candidates: unknown[] = [response.data, response];

  for (const candidate of candidates) {
    if (!candidate || typeof candidate !== "object") continue;
    const record = candidate as Record<string, unknown>;
    for (const key of ["data", "patients", "doctors", "wards", "beds", "emergencies"]) {
      if (Array.isArray(record[key])) return record[key] as T[];
    }
  }
  return [];
}

async function getLookup<T>(endpoint: string): Promise<T[]> {
  const result = await request<unknown>(`${API_BASE_URL}${endpoint}`);

  return unwrapArray<T>(result);
}

// =====================================================

// LOOKUP APIs

// =====================================================

export async function getEmergencyPatients(): Promise<EmergencyPatient[]> {
  return getLookup<EmergencyPatient>("/hospital/patients?limit=100");
}

export async function getEmergencyDoctors(): Promise<EmergencyDoctor[]> {
  return getLookup<EmergencyDoctor>("/hospital/doctors?limit=100");
}

export async function getEmergencyWards(): Promise<EmergencyWard[]> {
  return getLookup<EmergencyWard>("/hospital/wards?limit=100");
}

export async function getEmergencyBeds(): Promise<EmergencyBed[]> {
  return getLookup<EmergencyBed>("/hospital/beds?limit=200");
}

// =====================================================

// CREATE EMERGENCY

// POST /hospital/emergency

// =====================================================

export async function createEmergency(payload: EmergencyPayload): Promise<EmergencySingleResponse> {
  return request<EmergencySingleResponse>(EMERGENCY_URL, {
    method: "POST",

    body: JSON.stringify(payload),
  });
}

// =====================================================

// UPDATE EMERGENCY

// PUT /hospital/emergency/:id

// =====================================================

export async function updateEmergency(
  id: string,

  payload: EmergencyUpdatePayload,
): Promise<EmergencySingleResponse> {
  return request<EmergencySingleResponse>(`${EMERGENCY_URL}/${encodeURIComponent(id)}`, {
    method: "PUT",

    body: JSON.stringify(payload),
  });
}

// =====================================================

// DELETE EMERGENCY

// DELETE /hospital/emergency/:id

// Backend route/controller must implement this endpoint.

// =====================================================

export async function deleteEmergency(id: string): Promise<EmergencyDeleteResponse> {
  return request<EmergencyDeleteResponse>(`${EMERGENCY_URL}/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}

// =====================================================

// LIST EMERGENCIES

// GET /hospital/emergency

// =====================================================

export async function getEmergencies(params?: {
  page?: number;

  limit?: number;

  search?: string;

  status?: string;

  triageLevel?: string;
}): Promise<EmergencyListResponse> {
  const query = new URLSearchParams();

  if (params?.page !== undefined) query.set("page", String(params.page));

  if (params?.limit !== undefined) query.set("limit", String(params.limit));

  if (params?.search?.trim()) query.set("search", params.search.trim());

  if (params?.status) query.set("status", params.status);

  if (params?.triageLevel) query.set("triageLevel", params.triageLevel);

  const suffix = query.toString();

  const url = suffix ? `${EMERGENCY_URL}?${suffix}` : EMERGENCY_URL;

  return request<EmergencyListResponse>(url);
}

// =====================================================

// DASHBOARD

// GET /hospital/emergency/dashboard

// =====================================================

export async function getEmergencyDashboard(): Promise<EmergencyDashboardResponse> {
  return request<EmergencyDashboardResponse>(`${EMERGENCY_URL}/dashboard`);
}

// =====================================================

// GET SINGLE EMERGENCY

// GET /hospital/emergency/:id

// =====================================================

export async function getEmergencyById(id: string): Promise<EmergencySingleResponse> {
  return request<EmergencySingleResponse>(`${EMERGENCY_URL}/${encodeURIComponent(id)}`);
}

// =====================================================

// UPDATE TRIAGE

// PATCH /hospital/emergency/:id/triage

// =====================================================

export async function updateEmergencyTriage(
  id: string,

  triageLevel: TriageLevel,
): Promise<EmergencySingleResponse> {
  return request<EmergencySingleResponse>(`${EMERGENCY_URL}/${encodeURIComponent(id)}/triage`, {
    method: "PATCH",

    body: JSON.stringify({ triageLevel }),
  });
}

// =====================================================

// ASSIGN DOCTOR

// PATCH /hospital/emergency/:id/assign-doctor

// =====================================================

export async function assignEmergencyDoctor(
  id: string,

  doctorId: string,
): Promise<EmergencySingleResponse> {
  return request<EmergencySingleResponse>(
    `${EMERGENCY_URL}/${encodeURIComponent(id)}/assign-doctor`,

    {
      method: "PATCH",

      body: JSON.stringify({ doctorId }),
    },
  );
}

// =====================================================

// ADD VITALS

// POST /hospital/emergency/:id/vitals

// =====================================================

export async function addEmergencyVitals(
  id: string,

  vitals: EmergencyVital,
): Promise<EmergencySingleResponse> {
  return request<EmergencySingleResponse>(`${EMERGENCY_URL}/${encodeURIComponent(id)}/vitals`, {
    method: "POST",

    body: JSON.stringify(vitals),
  });
}

// =====================================================

// ADD TREATMENT

// POST /hospital/emergency/:id/treatments

// =====================================================

export async function addEmergencyTreatment(
  id: string,

  treatment: {
    treatment: string;

    notes?: string;
  },
): Promise<EmergencySingleResponse> {
  return request<EmergencySingleResponse>(`${EMERGENCY_URL}/${encodeURIComponent(id)}/treatments`, {
    method: "POST",

    body: JSON.stringify(treatment),
  });
}

// =====================================================

// ALLOCATE BED

// POST /hospital/emergency/:id/allocate-bed

// =====================================================

export async function allocateEmergencyBed(
  id: string,

  wardId: string,

  bedId: string,
): Promise<EmergencySingleResponse> {
  return request<EmergencySingleResponse>(
    `${EMERGENCY_URL}/${encodeURIComponent(id)}/allocate-bed`,

    {
      method: "POST",

      body: JSON.stringify({ wardId, bedId }),
    },
  );
}

// =====================================================

// DISCHARGE

// POST /hospital/emergency/:id/discharge

// =====================================================

export async function dischargeEmergency(
  id: string,

  dischargeSummary: string,
): Promise<EmergencySingleResponse> {
  return request<EmergencySingleResponse>(`${EMERGENCY_URL}/${encodeURIComponent(id)}/discharge`, {
    method: "POST",

    body: JSON.stringify({ dischargeSummary }),
  });
}

// =====================================================

// DISPLAY NAME HELPER

// =====================================================

export function getDisplayName(
  person?: EmergencyPatient | EmergencyDoctor | string | null,
): string {
  if (!person) return "—";

  if (typeof person === "string") return person;

  if ("patientName" in person && person.patientName) {
    return person.patientName;
  }

  if ("doctorName" in person && person.doctorName) {
    return person.doctorName;
  }

  const name = [person.firstName, person.lastName].filter(Boolean).join(" ").trim();

  return name || "—";
}

// =====================================================

// GET MONGODB REFERENCE ID

// =====================================================

export function getReferenceId(value?: string | { _id: string } | null): string {
  if (!value) return "";

  return typeof value === "string" ? value : value._id;
}

// =====================================================
// EMERGENCY → IPD ADMISSION REQUEST
// =====================================================

export type EmergencyIPDRequestStatus = "PENDING" | "ACCEPTED" | "REJECTED" | "COMPLETED";

export interface EmergencyIPDRequest {
  _id: string;
  emergencyId: string | { _id: string };
  patientId?: string | { _id: string };
  doctorId?: string | { _id: string } | null;
  reason?: string;
  status: EmergencyIPDRequestStatus;
  ipdAdmissionId?: string;
  rejectionReason?: string;
  requestedAt?: string;
  reviewedAt?: string;
}

export interface EmergencyIPDRequestListResponse {
  success: boolean;
  data: EmergencyIPDRequest[];
}

export interface EmergencyIPDRequestSingleResponse {
  success: boolean;
  message?: string;
  data: EmergencyIPDRequest;
}

/**
 * Send Emergency record to IPD.
 * POST /hospital/emergency-ipd-requests
 */
export async function createEmergencyIPDRequest(
  emergencyId: string,
  reason?: string,
): Promise<EmergencyIPDRequestSingleResponse> {
  return request<EmergencyIPDRequestSingleResponse>(
    `${API_BASE_URL}/hospital/emergency-ipd-requests`,
    {
      method: "POST",
      body: JSON.stringify({
        emergencyId,
        ...(reason?.trim() ? { reason: reason.trim() } : {}),
      }),
    },
  );
}

/**
 * Get all Emergency → IPD requests.
 * GET /hospital/emergency-ipd-requests
 */
export async function getEmergencyIPDRequests(): Promise<EmergencyIPDRequestListResponse> {
  return request<EmergencyIPDRequestListResponse>(
    `${API_BASE_URL}/hospital/emergency-ipd-requests`,
  );
}
