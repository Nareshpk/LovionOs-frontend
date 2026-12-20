import { API_URL } from "@/lib/api";

export type CustomerStatus = "active" | "inactive";

export interface Customer {
  _id: string;
  ownerId: string;
  customerName: string;
  phone: string;
  alternatePhone?: string;
  email?: string;
  gstNumber?: string;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  openingBalance: number;
  notes?: string;
  status: CustomerStatus;
  createdAt: string;
  updatedAt: string;
}

export interface CustomerInput {
  customerName: string;
  phone: string;
  alternatePhone?: string;
  email?: string;
  gstNumber?: string;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  openingBalance?: number;
  notes?: string;
  status?: CustomerStatus;
}

export interface CustomerFilters {
  page?: number;
  limit?: number;
  search?: string;
  status?: CustomerStatus;
}

export interface CustomerPagination {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

interface ApiResponse {
  success: boolean;
  message?: string;
  errors?: string[];
  customer?: Customer;
  customers?: Customer[];
  pagination?: CustomerPagination;
}

const getHeaders = (): HeadersInit => {
  const token = typeof window !== "undefined" ? localStorage.getItem("pharmaos_token") : null;

  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};

const handleResponse = async <T extends ApiResponse>(response: Response): Promise<T> => {
  const data = await response.json().catch(() => ({}));

  if (response.status === 401) {
    if (typeof window !== "undefined") {
      localStorage.removeItem("pharmaos_token");
      localStorage.removeItem("pharmaos_user");
      window.location.href = "/login";
    }

    throw new Error("Session expired. Please login again.");
  }

  if (!response.ok || data.success === false) {
    throw new Error(data.message || data.errors?.join(", ") || "Something went wrong");
  }

  return data as T;
};

const buildQuery = (filters: CustomerFilters = {}) => {
  const params = new URLSearchParams();

  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      params.set(key, String(value));
    }
  });

  return params.toString();
};

// CREATE CUSTOMER
export const createCustomer = async (payload: CustomerInput): Promise<Customer> => {
  const response = await fetch(`${API_URL}/customers`, {
    method: "POST",
    headers: getHeaders(),
    body: JSON.stringify(payload),
  });

  const data = await handleResponse<ApiResponse>(response);

  if (!data.customer) {
    throw new Error("Customer response is missing");
  }

  return data.customer;
};

// GET ALL CUSTOMERS
export const getCustomers = async (filters: CustomerFilters = {}) => {
  const query = buildQuery(filters);

  const response = await fetch(`${API_URL}/customers${query ? `?${query}` : ""}`, {
    method: "GET",
    headers: getHeaders(),
    cache: "no-store",
  });

  const data = await handleResponse<ApiResponse>(response);

  return {
    customers: data.customers || [],
    pagination: data.pagination || {
      total: 0,
      page: 1,
      limit: 10,
      totalPages: 0,
    },
  };
};

// GET CUSTOMER BY ID
export const getCustomerById = async (customerId: string): Promise<Customer> => {
  const response = await fetch(`${API_URL}/customers/${customerId}`, {
    method: "GET",
    headers: getHeaders(),
    cache: "no-store",
  });

  const data = await handleResponse<ApiResponse>(response);

  if (!data.customer) {
    throw new Error("Customer not found");
  }

  return data.customer;
};

// UPDATE CUSTOMER
export const updateCustomer = async (
  customerId: string,
  payload: CustomerInput,
): Promise<Customer> => {
  const response = await fetch(`${API_URL}/customers/${customerId}`, {
    method: "PUT",
    headers: getHeaders(),
    body: JSON.stringify(payload),
  });

  const data = await handleResponse<ApiResponse>(response);

  if (!data.customer) {
    throw new Error("Updated customer response is missing");
  }

  return data.customer;
};

// DELETE CUSTOMER
export const deleteCustomer = async (customerId: string): Promise<void> => {
  const response = await fetch(`${API_URL}/customers/${customerId}`, {
    method: "DELETE",
    headers: getHeaders(),
  });

  await handleResponse<ApiResponse>(response);
};
