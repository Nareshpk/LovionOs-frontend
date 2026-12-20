import { API_URL } from "@/lib/api";

export type DepartmentType =
  | "CLINICAL"
  | "NON_CLINICAL"
  | "DIAGNOSTIC"
  | "ADMINISTRATIVE"
  | "SUPPORT";
export type DepartmentStatus = "ACTIVE" | "INACTIVE";

export interface HospitalDepartment {
  _id: string;
  hospitalId: string;
  departmentName: string;
  departmentCode: string;
  departmentType: DepartmentType;
  description?: string;
  headOfDepartment?: string;
  phone?: string;
  email?: string;
  location?: string;
  status: DepartmentStatus;
  createdAt: string;
  updatedAt: string;
}

export type DepartmentInput = {
  departmentName: string;
  departmentCode: string;
  departmentType: DepartmentType;
  description?: string;
  headOfDepartment?: string;
  phone?: string;
  email?: string;
  location?: string;
  status?: DepartmentStatus;
};

export interface DepartmentFilters {
  page?: number;
  limit?: number;
  search?: string;
  departmentType?: DepartmentType | "";
  status?: DepartmentStatus | "";
}

export interface DepartmentPagination {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

const BASE_URL = `${API_URL}/hospital/departments`;

function headers(): HeadersInit {
  const token = typeof window !== "undefined"
    ? localStorage.getItem("pharmaos_token")
    : null;
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

async function request<T>(url: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: { ...headers(), ...init.headers },
    cache: "no-store",
  });
  const data = await response.json().catch(() => ({}));

  if (response.status === 401) {
    if (typeof window !== "undefined") {
      localStorage.removeItem("pharmaos_token");
      localStorage.removeItem("pharmaos_user");
      window.location.href = "/login";
    }
  }

  if (!response.ok || data.success === false) {
    const message = Array.isArray(data.errors) ? data.errors.join(", ") : data.message;
    throw new Error(message || "Request failed");
  }
  return data as T;
}

export async function getDepartments(filters: DepartmentFilters = {}) {
  const params = new URLSearchParams();
  if (filters.page) params.set("page", String(filters.page));
  if (filters.limit) params.set("limit", String(filters.limit));
  if (filters.search) params.set("search", filters.search);
  if (filters.departmentType) params.set("departmentType", filters.departmentType);
  if (filters.status) params.set("status", filters.status);
  return request<{
    success: boolean;
    departments: HospitalDepartment[];
    pagination: DepartmentPagination;
  }>(`${BASE_URL}?${params.toString()}`);
}

export async function getDepartmentById(id: string) {
  return request<{ success: boolean; department: HospitalDepartment }>(
    `${BASE_URL}/${id}`
  );
}

export async function createDepartment(payload: DepartmentInput) {
  return request<{ success: boolean; message: string; department: HospitalDepartment }>(
    BASE_URL,
    { method: "POST", body: JSON.stringify(payload) }
  );
}

export async function updateDepartment(id: string, payload: Partial<DepartmentInput>) {
  return request<{ success: boolean; message: string; department: HospitalDepartment }>(
    `${BASE_URL}/${id}`,
    { method: "PUT", body: JSON.stringify(payload) }
  );
}

export async function deleteDepartment(id: string) {
  return request<{ success: boolean; message: string; department?: HospitalDepartment }>(
    `${BASE_URL}/${id}`,
    { method: "DELETE" }
  );
}
