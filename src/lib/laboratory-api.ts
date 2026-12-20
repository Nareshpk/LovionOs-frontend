import { API_URL } from "@/lib/api";

export type LabCategory = { _id: string; name: string; description?: string; isActive: boolean };
export type LabTest = {
  _id: string;
  name: string;
  code: string;
  categoryId: LabCategory | string;
  specimen: string;
  turnaroundTimeHours: number;
  price: number;
  unit?: string;
  referenceRange?: string;
  isActive: boolean;
};
export type LabOrderItem = {
  _id: string;
  testId: string;
  testName: string;
  testCode: string;
  price: number;
  result: string;
  unit: string;
  referenceRange: string;
  resultStatus: string;
  interpretation?: string;
  remarks?: string;
};
export type LabOrder = {
  _id: string;
  orderNumber: string;
  patientName: string;
  patientCode?: string;
  doctorName?: string;
  source: string;
  priority: string;
  status: string;
  sampleType?: string;
  items: LabOrderItem[];
  totalAmount: number;
  createdAt: string;
};
export type LabDashboard = {
  summary: {
    totalTests: number;
    activeTests: number;
    totalCategories: number;
    todayOrders: number;
    pendingOrders: number;
    processingOrders: number;
    completedOrders: number;
    urgentOrders: number;
  };
  recentOrders: LabOrder[];
};

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = typeof window !== "undefined" ? localStorage.getItem("pharmaos_token") : null;
  const response = await fetch(`${API_URL}/hospital/laboratory${path}`, {
    ...options,
    cache: "no-store",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });
  const json = await response.json().catch(() => ({}));
  if (!response.ok || json.success === false) throw new Error(json.message || "Request failed");
  return json.data as T;
}
const body = (data: unknown) => JSON.stringify(data);
export const laboratoryApi = {
  dashboard: () => request<LabDashboard>("/dashboard"),
  categories: () => request<LabCategory[]>("/categories"),
  createCategory: (data: Partial<LabCategory>) =>
    request<LabCategory>("/categories", { method: "POST", body: body(data) }),
  updateCategory: (id: string, data: Partial<LabCategory>) =>
    request<LabCategory>(`/categories/${id}`, { method: "PATCH", body: body(data) }),
  tests: (search = "") => request<LabTest[]>(`/tests?search=${encodeURIComponent(search)}`),
  createTest: (data: Record<string, unknown>) =>
    request<LabTest>("/tests", { method: "POST", body: body(data) }),
  updateTest: (id: string, data: Record<string, unknown>) =>
    request<LabTest>(`/tests/${id}`, { method: "PATCH", body: body(data) }),
  orders: (search = "", status = "") =>
    request<LabOrder[]>(
      `/orders?search=${encodeURIComponent(search)}&status=${encodeURIComponent(status)}`,
    ),
  createOrder: (data: Record<string, unknown>) =>
    request<LabOrder>("/orders", { method: "POST", body: body(data) }),
  updateStatus: (id: string, status: string, sampleCollectedBy = "") =>
    request<LabOrder>(`/orders/${id}/status`, {
      method: "PATCH",
      body: body({ status, sampleCollectedBy }),
    }),
  saveResults: (id: string, results: unknown[]) =>
    request<LabOrder>(`/orders/${id}/results`, { method: "PATCH", body: body({ results }) }),
};
