import { API_URL } from "@/lib/api";

/* =========================================================
   TYPES
========================================================= */

export type DayOfWeek =
  | "MONDAY"
  | "TUESDAY"
  | "WEDNESDAY"
  | "THURSDAY"
  | "FRIDAY"
  | "SATURDAY"
  | "SUNDAY";

export type ScheduleStatus = "ACTIVE" | "INACTIVE";

export interface ScheduleBreak {
  label: string;
  startTime: string;
  endTime: string;
}

export interface SchedulePayload {
  doctorId: string;
  dayOfWeek: DayOfWeek;
  startTime: string;
  endTime: string;
  slotDurationMinutes: number;
  breaks: ScheduleBreak[];
  status: ScheduleStatus;
}

export interface BulkDaySchedule {
  dayOfWeek: DayOfWeek;
  startTime: string;
  endTime: string;
  slotDurationMinutes: number;
  breaks: ScheduleBreak[];
}

export interface BulkSchedulePayload {
  doctorId: string;
  effectiveFrom: string;
  effectiveTo: string;
  days: BulkDaySchedule[];
}

export interface ScheduleDoctor {
  _id: string;
  firstName: string;
  lastName: string;
  doctorCode?: string;
  specialization?: string;
  departmentId?:
    | {
        _id: string;
        departmentName: string;
      }
    | string;
}

export interface ScheduleDepartment {
  _id: string;
  departmentName: string;
  departmentCode?: string;
}

export interface HospitalDoctorSchedule {
  _id: string;

  hospitalId?: string;

  doctorId: ScheduleDoctor | string;

  departmentId?: ScheduleDepartment | string;

  dayOfWeek: DayOfWeek;

  effectiveFrom?: string;
  effectiveTo?: string;

  startTime: string;
  endTime: string;

  slotDurationMinutes: number;

  breaks: ScheduleBreak[];

  status: ScheduleStatus;

  createdAt?: string;
  updatedAt?: string;
}

export interface SchedulePagination {
  page: number;
  limit: number;
  totalRecords: number;
  totalPages: number;
}

export interface DoctorScheduleListResponse {
  success: boolean;
  schedules: HospitalDoctorSchedule[];
  pagination: SchedulePagination;
}

export interface DoctorScheduleResponse {
  success: boolean;
  schedule: HospitalDoctorSchedule;
  message?: string;
}

export interface BulkScheduleResponse {
  success: boolean;
  message: string;
  schedules: HospitalDoctorSchedule[];
}

export interface DoctorListResponse {
  success: boolean;
  doctors: ScheduleDoctor[];
  pagination?: SchedulePagination;
}

/* =========================================================
   API URLS
========================================================= */

const SCHEDULE_URL = `${API_URL}/hospital/doctor-schedules`;

const DOCTOR_URL = `${API_URL}/hospital/doctors`;

/* =========================================================
   AUTH HEADERS
========================================================= */

function getHeaders(): HeadersInit {
  const token = typeof window !== "undefined" ? localStorage.getItem("pharmaos_token") : null;

  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

/* =========================================================
   COMMON API REQUEST
========================================================= */

async function request<T>(url: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(url, {
    ...options,
    headers: {
      ...getHeaders(),
      ...options.headers,
    },
  });

  // Unauthorized handling
  if (response.status === 401) {
    if (typeof window !== "undefined") {
      localStorage.removeItem("pharmaos_token");
      localStorage.removeItem("pharmaos_user");

      window.location.href = "/login";
    }

    throw new Error("Session expired. Please login again.");
  }

  // Parse response
  const contentType = response.headers.get("content-type") || "";

  let data: any = null;

  if (contentType.includes("application/json")) {
    data = await response.json();
  } else {
    const text = await response.text();

    if (text) {
      data = { message: text };
    }
  }

  if (!response.ok) {
    throw new Error(
      data?.message || data?.error || `Request failed with status ${response.status}`,
    );
  }

  return data as T;
}

/* =========================================================
   DOCTOR API
========================================================= */

export interface GetDoctorsParams {
  page?: number;
  limit?: number;
  status?: string;
  search?: string;
}

export async function getDoctors(params: GetDoctorsParams = {}): Promise<DoctorListResponse> {
  const query = new URLSearchParams();

  query.set("page", String(params.page ?? 1));
  query.set("limit", String(params.limit ?? 100));

  if (params.status) {
    query.set("status", params.status);
  }

  if (params.search) {
    query.set("search", params.search);
  }

  return request<DoctorListResponse>(`${DOCTOR_URL}?${query.toString()}`, {
    method: "GET",
  });
}

/* =========================================================
   GET DOCTOR SCHEDULES
========================================================= */

export interface GetDoctorSchedulesParams {
  page?: number;
  limit?: number;
  doctorId?: string;
  dayOfWeek?: DayOfWeek;
  status?: ScheduleStatus;
  from?: string;
  to?: string;
}

export async function getDoctorSchedules(
  params: GetDoctorSchedulesParams = {},
): Promise<DoctorScheduleListResponse> {
  const query = new URLSearchParams();

  query.set("page", String(params.page ?? 1));
  query.set("limit", String(params.limit ?? 10));

  if (params.doctorId) {
    query.set("doctorId", params.doctorId);
  }

  if (params.dayOfWeek) {
    query.set("dayOfWeek", params.dayOfWeek);
  }

  if (params.status) {
    query.set("status", params.status);
  }

  if (params.from) {
    query.set("from", params.from);
  }

  if (params.to) {
    query.set("to", params.to);
  }

  return request<DoctorScheduleListResponse>(`${SCHEDULE_URL}?${query.toString()}`, {
    method: "GET",
  });
}

/* =========================================================
   GET SINGLE SCHEDULE
========================================================= */

export async function getDoctorScheduleById(id: string): Promise<DoctorScheduleResponse> {
  return request<DoctorScheduleResponse>(`${SCHEDULE_URL}/${id}`, {
    method: "GET",
  });
}

/* =========================================================
   CREATE SINGLE DOCTOR SCHEDULE
========================================================= */

export async function createDoctorSchedule(
  payload: SchedulePayload,
): Promise<DoctorScheduleResponse> {
  return request<DoctorScheduleResponse>(SCHEDULE_URL, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

/* =========================================================
   CREATE BULK DOCTOR SCHEDULES
========================================================= */

export async function createBulkDoctorSchedules(
  payload: BulkSchedulePayload,
): Promise<BulkScheduleResponse> {
  return request<BulkScheduleResponse>(`${SCHEDULE_URL}/bulk`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

/* =========================================================
   UPDATE DOCTOR SCHEDULE
========================================================= */

export async function updateDoctorSchedule(
  id: string,
  payload: Partial<SchedulePayload> & {
    effectiveFrom?: string;
    effectiveTo?: string;
  },
): Promise<DoctorScheduleResponse> {
  return request<DoctorScheduleResponse>(`${SCHEDULE_URL}/${id}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

/* =========================================================
   DELETE / DEACTIVATE DOCTOR SCHEDULE
========================================================= */

export async function deleteDoctorSchedule(id: string): Promise<DoctorScheduleResponse> {
  return request<DoctorScheduleResponse>(`${SCHEDULE_URL}/${id}`, {
    method: "DELETE",
  });
}
