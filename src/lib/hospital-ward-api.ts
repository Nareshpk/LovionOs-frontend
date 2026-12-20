import { API_URL } from "@/lib/api";

export type WardType =
  | "GENERAL" | "PRIVATE" | "SEMI_PRIVATE" | "ICU" | "NICU"
  | "PICU" | "EMERGENCY" | "MATERNITY" | "ISOLATION" | "SPECIALITY";

export type WardStatus = "ACTIVE" | "INACTIVE";

export interface WardDepartment {
  _id: string;
  departmentName: string;
  departmentCode: string;
}

export interface Ward {
  _id: string;
  wardName: string;
  wardCode: string;
  wardType: WardType;
  departmentId?: string | WardDepartment | null;
  floor: string;
  totalBeds: number;
  description?: string;
  nurseInCharge?: string;
  phone?: string;
  status: WardStatus;
  createdAt?: string;
  updatedAt?: string;
}

export interface WardPayload {
  wardName: string;
  wardCode: string;
  wardType: WardType;
  departmentId?: string;
  floor: string;
  totalBeds: number;
  description?: string;
  nurseInCharge?: string;
  phone?: string;
  status?: WardStatus;
}

export interface WardListResponse {
  success: boolean;
  wards: Ward[];
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

function getToken() {
  if (typeof window === "undefined") return "";
  return localStorage.getItem("pharmaos_token") || "";
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  if (response.status === 401) {
    if (typeof window !== "undefined") {
      localStorage.removeItem("pharmaos_token");
      localStorage.removeItem("pharmaos_user");
      window.location.href = "/login";
    }
    throw new Error("Session expired. Please login again.");
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok || data.success === false) {
    throw new Error(data.message || data.error || "Request failed");
  }
  return data as T;
}

export async function getWards(params: {
  page?: number; limit?: number; search?: string;
  wardType?: WardType | ""; status?: WardStatus | ""; departmentId?: string;
} = {}) {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") query.set(key, String(value));
  });
  return request<WardListResponse>(`/hospital/wards${query.size ? `?${query}` : ""}`);
}

export async function createWard(payload: WardPayload) {
  return request<{ success: boolean; ward: Ward }>("/hospital/wards", {
    method: "POST", body: JSON.stringify(payload),
  });
}

export async function updateWard(id: string, payload: Partial<WardPayload>) {
  return request<{ success: boolean; ward: Ward }>(`/hospital/wards/${id}`, {
    method: "PUT", body: JSON.stringify(payload),
  });
}

export async function deactivateWard(id: string) {
  return request<{ success: boolean; message?: string }>(`/hospital/wards/${id}`, {
    method: "DELETE",
  });
}
