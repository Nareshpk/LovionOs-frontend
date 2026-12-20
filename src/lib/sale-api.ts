import { API_URL } from "@/lib/api";

export type PaymentMethod = "cash" | "upi" | "card" | "credit";
export type SaleStatus = "completed" | "cancelled";

export interface SaleItem {
  inventoryId: string;
  medicineId: string;
  medicineName: string;
  batchNumber: string;
  expiryDate?: string;
  quantity: number;
  unitPrice: number;
  discountPercent: number;
  taxPercent: number;
  subtotal: number;
  discountAmount: number;
  taxAmount: number;
  lineTotal: number;
}

export interface Sale {
  _id: string;
  ownerId: string;
  invoiceNumber: string;
  customerName?: string;
  customerPhone?: string;
  items: SaleItem[];
  subtotal: number;
  discountAmount: number;
  taxAmount: number;
  grandTotal: number;
  paidAmount: number;
  balanceAmount: number;
  paymentMethod: PaymentMethod;
  status: SaleStatus;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface SaleItemInput {
  inventoryId: string;
  quantity: number;
  discountPercent?: number;
  taxPercent?: number;
}

export interface SaleInput {
  customerName?: string;
  customerPhone?: string;
  items: SaleItemInput[];
  paidAmount?: number;
  paymentMethod?: PaymentMethod;
  notes?: string;
}

export interface SaleFilters {
  page?: number;
  limit?: number;
  search?: string;
  status?: SaleStatus;
  paymentMethod?: PaymentMethod;
  fromDate?: string;
  toDate?: string;
}

export interface SalePagination {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

interface ApiResponse<T> {
  success: boolean;
  message?: string;
  errors?: string[];
  sale?: T;
  sales?: T[];
  pagination?: SalePagination;
}

const getHeaders = (): HeadersInit => {
  const token = typeof window !== "undefined" ? localStorage.getItem("pharmaos_token") : null;

  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};

const handleResponse = async <T>(response: Response): Promise<T> => {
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
    const message = data.message || data.errors?.join(", ") || "Something went wrong";

    throw new Error(message);
  }

  return data as T;
};

const buildQuery = (filters: SaleFilters = {}) => {
  const params = new URLSearchParams();

  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      params.set(key, String(value));
    }
  });

  return params.toString();
};

// CREATE SALE
export const createSale = async (payload: SaleInput): Promise<Sale> => {
  const response = await fetch(`${API_URL}/sales`, {
    method: "POST",
    headers: getHeaders(),
    body: JSON.stringify(payload),
  });

  const data = await handleResponse<ApiResponse<Sale>>(response);

  if (!data.sale) {
    throw new Error("Sale response is missing");
  }

  return data.sale;
};

// GET ALL SALES
export const getSales = async (filters: SaleFilters = {}) => {
  const query = buildQuery(filters);

  const response = await fetch(`${API_URL}/sales${query ? `?${query}` : ""}`, {
    method: "GET",
    headers: getHeaders(),
    cache: "no-store",
  });

  const data = await handleResponse<ApiResponse<Sale>>(response);

  return {
    sales: data.sales || [],
    pagination: data.pagination || {
      total: 0,
      page: 1,
      limit: 10,
      totalPages: 0,
    },
  };
};

// GET SALE BY ID
export const getSaleById = async (saleId: string): Promise<Sale> => {
  const response = await fetch(`${API_URL}/sales/${saleId}`, {
    method: "GET",
    headers: getHeaders(),
    cache: "no-store",
  });

  const data = await handleResponse<ApiResponse<Sale>>(response);

  if (!data.sale) {
    throw new Error("Sale not found");
  }

  return data.sale;
};

// UPDATE SALE
export const updateSale = async (saleId: string, payload: SaleInput): Promise<Sale> => {
  const response = await fetch(`${API_URL}/sales/${saleId}`, {
    method: "PUT",
    headers: getHeaders(),
    body: JSON.stringify(payload),
  });

  const data = await handleResponse<ApiResponse<Sale>>(response);

  if (!data.sale) {
    throw new Error("Updated sale response is missing");
  }

  return data.sale;
};

// CANCEL SALE
export const cancelSale = async (saleId: string): Promise<Sale> => {
  const response = await fetch(`${API_URL}/sales/${saleId}/cancel`, {
    method: "PATCH",
    headers: getHeaders(),
  });

  const data = await handleResponse<ApiResponse<Sale>>(response);

  if (!data.sale) {
    throw new Error("Cancelled sale response is missing");
  }

  return data.sale;
};

// DELETE SALE
export const deleteSale = async (saleId: string): Promise<void> => {
  const response = await fetch(`${API_URL}/sales/${saleId}`, {
    method: "DELETE",
    headers: getHeaders(),
  });

  await handleResponse<ApiResponse<never>>(response);
};
