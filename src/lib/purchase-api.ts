import { API_URL } from "./api";

export interface PurchaseItem {
  _id?: string;
  medicineId: string;
  medicineName?: string;
  batchNumber: string;
  expiryDate: string;
  quantity: number;
  freeQuantity: number;
  purchasePrice: number;
  sellingPrice: number;
  mrp: number;
  taxRate: number;
  discountAmount: number;
  lineTotal?: number;
}

export interface Purchase {
  _id: string;
  purchaseNumber: string;
  supplierName: string;
  supplierInvoiceNumber?: string;
  purchaseDate: string;
  items: PurchaseItem[];
  subtotal: number;
  taxAmount: number;
  discountAmount: number;
  grandTotal: number;
  paidAmount: number;
  paymentStatus: "unpaid" | "partial" | "paid";
  status: "draft" | "received" | "cancelled";
  notes?: string;
  receivedAt?: string;
  createdAt?: string;
}

export interface PurchaseInput {
  supplierName: string;
  supplierInvoiceNumber?: string;
  purchaseDate: string;
  discountAmount: number;
  paidAmount: number;
  notes?: string;
  items: PurchaseItem[];
}

export interface PurchaseFilters {
  search?: string;
  status?: string;
  paymentStatus?: string;
  page?: number;
  limit?: number;
}

export interface MedicineOption {
  _id: string;
  name: string;
  brand?: string;
  purchasePrice?: number;
  sellingPrice?: number;
  mrp?: number;
}

function getToken() {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("pharmaos_token");
}

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();

  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  if (response.status === 401) {
    localStorage.removeItem("pharmaos_token");
    localStorage.removeItem("pharmaos_user");
    window.location.href = "/login";
    throw new Error("Session expired. Please login again.");
  }

  const result = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(result.message || "Something went wrong");
  }

  return result as T;
}

export async function getPurchases(filters: PurchaseFilters = {}) {
  const params = new URLSearchParams();

  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== "") {
      params.set(key, String(value));
    }
  });

  return request<{
    success: boolean;
    purchases: Purchase[];
    pagination?: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
    };
  }>(`/purchases?${params.toString()}`);
}

export async function getPurchaseById(id: string) {
  return request<{
    success: boolean;
    purchase: Purchase;
  }>(`/purchases/${id}`);
}

export async function createPurchase(data: PurchaseInput) {
  return request<{
    success: boolean;
    message: string;
    purchase: Purchase;
  }>("/purchases", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function updatePurchase(id: string, data: Partial<PurchaseInput>) {
  return request<{
    success: boolean;
    message: string;
    purchase: Purchase;
  }>(`/purchases/${id}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
}

export async function deletePurchase(id: string) {
  return request<{
    success: boolean;
    message: string;
  }>(`/purchases/${id}`, {
    method: "DELETE",
  });
}

export async function receivePurchase(id: string) {
  return request<{
    success: boolean;
    message: string;
    purchase: Purchase;
  }>(`/purchases/${id}/receive`, {
    method: "POST",
  });
}

export async function getMedicineOptions(): Promise<MedicineOption[]> {
  const result = await request<{
    medicines?: MedicineOption[];
  }>("/medicines?page=1&limit=100");

  return result.medicines || [];
}
