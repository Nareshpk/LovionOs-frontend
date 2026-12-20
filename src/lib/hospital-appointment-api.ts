import { API_URL } from "./api";

/* =========================================================
   TYPES
========================================================= */

export type AppointmentType = "NEW" | "FOLLOW_UP";

export type AppointmentStatus =
  | "BOOKED"
  | "CONFIRMED"
  | "CHECKED_IN"
  | "COMPLETED"
  | "CANCELLED"
  | "NO_SHOW";

export interface AppointmentPatient {
  _id: string;
  firstName?: string;
  lastName?: string;
  name?: string;
  uhid?: string;
  phone?: string;
  phones?: string[];
}

export interface AppointmentDoctor {
  _id: string;
  firstName?: string;
  lastName?: string;
  name?: string;
  doctorCode?: string;
  specialization?: string;
  departmentId?: string | { _id: string };
}

export interface AppointmentDepartment {
  _id: string;
  name?: string;
  departmentName?: string;
}

export interface SelectOption {
  _id: string;
  firstName?: string;
  lastName?: string;
  name?: string;
  uhid?: string;
  phone?: string;
  phones?: string[];
  doctorCode?: string;
  specialization?: string;
  departmentId?: string | { _id: string };
  status?: string;
  departmentName?: string;
}

export interface Appointment {
  _id: string;
  appointmentNumber: string;
  tokenNumber: number;
  patientId: AppointmentPatient | string;
  doctorId: AppointmentDoctor | string;
  departmentId: AppointmentDepartment | string;
  appointmentDate: string;
  startTime: string;
  endTime: string;
  appointmentType: AppointmentType;
  status: AppointmentStatus;
  reason?: string;
  notes?: string;
  cancellationReason?: string;
  createdAt?: string;
}

export interface AvailableSlot {
  startTime: string;
  endTime: string;
  available: boolean;
}

export interface AppointmentPayload {
  patientId: string;
  doctorId: string;
  departmentId: string;
  appointmentDate: string;
  startTime: string;
  appointmentType: AppointmentType;
  reason?: string;
  notes?: string;
}

export interface AppointmentListParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: AppointmentStatus | "";
  doctorId?: string;
  patientId?: string;
  from?: string;
  to?: string;
}

export interface AppointmentListResponse {
  appointments: Appointment[];
  pagination: {
    page: number;
    limit: number;
    totalRecords: number;
    totalPages: number;
  };
}

/* =========================================================
   COMMON HELPERS
========================================================= */

const BASE_URL = API_URL.replace(/\/+$/, "");

function getToken() {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("pharmaos_token");
}

function handleUnauthorized() {
  if (typeof window === "undefined") return;

  localStorage.removeItem("pharmaos_token");
  localStorage.removeItem("pharmaos_user");
  window.location.href = "/login";
}

async function parseResponse<T>(response: Response): Promise<T> {
  if (response.status === 401) {
    handleUnauthorized();
    throw new Error("Session expired. Please login again.");
  }

  const result = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(result?.message || result?.Message || "Something went wrong");
  }

  return result as T;
}

function authHeaders(json = true): HeadersInit {
  const token = getToken();

  return {
    Accept: "application/json",
    ...(json ? { "Content-Type": "application/json" } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

/* =========================================================
   APPOINTMENT REQUEST
========================================================= */

async function appointmentRequest<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(`${BASE_URL}/hospital/appointments${endpoint}`, {
    ...options,
    headers: {
      ...authHeaders(),
      ...options.headers,
    },
    cache: "no-store",
  });

  return parseResponse<T>(response);
}

/* =========================================================
   APPOINTMENT CRUD
========================================================= */

export async function getAppointments(
  params: AppointmentListParams = {},
): Promise<AppointmentListResponse> {
  const query = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== "") {
      query.set(key, String(value));
    }
  });

  const result = await appointmentRequest<{
    data?: Appointment[];
    pagination: AppointmentListResponse["pagination"];
  }>(`/?${query.toString()}`);

  return {
    appointments: result.data || [],
    pagination: result.pagination,
  };
}

