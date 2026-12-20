import { API_URL } from "@/lib/api";

export interface Inventory {
  _id: string;
  medicineId:
    | string
    | {
        _id: string;
        name: string;
        brand?: string;
        genericName?: string;
        category?: string;
      };

  batchNumber: string;
  quantity: number;
  purchasePrice: number;
  sellingPrice: number;
  mrp: number;
  reorderLevel: number;
  expiryDate: string;
  receivedDate: string;
  supplierName?: string;
  notes?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface InventoryInput {
  medicineId: string;
  batchNumber: string;
  quantity: number;
  purchasePrice: number;
  sellingPrice: number;
  mrp: number;
  reorderLevel: number;
  expiryDate: string;
  receivedDate: string;
  supplierName?: string;
  notes?: string;
}

export interface InventoryResponse {
  success: boolean;
  message?: string;
  inventory?: Inventory | Inventory[];
  pagination?: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

async function inventoryRequest(
  endpoint: string,
  options: RequestInit = {},
): Promise<InventoryResponse> {
  const token = localStorage.getItem("pharmaos_token");

  if (!token) {
    window.location.href = "/login";
    throw new Error("Please login to continue");
  }

  const response = await fetch(`${API_URL}/inventory${endpoint}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/json",
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...options.headers,
    },
  });

  if (response.status === 401) {
    localStorage.removeItem("pharmaos_token");
    localStorage.removeItem("pharmaos_user");

    window.location.href = "/login";

    throw new Error("Session expired. Please login again.");
  }

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Inventory API request failed");
  }

  return data;
}

// GET ALL INVENTORY
export const getInventory = (page = 1, limit = 10, search = "", status = "") => {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  });

  if (search.trim()) params.set("search", search.trim());
  if (status) params.set("status", status);

  return inventoryRequest(`?${params.toString()}`);
};

// GET SINGLE INVENTORY
export const getInventoryById = (id: string) => inventoryRequest(`/${id}`);

// CREATE INVENTORY
export const createInventory = (data: InventoryInput) =>
  inventoryRequest("", {
    method: "POST",
    body: JSON.stringify(data),
  });

// UPDATE INVENTORY
export const updateInventory = (id: string, data: Partial<InventoryInput>) =>
  inventoryRequest(`/${id}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });

// DELETE INVENTORY
export const deleteInventory = (id: string) =>
  inventoryRequest(`/${id}`, {
    method: "DELETE",
  });
