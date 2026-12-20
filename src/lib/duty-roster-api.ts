import { API_URL } from "@/lib/api";

export type DutyShift = "GENERAL" | "MORNING" | "EVENING" | "NIGHT";
export type DutyRosterStatus = "SCHEDULED" | "COMPLETED" | "CANCELLED" | "ABSENT";

export interface DutyStaff {
  _id: string;
  firstName?: string;
  lastName?: string;
  name?: string;
  employeeId?: string;
  employeeCode?: string;
  designation?: string;
}

export interface DutyDepartment {
  _id: string;
  departmentName?: string;
  departmentCode?: string;
}

export interface DutyRoster {
  _id: string;
  staffId: string | DutyStaff;
  departmentId?: string | DutyDepartment | null;
  dutyDate: string;
  shift: DutyShift;
  startTime: string;
  endTime: string;
  status: DutyRosterStatus;
  notes?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface DutyRosterPayload {
  staffId: string;
  departmentId?: string;
  dutyDate: string;
  shift: DutyShift;
  startTime?: string;
  endTime?: string;
  status?: DutyRosterStatus;
  notes?: string;
}

export interface DutyRosterFilters {
  fromDate?: string;
  toDate?: string;
  date?: string;
  departmentId?: string;
  shift?: string;
  status?: string;
  search?: string;
  page?: number;
  limit?: number;
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token =
    typeof window !== "undefined" ? localStorage.getItem("pharmaos_token") : null;

  const response = await fetch(`${API_URL}/hospital/duty-roster${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
    cache: "no-store",
  });

  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(body?.message || body?.error || `Request failed (${response.status})`);
  }
  return body as T;
}

export const dutyRosterApi = {
  list: (filters: DutyRosterFilters = {}) => {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== "") {
        params.set(key, String(value));
      }
    });
    return request<any>(`/?${params.toString()}`);
  },
  summary: (filters: Pick<DutyRosterFilters, "fromDate" | "toDate" | "date"> = {}) => {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value) params.set(key, value);
    });
    return request<any>(`/summary?${params.toString()}`);
  },
  get: (id: string) => request<any>(`/${id}`),
  create: (payload: DutyRosterPayload) =>
    request<any>("/", { method: "POST", body: JSON.stringify(payload) }),
  update: (id: string, payload: Partial<DutyRosterPayload>) =>
    request<any>(`/${id}`, { method: "PATCH", body: JSON.stringify(payload) }),
  remove: (id: string) => request<any>(`/${id}`, { method: "DELETE" }),
};

export function unwrapRosterList(data: any): DutyRoster[] {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.rosters)) return data.rosters;
  if (Array.isArray(data?.data)) return data.data;
  if (Array.isArray(data?.items)) return data.items;
  if (Array.isArray(data?.results)) return data.results;
  return [];
}

export function unwrapRoster(data: any): DutyRoster | null {
  return data?.roster || data?.data || data?.item || data || null;
}
