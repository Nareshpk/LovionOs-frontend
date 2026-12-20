import { API_URL } from "@/lib/api";

export interface Supplier {
  _id: string;
  ownerId: string;
  supplierName: string;
  contactPerson?: string;
  phone: string;
  alternatePhone?: string;
  email?: string;
  gstNumber?: string;
  drugLicenseNumber?: string;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  openingBalance: number;
  notes?: string;
  status: "active" | "inactive";
  createdAt: string;
  updatedAt: string;
}

export interface SupplierInput {
  supplierName: string;
  contactPerson?: string;
  phone: string;
  alternatePhone?: string;
  email?: string;
  gstNumber?: string;
  drugLicenseNumber?: string;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  openingBalance?: number;
  notes?: string;
  status?: "active" | "inactive";
}

export interface SupplierFilters {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
}

interface SupplierListResponse {
  success: boolean;
  suppliers: Supplier[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

interface SupplierResponse {
  success: boolean;
  message?: string;
  supplier: Supplier;
}

const getHeaders = (): HeadersInit => {
  const token = typeof window !== "undefined" ? localStorage.getItem("pharmaos_token") : null;

  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};

const handleResponse = async (response: Response) => {
  const result = await response.json().catch(() => ({}));

  if (response.status === 401) {
    if (typeof window !== "undefined") {
      localStorage.removeItem("pharmaos_token");
      localStorage.removeItem("pharmaos_user");
      window.location.href = "/login";
    }

    throw new Error("Session expired. Please login again.");
  }

  if (!response.ok || result.success === false) {
    const message =
      result.message ||
      result.errors?.map((error: any) => error.msg || error).join(", ") ||
      "Something went wrong";

    throw new Error(message);
  }

  return result;
};

// GET ALL SUPPLIERS
export const getSuppliers = async (
  filters: SupplierFilters = {},
): Promise<SupplierListResponse> => {
  const params = new URLSearchParams();

  params.set("page", String(filters.page || 1));
  params.set("limit", String(filters.limit || 10));

  if (filters.search?.trim()) {
    params.set("search", filters.search.trim());
  }

  if (filters.status) {
    params.set("status", filters.status);
  }

  const response = await fetch(`${API_URL}/suppliers?${params.toString()}`, {
    method: "GET",
    headers: getHeaders(),
    cache: "no-store",
  });

  return handleResponse(response);
};

// GET SUPPLIER BY ID
export const getSupplierById = async (id: string): Promise<SupplierResponse> => {
  const response = await fetch(`${API_URL}/suppliers/${id}`, {
    method: "GET",
    headers: getHeaders(),
    cache: "no-store",
  });

  return handleResponse(response);
};

// CREATE SUPPLIER
export const createSupplier = async (data: SupplierInput): Promise<SupplierResponse> => {
  const response = await fetch(`${API_URL}/suppliers`, {
    method: "POST",
    headers: getHeaders(),
    body: JSON.stringify(data),
  });

  return handleResponse(response);
};

// UPDATE SUPPLIER
export const updateSupplier = async (
  id: string,
  data: Partial<SupplierInput>,
): Promise<SupplierResponse> => {
  const response = await fetch(`${API_URL}/suppliers/${id}`, {
    method: "PUT",
    headers: getHeaders(),
    body: JSON.stringify(data),
  });

  return handleResponse(response);
};

// DELETE SUPPLIER
export const deleteSupplier = async (
  id: string,
): Promise<{ success: boolean; message: string }> => {
  const response = await fetch(`${API_URL}/suppliers/${id}`, {
    method: "DELETE",
    headers: getHeaders(),
  });

  return handleResponse(response);
};
