import { API_URL } from "@/lib/api";

export type HospitalType =
  | "MULTI_SPECIALITY"
  | "GENERAL"
  | "SPECIALITY"
  | "SUPER_SPECIALITY"
  | "CLINIC";
export type HospitalStatus = "ACTIVE" | "INACTIVE";

export interface Hospital {
  _id: string;
  hospitalName: string;
  hospitalCode: string;
  registrationNumber: string;
  hospitalType: HospitalType;
  email: string;
  phone: string;
  website?: string;
  logo?: string;
  address: string;
  city: string;
  state: string;
  country: string;
  pincode: string;
  totalBeds: number;
  specialities: string[];
  status: HospitalStatus;
  createdAt: string;
  updatedAt: string;
}

export interface HospitalInput {
  hospitalName: string;
  hospitalCode: string;
  registrationNumber: string;
  hospitalType: HospitalType;
  email: string;
  phone: string;
  website?: string;
  logo?: string;
  address: string;
  city: string;
  state: string;
  country: string;
  pincode: string;
  totalBeds: number;
  specialities: string[];
  status: HospitalStatus;
}

export interface HospitalFilters {
  page?: number;
  limit?: number;
  search?: string;
  status?: HospitalStatus;
  hospitalType?: HospitalType;
}

export interface HospitalPagination {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

interface ApiResponse {
  success?: boolean;
  message?: string;
  errors?: string[] | { msg?: string }[];
  hospital?: Hospital;
  hospitals?: Hospital[];
  data?: Hospital[];
  pagination?: HospitalPagination;
}

const getHeaders = (): HeadersInit => {
  const token = typeof window !== "undefined" ? localStorage.getItem("pharmaos_token") : null;
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};

const handleResponse = async <T extends ApiResponse>(response: Response): Promise<T> => {
  const data = (await response.json().catch(() => ({}))) as T;

  if (response.status === 401) {
    if (typeof window !== "undefined") {
      localStorage.removeItem("pharmaos_token");
      localStorage.removeItem("pharmaos_user");
      window.location.href = "/login";
    }
    throw new Error("Session expired. Please login again.");
  }

  if (!response.ok || data.success === false) {
    const errors = Array.isArray(data.errors)
      ? data.errors
          .map((item) => (typeof item === "string" ? item : item?.msg || "Validation error"))
          .join(", ")
      : "";
    throw new Error(data.message || errors || "Something went wrong");
  }
  return data;
};

const buildQuery = (filters: HospitalFilters = {}) => {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") params.set(key, String(value));
  });
  return params.toString();
};

export const createHospital = async (payload: HospitalInput): Promise<Hospital> => {
  const response = await fetch(`${API_URL}/hospitals`, {
    method: "POST",
    headers: getHeaders(),
    body: JSON.stringify(payload),
  });
  const data = await handleResponse<ApiResponse>(response);
  if (!data.hospital) throw new Error("Hospital response is missing");
  return data.hospital;
};

export const getHospitals = async (filters: HospitalFilters = {}) => {
  const query = buildQuery(filters);
  const response = await fetch(`${API_URL}/hospitals${query ? `?${query}` : ""}`, {
    method: "GET",
    headers: getHeaders(),
    cache: "no-store",
  });
  const data = await handleResponse<ApiResponse>(response);
  return {
    hospitals: data.hospitals || data.data || [],
    pagination: data.pagination || { total: 0, page: 1, limit: 10, totalPages: 0 },
  };
};

export const getHospitalById = async (id: string): Promise<Hospital> => {
  const response = await fetch(`${API_URL}/hospitals/${id}`, {
    method: "GET",
    headers: getHeaders(),
    cache: "no-store",
  });
  const data = await handleResponse<ApiResponse>(response);
  if (!data.hospital) throw new Error("Hospital not found");
  return data.hospital;
};

export const updateHospital = async (id: string, payload: HospitalInput): Promise<Hospital> => {
  const response = await fetch(`${API_URL}/hospitals/${id}`, {
    method: "PUT",
    headers: getHeaders(),
    body: JSON.stringify(payload),
  });
  const data = await handleResponse<ApiResponse>(response);
  if (!data.hospital) throw new Error("Updated hospital response is missing");
  return data.hospital;
};

export const deleteHospital = async (id: string): Promise<void> => {
  const response = await fetch(`${API_URL}/hospitals/${id}`, {
    method: "DELETE",
    headers: getHeaders(),
  });
  await handleResponse<ApiResponse>(response);
};