export async function getAppointmentById(id: string): Promise<Appointment> {
  const result = await appointmentRequest<{ data: Appointment }>(`/${id}`);

  return result.data;
}

export async function createAppointment(payload: AppointmentPayload): Promise<Appointment> {
  const result = await appointmentRequest<{ data: Appointment }>("/", {
    method: "POST",
    body: JSON.stringify(payload),
  });

  return result.data;
}

export async function updateAppointmentStatus(
  id: string,
  status: AppointmentStatus,
  cancellationReason?: string,
): Promise<Appointment> {
  const result = await appointmentRequest<{ data: Appointment }>(`/${id}/status`, {
    method: "PATCH",
    body: JSON.stringify({
      status,
      cancellationReason,
    }),
  });

  return result.data;
}

export async function rescheduleAppointment(
  id: string,
  appointmentDate: string,
  startTime: string,
): Promise<Appointment> {
  const result = await appointmentRequest<{ data: Appointment }>(`/${id}/reschedule`, {
    method: "PATCH",
    body: JSON.stringify({
      appointmentDate,
      startTime,
    }),
  });

  return result.data;
}

/* =========================================================
   AVAILABLE SLOTS
========================================================= */

export async function getAvailableSlots(
  doctorId: string,
  appointmentDate: string,
): Promise<AvailableSlot[]> {
  const query = new URLSearchParams({
    doctorId,
    appointmentDate,
  });

  const result = await appointmentRequest<{
    data?: {
      slots?: AvailableSlot[];
    };
  }>(`/available-slots?${query.toString()}`);

  return result.data?.slots || [];
}

/* =========================================================
   MASTER DATA TYPES
========================================================= */

type MasterResource = "patients" | "doctors" | "departments";

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * Supports common API response structures:
 *
 * { data: [...] }
 * { data: { patients: [...] } }
 * { patients: [...] }
 * { result: [...] }
 * { items: [...] }
 * { data: { data: [...] } }
 */
function extractMasterArray<T>(response: unknown, resource: MasterResource): T[] {
  if (Array.isArray(response)) {
    return response as T[];
  }

  if (!isObject(response)) {
    return [];
  }

  // First, check the resource-specific property.
  const resourceData = response[resource];

  if (Array.isArray(resourceData)) {
    return resourceData as T[];
  }

  // Then inspect common response wrappers.
  const wrapperKeys = ["data", "result", "items", "records", "results"];

  for (const key of wrapperKeys) {
    const nested = response[key];

    if (Array.isArray(nested)) {
      return nested as T[];
    }

    if (isObject(nested)) {
      const extracted = extractMasterArray<T>(nested, resource);

      if (extracted.length > 0) {
        return extracted;
      }
    }
  }

  return [];
}

/* =========================================================
   MASTER DATA REQUEST
========================================================= */

async function getMasterData<T>(endpoint: string, resource: MasterResource): Promise<T[]> {
  const response = await fetch(`${BASE_URL}${endpoint}`, {
    method: "GET",
    headers: authHeaders(false),
    cache: "no-store",
  });

  const result = await parseResponse<unknown>(response);

  const records = extractMasterArray<T>(result, resource);

  console.info(`[Appointment] ${resource}: ${records.length} records loaded`);

  return records;
}

/* =========================================================
   PATIENTS
========================================================= */

export function getAppointmentPatients(): Promise<SelectOption[]> {
  return getMasterData<SelectOption>("/hospital/patients?page=1&limit=1000", "patients");
}

/* =========================================================
   DOCTORS
========================================================= */

export function getAppointmentDoctors(): Promise<SelectOption[]> {
  return getMasterData<SelectOption>("/hospital/doctors?page=1&limit=1000", "doctors");
}

/* =========================================================
   DEPARTMENTS
========================================================= */

export function getAppointmentDepartments(): Promise<SelectOption[]> {
  return getMasterData<SelectOption>("/hospital/departments?page=1&limit=1000", "departments");
}
