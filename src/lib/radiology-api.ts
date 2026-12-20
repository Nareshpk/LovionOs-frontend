import { API_URL } from "@/lib/api";

export type PageQuery = {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
  priority?: string;
  categoryId?: string;
  modality?: string;
  patientId?: string;
  orderId?: string;
  from?: string;
  to?: string;
};

export type RadiologyCategory = {
  _id: string;
  name: string;
  code?: string;
  description?: string;
  isActive: boolean;
};

export type RadiologyTest = {
  _id: string;
  categoryId: string | { _id: string; name: string; code?: string };
  name: string;
  code: string;
  modality: string;
  bodyPart?: string;
  description?: string;
  contrastRequired: boolean;
  preparationInstructions?: string;
  turnaroundTimeHours: number;
  price: number;
  isActive: boolean;
};

export type RadiologyOrderItem = {
  _id: string;
  testId: string;
  testName: string;
  testCode?: string;
  modality: string;
  price: number;
  status: string;
};

export type RadiologyOrder = {
  _id: string;
  orderNumber: string;
  patientId: string;
  patientName: string;
  patientCode?: string;
  doctorId?: string;
  doctorName?: string;
  source: string;
  priority: string;
  status: string;
  clinicalIndication?: string;
  notes?: string;
  items: RadiologyOrderItem[];
  totalAmount: number;
  createdAt: string;
};

export type RadiologyAppointment = {
  _id: string;
  orderId: string;
  appointmentNumber: string;
  patientName: string;
  scheduledAt: string;
  modality: string;
  roomName?: string;
  technicianName?: string;
  status: string;
  notes?: string;
};

export type RadiologyResult = {
  _id: string;
  orderId: string;
  orderItemId: string;
  testName: string;
  patientName: string;
  findings?: string;
  impression?: string;
  reportText?: string;
  imageUrls?: string[];
  status: string;
  reportedAt?: string;
  createdAt?: string;
};

export type PatientOption = {
  _id: string;
  firstName?: string;
  lastName?: string;
  name?: string;
  patientName?: string;
  uhid?: string;
  phone?: string;
};

export type DoctorOption = {
  _id: string;
  firstName?: string;
  lastName?: string;
  name?: string;
  doctorName?: string;
  specialization?: string;
};

type ApiEnvelope<T> = { success: boolean; message?: string; data: T };

function token() {
  if (typeof window === "undefined") return "";
  return localStorage.getItem("pharmaos_token") || "";
}

export async function radiologyRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const authToken = token();
  const response = await fetch(`${API_URL}/hospital/radiology${path}`, {
    ...options,
    cache: "no-store",
    headers: {
      Accept: "application/json",
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
      ...(options.headers || {}),
    },
  });

  const json = await response.json().catch(() => null);
  if (response.status === 401) {
    localStorage.removeItem("pharmaos_token");
    localStorage.removeItem("pharmaos_user");
    if (typeof window !== "undefined") window.location.href = "/login";
    throw new Error("Session expired. Please login again.");
  }
  if (!response.ok || json?.success === false) {
    throw new Error(json?.message || json?.Message || `Request failed (${response.status})`);
  }
  return json as T;
}

const body = (value: unknown) => JSON.stringify(value);

