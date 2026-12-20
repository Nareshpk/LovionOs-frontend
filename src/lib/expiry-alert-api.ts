import { API_URL } from "@/lib/api";

export type ExpiryAlertLevel = "expired" | "critical" | "warning" | "upcoming";

export type ExpiryAlertStatus = "active" | "dismissed" | "resolved";

export interface ExpiryAlert {
  _id: string;
  ownerId: string;
  inventoryId: string;
  medicineName: string;
  batchNumber: string;
  expiryDate: string;
  availableQuantity: number;
  daysRemaining: number;
  alertLevel: ExpiryAlertLevel;
  status: ExpiryAlertStatus;
  notes?: string;
  reminderDate?: string;
  dismissedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ExpiryAlertInput {
  inventoryId: string;
  notes?: string;
  reminderDate?: string | null;
}

export interface ExpiryAlertUpdateInput {
  status?: ExpiryAlertStatus;
  notes?: string;
  reminderDate?: string | null;
}

export interface ExpiryAlertFilters {
  page?: number;
  limit?: number;
  search?: string;
  status?: ExpiryAlertStatus | "";
  alertLevel?: ExpiryAlertLevel | "";
  fromDate?: string;
  toDate?: string;
}

export interface ExpiryAlertPagination {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface ExpiryAlertSummary {
  totalAlerts: number;
  activeAlerts: number;
  expired: number;
  critical: number;
  warning: number;
  upcoming: number;
}

export interface InventoryOption {
  _id: string;
  medicineId?:
    | string
    | {
        _id?: string;
        medicineName?: string;
        name?: string;
      };
  medicineName?: string;
  batchNumber?: string;
  quantity: number;
  expiryDate: string;
}

const getHeaders = (): HeadersInit => {
  const token = typeof window !== "undefined" ? localStorage.getItem("pharmaos_token") : null;

  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};

const handleResponse = async (response: Response) => {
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
    throw new Error(data.message || data.errors?.join(", ") || "Something went wrong");
  }

  return data;
};

const buildQuery = (filters: ExpiryAlertFilters = {}) => {
  const params = new URLSearchParams();

  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      params.set(key, String(value));
    }
  });

  return params.toString();
};

// CREATE
export const createExpiryAlert = async (payload: ExpiryAlertInput): Promise<ExpiryAlert> => {
  const response = await fetch(`${API_URL}/expiry-alerts`, {
    method: "POST",
    headers: getHeaders(),
    body: JSON.stringify(payload),
  });

  const data = await handleResponse(response);
  return data.alert;
};

// GET ALL
export const getExpiryAlerts = async (
  filters: ExpiryAlertFilters = {},
): Promise<{
  alerts: ExpiryAlert[];
  pagination: ExpiryAlertPagination;
}> => {
  const query = buildQuery(filters);

  const response = await fetch(`${API_URL}/expiry-alerts${query ? `?${query}` : ""}`, {
    method: "GET",
    headers: getHeaders(),
    cache: "no-store",
  });

  const data = await handleResponse(response);

  return {
    alerts: data.alerts || [],
    pagination: data.pagination || {
      total: 0,
      page: 1,
      limit: 10,
      totalPages: 0,
    },
  };
};

// GET SINGLE
export const getExpiryAlertById = async (id: string): Promise<ExpiryAlert> => {
  const response = await fetch(`${API_URL}/expiry-alerts/${id}`, {
    headers: getHeaders(),
    cache: "no-store",
  });

  const data = await handleResponse(response);
  return data.alert;
};

// UPDATE
export const updateExpiryAlert = async (
  id: string,
  payload: ExpiryAlertUpdateInput,
): Promise<ExpiryAlert> => {
  const response = await fetch(`${API_URL}/expiry-alerts/${id}`, {
    method: "PUT",
    headers: getHeaders(),
    body: JSON.stringify(payload),
  });

  const data = await handleResponse(response);
  return data.alert;
};

// DELETE
export const deleteExpiryAlert = async (id: string): Promise<void> => {
  const response = await fetch(`${API_URL}/expiry-alerts/${id}`, {
    method: "DELETE",
    headers: getHeaders(),
  });

  await handleResponse(response);
};

// SUMMARY
export const getExpiryAlertSummary = async (): Promise<ExpiryAlertSummary> => {
  const response = await fetch(`${API_URL}/expiry-alerts/summary`, {
    headers: getHeaders(),
    cache: "no-store",
  });

  const data = await handleResponse(response);

  return data.summary;
};

// GENERATE
export const generateExpiryAlerts = async () => {
  const response = await fetch(`${API_URL}/expiry-alerts/generate`, {
    method: "POST",
    headers: getHeaders(),
  });

  const data = await handleResponse(response);

  return data.result as {
    created: number;
    updated: number;
    skipped: number;
  };
};
