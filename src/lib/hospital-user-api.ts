import { API_URL } from "@/lib/api";

export type HospitalUserRole =
  | "HOSPITAL_ADMIN" | "DOCTOR" | "NURSE" | "RECEPTIONIST"
  | "PHARMACIST" | "LAB_TECHNICIAN" | "BILLING_STAFF"
  | "HR_MANAGER" | "ACCOUNTANT" | "STAFF";
export type HospitalUserStatus = "ACTIVE" | "INACTIVE" | "LOCKED";
export type LinkedProfileType = "DOCTOR" | "NURSE" | "STAFF" | "NONE";

export interface HospitalUser {
  _id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  role: HospitalUserRole;
  departmentId?: { _id: string; departmentName: string; departmentCode?: string } | string;
  linkedProfileType: LinkedProfileType;
  linkedProfileId?: string;
  status: HospitalUserStatus;
  lastLoginAt?: string;
  createdAt?: string;
}

export interface HospitalUserPayload {
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  password?: string;
  role: HospitalUserRole;
  departmentId?: string;
  linkedProfileType: LinkedProfileType;
  linkedProfileId?: string;
  status: HospitalUserStatus;
}

interface UserListResponse {
  success: boolean;
  users: HospitalUser[];
  pagination?: { page: number; limit: number; total: number; totalPages: number };
}

function authHeaders(): HeadersInit {
  const token = typeof window !== "undefined" ? localStorage.getItem("pharmaos_token") : null;
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(`${API_URL}/hospital/users${path}`, {
    ...options,
    headers: { ...authHeaders(), ...options.headers },
  });

  if (response.status === 401 && typeof window !== "undefined") {
    localStorage.removeItem("pharmaos_token");
    localStorage.removeItem("pharmaos_user");
    window.location.href = "/login";
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const validation = Array.isArray(data.errors) ? `: ${data.errors.join(", ")}` : "";
    throw new Error((data.message || data.error || "Unable to complete request") + validation);
  }
  return data as T;
}

export async function getHospitalUsers(params: {
  page?: number;
  limit?: number;
  search?: string;
  role?: HospitalUserRole | "";
  status?: HospitalUserStatus | "";
  departmentId?: string;
} = {}) {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== "") query.set(key, String(value));
  });
  return request<UserListResponse>(`?${query.toString()}`);
}

export async function createHospitalUser(payload: HospitalUserPayload) {
  return request<{ success: boolean; user: HospitalUser }>("", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function updateHospitalUser(id: string, payload: Partial<HospitalUserPayload>) {
  return request<{ success: boolean; user: HospitalUser }>(`/${id}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export async function deactivateHospitalUser(id: string) {
  return request<{ success: boolean; user: HospitalUser }>(`/${id}`, { method: "DELETE" });
}

export async function resetHospitalUserPassword(id: string, newPassword: string) {
  return request<{ success: boolean; user: { _id: string; email: string } }>(`/${id}/reset-password`, {
    method: "PATCH",
    body: JSON.stringify({ newPassword }),
  });
}