export const radiologyApi = {
  dashboard: () => radiologyRequest<ApiEnvelope<any>>("/dashboard"),
  categories: (query: PageQuery = {}) => {
    const params = new URLSearchParams();
    if (query.search) params.set("search", query.search);
    if (query.activeOnly) params.set("activeOnly", "true");
    return radiologyRequest<ApiEnvelope<RadiologyCategory[]>>(`/categories?${params}`);
  },
  createCategory: (value: Partial<RadiologyCategory>) =>
    radiologyRequest<ApiEnvelope<RadiologyCategory>>("/categories", {
      method: "POST",
      body: body(value),
    }),
  updateCategory: (id: string, value: Partial<RadiologyCategory>) =>
    radiologyRequest<ApiEnvelope<RadiologyCategory>>(`/categories/${id}`, {
      method: "PATCH",
      body: body(value),
    }),
  tests: (query: PageQuery = {}) => {
    const params = new URLSearchParams();
    Object.entries(query).forEach(([key, value]) => {
      if (value !== undefined && value !== "") params.set(key, String(value));
    });
    return radiologyRequest<ApiEnvelope<{ items: RadiologyTest[]; pagination: any }>>(
      `/tests?${params}`,
    );
  },
  createTest: (value: Record<string, unknown>) =>
    radiologyRequest<ApiEnvelope<RadiologyTest>>("/tests", { method: "POST", body: body(value) }),
  updateTest: (id: string, value: Record<string, unknown>) =>
    radiologyRequest<ApiEnvelope<RadiologyTest>>(`/tests/${id}`, {
      method: "PATCH",
      body: body(value),
    }),
  orders: (query: PageQuery = {}) => {
    const params = new URLSearchParams();
    Object.entries(query).forEach(([key, value]) => {
      if (value !== undefined && value !== "") params.set(key, String(value));
    });
    return radiologyRequest<ApiEnvelope<{ items: RadiologyOrder[]; pagination: any }>>(
      `/orders?${params}`,
    );
  },
  createOrder: (value: Record<string, unknown>) =>
    radiologyRequest<ApiEnvelope<RadiologyOrder>>("/orders", { method: "POST", body: body(value) }),
  order: (id: string) => radiologyRequest<ApiEnvelope<any>>(`/orders/${id}`),
  updateOrderStatus: (id: string, status: string) =>
    radiologyRequest<ApiEnvelope<RadiologyOrder>>(`/orders/${id}/status`, {
      method: "PATCH",
      body: body({ status }),
    }),
  appointments: (query: PageQuery = {}) => {
    const params = new URLSearchParams();
    Object.entries(query).forEach(([key, value]) => {
      if (value !== undefined && value !== "") params.set(key, String(value));
    });
    return radiologyRequest<ApiEnvelope<{ items: RadiologyAppointment[]; pagination: any }>>(
      `/appointments?${params}`,
    );
  },
  createAppointment: (value: Record<string, unknown>) =>
    radiologyRequest<ApiEnvelope<RadiologyAppointment>>("/appointments", {
      method: "POST",
      body: body(value),
    }),
  updateAppointment: (id: string, value: Record<string, unknown>) =>
    radiologyRequest<ApiEnvelope<RadiologyAppointment>>(`/appointments/${id}`, {
      method: "PATCH",
      body: body(value),
    }),
  results: (query: PageQuery = {}) => {
    const params = new URLSearchParams();
    Object.entries(query).forEach(([key, value]) => {
      if (value !== undefined && value !== "") params.set(key, String(value));
    });
    return radiologyRequest<ApiEnvelope<{ items: RadiologyResult[]; pagination: any }>>(
      `/results?${params}`,
    );
  },
  saveResult: (value: Record<string, unknown>) =>
    radiologyRequest<ApiEnvelope<RadiologyResult>>("/results", {
      method: "POST",
      body: body(value),
    }),
  finalizeResult: (id: string) =>
    radiologyRequest<ApiEnvelope<RadiologyResult>>(`/results/${id}/finalize`, {
      method: "PATCH",
      body: "{}",
    }),
};

export function unwrapRadiologyList<T>(value: any): T[] {
  if (Array.isArray(value)) return value;

  // Patient and doctor APIs return named arrays at the response root:
  // { success: true, patients: [...] } / { success: true, doctors: [...] }
  if (Array.isArray(value?.patients)) return value.patients;
  if (Array.isArray(value?.doctors)) return value.doctors;

  // Support common API response envelopes used by the other modules.
  if (Array.isArray(value?.data)) return value.data;
  if (Array.isArray(value?.items)) return value.items;
  if (Array.isArray(value?.data?.items)) return value.data.items;
  if (Array.isArray(value?.data?.patients)) return value.data.patients;
  if (Array.isArray(value?.data?.doctors)) return value.data.doctors;

  return [];
}

export function displayPerson(
  value: PatientOption | DoctorOption | string | undefined,
  fallback = "—",
) {
  if (!value) return fallback;
  if (typeof value === "string") return value;
  return (
    [value.firstName, value.lastName].filter(Boolean).join(" ") ||
    value.name ||
    value.patientName ||
    value.doctorName ||
    fallback
  );
}
