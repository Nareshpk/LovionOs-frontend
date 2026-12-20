import { API_URL } from "@/lib/api";

export type AuditAction =
  | "CREATE" | "UPDATE" | "DELETE" | "VIEW"
  | "LOGIN" | "LOGOUT" | "EXPORT" | "APPROVE" | "REJECT" | "OTHER";

export type AuditStatus = "SUCCESS" | "FAILED";

export interface AuditChange {
  field: string;
  oldValue?: unknown;
  newValue?: unknown;
}

export interface AuditLog {
  _id: string;
  hospitalId: string;
  userId?: string;
  userName?: string;
  userEmail?: string;
  userRole?: string;
  action: AuditAction;
  module: string;
  entity?: string;
  entityId?: string;
  description: string;
  changes?: AuditChange[];
  method?: string;
  endpoint?: string;
  ipAddress?: string;
  userAgent?: string;
  status: AuditStatus;
  statusCode?: number;
  metadata?: Record<string, unknown>;
  createdAt: string;
  updatedAt?: string;
}

export interface AuditFilters {
  page?: number;
  limit?: number;
  search?: string;
  action?: string;
  module?: string;
  status?: string;
  userId?: string;
  startDate?: string;
  endDate?: string;
}

export interface AuditPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface AuditLogsResponse {
  success: boolean;
  logs: AuditLog[];
  pagination: AuditPagination;
}

export interface AuditSummary {
  total: number;
  successful: number;
  failed: number;
  actionSummary: Array<{ _id: string; count: number }>;
  recent: AuditLog[];
}

const BASE_URL = `${API_URL}/hospital/audit-logs`;

function authHeaders(): HeadersInit {
  const token =
    typeof window !== "undefined"
      ? localStorage.getItem("pharmaos_token")
      : null;

  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

async function request<T>(url: string): Promise<T> {
  const response = await fetch(url, {
    method: "GET",
    headers: authHeaders(),
    cache: "no-store",
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok || data?.success === false) {
    throw new Error(data?.message || `Request failed (${response.status})`);
  }

  return data as T;
}

export async function fetchAuditLogs(
  filters: AuditFilters = {}
): Promise<AuditLogsResponse> {
  const params = new URLSearchParams();

  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== null && String(value).trim() !== "") {
      params.set(key, String(value));
    }
  });

  const query = params.toString();
  return request<AuditLogsResponse>(`${BASE_URL}${query ? `?${query}` : ""}`);
}

export async function fetchAuditLogSummary(): Promise<{
  success: boolean;
  summary: AuditSummary;
}> {
  return request(`${BASE_URL}/summary`);
}

export async function fetchAuditLogById(id: string): Promise<{
  success: boolean;
  auditLog: AuditLog;
}> {
  return request(`${BASE_URL}/${encodeURIComponent(id)}`);
}
