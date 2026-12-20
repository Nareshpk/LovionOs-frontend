import { API_URL } from "@/lib/api";

const BASE_URL = `${API_URL}/hospital/attendance`;

export type AttendanceStatus =
  | "PRESENT"
  | "LATE"
  | "HALF_DAY"
  | "ABSENT"
  | "ON_LEAVE"
  | "WEEK_OFF";

export type AttendanceShift = "GENERAL" | "MORNING" | "EVENING" | "NIGHT";

export interface AttendanceRecord {
  _id: string;
  hospitalId: string;
  staffId: string;
  departmentId?: string;
  attendanceDate: string;
  shift: AttendanceShift;
  status: AttendanceStatus;
  checkInAt?: string;
  checkOutAt?: string;
  workedMinutes: number;
  notes?: string;
  source: "SELF" | "ADMIN";
  createdAt: string;
  updatedAt: string;
}

export interface AttendanceSummary {
  total: number;
  present: number;
  late: number;
  halfDay: number;
  absent: number;
  onLeave: number;
  weekOff: number;
  totalWorkedMinutes: number;
}

export interface AttendanceListResponse {
  success: boolean;
  items: AttendanceRecord[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface AttendanceFilters {
  date?: string;
  fromDate?: string;
  toDate?: string;
  status?: AttendanceStatus | "";
  departmentId?: string;
  staffId?: string;
  page?: number;
  limit?: number;
}

export interface ManualAttendancePayload {
  staffId: string;
  attendanceDate: string;
  shift: AttendanceShift;
  status: AttendanceStatus;
  checkInAt?: string;
  checkOutAt?: string;
  notes?: string;
}

function getToken(): string {
  if (typeof window === "undefined") return "";
  return localStorage.getItem("pharmaos_token") || "";
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const response = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(payload?.message || "Request failed. Please try again.");
  }
  return payload as T;
}

function toQuery(filters: AttendanceFilters): string {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      params.set(key, String(value));
    }
  });
  const query = params.toString();
  return query ? `?${query}` : "";
}

export const attendanceApi = {
  list(filters: AttendanceFilters = {}) {
    return request<AttendanceListResponse>(`/${toQuery(filters)}`);
  },

  summary(filters: Pick<AttendanceFilters, "date" | "fromDate" | "toDate"> = {}) {
    return request<{ success: boolean; summary: AttendanceSummary }>(
      `/summary${toQuery(filters)}`,
    );
  },

  checkIn(payload: {
    staffId: string;
    attendanceDate: string;
    shift: AttendanceShift;
    status: "PRESENT" | "LATE";
    notes?: string;
  }) {
    return request<{ success: boolean; attendance: AttendanceRecord }>(
      "/check-in",
      { method: "POST", body: JSON.stringify(payload) },
    );
  },

  checkOut(attendanceId: string, payload: { notes?: string } = {}) {
    return request<{ success: boolean; attendance: AttendanceRecord }>(
      `/${attendanceId}/check-out`,
      { method: "PATCH", body: JSON.stringify(payload) },
    );
  },

  createManual(payload: ManualAttendancePayload) {
    return request<{ success: boolean; attendance: AttendanceRecord }>(
      "/manual",
      { method: "POST", body: JSON.stringify(payload) },
    );
  },

  update(attendanceId: string, payload: ManualAttendancePayload) {
    return request<{ success: boolean; attendance: AttendanceRecord }>(
      `/${attendanceId}`,
      { method: "PATCH", body: JSON.stringify(payload) },
    );
  },

  remove(attendanceId: string) {
    return request<{ success: boolean; message: string }>(
      `/${attendanceId}`,
      { method: "DELETE" },
    );
  },
};
