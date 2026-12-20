import { API_URL } from "@/lib/api";

export type BranchStatus = "active" | "inactive";

export interface HospitalBranch {
  _id: string;
  branchName: string;
  branchCode: string;
  registrationNumber?: string;
  contactPerson?: string;
  phone: string;
  alternatePhone?: string;
  email?: string;
  address: string;
  city: string;
  state: string;
  country: string;
  pincode: string;
  totalBeds: number;
  status: BranchStatus;
  createdAt: string;
  updatedAt: string;
}

export interface HospitalBranchInput {
  branchName: string;
  branchCode: string;
  registrationNumber?: string;
  contactPerson?: string;
  phone: string;
  alternatePhone?: string;
  email?: string;
  address: string;
  city: string;
  state: string;
  country: string;
  pincode: string;
  totalBeds: number;
  status: BranchStatus;
}

export interface BranchFilters {
  page?: number;
  limit?: number;
  search?: string;
  status?: BranchStatus;
}

export interface BranchPagination {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

interface ApiResponse {
  success?: boolean;
  message?: string;
  errors?: string[] | { msg?: string }[];
  branch?: HospitalBranch;
  branches?: HospitalBranch[];
  data?: HospitalBranch[];
  pagination?: BranchPagination;
}

const BRANCH_API = `${API_URL.replace(/\/$/, "")}/hospital/branches`;

const getHeaders = (): HeadersInit => {
  const token =
    typeof window !== "undefined"
      ? localStorage.getItem("pharmaos_token")
      : null;

  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};

const handleResponse = async <T extends ApiResponse>(
  response: Response,
): Promise<T> => {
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
          .map((item) =>
            typeof item === "string" ? item : item?.msg || "Validation error",
          )
          .join(", ")
      : "";
    throw new Error(data.message || errors || "Something went wrong");
  }

  return data;
};

const buildQuery = (filters: BranchFilters = {}) => {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      params.set(key, String(value));
    }
  });
  return params.toString();
};

export const createBranch = async (
  payload: HospitalBranchInput,
): Promise<HospitalBranch> => {
  const response = await fetch(BRANCH_API, {
    method: "POST",
    headers: getHeaders(),
    body: JSON.stringify(payload),
  });
  const data = await handleResponse<ApiResponse>(response);
  if (!data.branch) throw new Error("Branch response is missing");
  return data.branch;
};

export const getBranches = async (filters: BranchFilters = {}) => {
  const query = buildQuery(filters);
  const response = await fetch(
    `${BRANCH_API}${query ? `?${query}` : ""}`,
    {
      method: "GET",
      headers: getHeaders(),
      cache: "no-store",
    },
  );
  const data = await handleResponse<ApiResponse>(response);
  return {
    branches: data.branches || data.data || [],
    pagination: data.pagination || {
      total: 0,
      page: 1,
      limit: 10,
      totalPages: 0,
    },
  };
};

export const getBranchById = async (id: string): Promise<HospitalBranch> => {
  const response = await fetch(`${BRANCH_API}/${id}`, {
    method: "GET",
    headers: getHeaders(),
    cache: "no-store",
  });
  const data = await handleResponse<ApiResponse>(response);
  if (!data.branch) throw new Error("Branch not found");
  return data.branch;
};

export const updateBranch = async (
  id: string,
  payload: HospitalBranchInput,
): Promise<HospitalBranch> => {
  const response = await fetch(`${BRANCH_API}/${id}`, {
    method: "PUT",
    headers: getHeaders(),
    body: JSON.stringify(payload),
  });
  const data = await handleResponse<ApiResponse>(response);
  if (!data.branch) throw new Error("Updated branch response is missing");
  return data.branch;
};

export const deleteBranch = async (id: string): Promise<void> => {
  const response = await fetch(`${BRANCH_API}/${id}`, {
    method: "DELETE",
    headers: getHeaders(),
  });
  await handleResponse<ApiResponse>(response);
};
