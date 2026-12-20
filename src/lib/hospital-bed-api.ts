import { API_URL } from "@/lib/api";

// --------------------------------------------------
// Types
// --------------------------------------------------

export type BedType =
  | "GENERAL"
  | "PRIVATE"
  | "SEMI_PRIVATE"
  | "ICU"
  | "NICU"
  | "PICU"
  | "EMERGENCY"
  | "MATERNITY"
  | "ISOLATION"
  | "SPECIALITY";

export type BedStatus = "AVAILABLE" | "OCCUPIED" | "RESERVED" | "MAINTENANCE";

// --------------------------------------------------
// Ward
// --------------------------------------------------

export interface BedWard {
  _id: string;
  wardName: string;
  wardCode: string;
  wardType?: string;
  floor?: string;
}

// --------------------------------------------------
// Room
// --------------------------------------------------

export interface BedRoom {
  _id: string;
  roomNumber: string;
  roomType: string;
  floor: string;
  wardId: string | BedWard;
  status?: string;
}

// --------------------------------------------------
// Hospital Bed
// --------------------------------------------------

export interface HospitalBed {
  _id: string;

  hospitalId?: string;

  wardId: string | BedWard;

  // NEW: Room reference
  roomId: string | BedRoom;

  bedNumber: string;
  bedCode: string;

  bedType: BedType;

  // Kept for backward compatibility
  roomNumber?: string;

  floor: string;

  dailyCharge: number;

  status: BedStatus;

  notes?: string;

  createdAt?: string;
  updatedAt?: string;
}

// --------------------------------------------------
// Create / Update Payload
// --------------------------------------------------

export interface BedPayload {
  wardId: string;

  // NEW: Required Room ObjectId
  roomId: string;

  // Backend generates these automatically
  bedNumber?: string;
  bedCode?: string;

  bedType: BedType;

  // Backward compatibility
  roomNumber?: string;

  floor: string;

  dailyCharge?: number;

  status?: BedStatus;

  notes?: string;
}

// --------------------------------------------------
// API Response
// --------------------------------------------------

export interface BedPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface BedListResponse {
  success: boolean;
  beds: HospitalBed[];
  pagination?: BedPagination;
}

export interface BedResponse {
  success: boolean;
  message?: string;
  bed: HospitalBed;
}

export interface BedDeleteResponse {
  success: boolean;
  message?: string;
}

// --------------------------------------------------
// API Configuration
// --------------------------------------------------

const BASE_PATH = "/hospital/beds";

function getToken(): string {
  if (typeof window === "undefined") {
    return "";
  }

  return localStorage.getItem("pharmaos_token") || "";
}

// --------------------------------------------------
// Error Handler
// --------------------------------------------------

async function getErrorMessage(response: Response): Promise<string> {
  const data = await response.json().catch(() => ({}));

  let details = "";

  if (Array.isArray(data.errors)) {
    details = data.errors
      .map((error: unknown) => {
        if (typeof error === "string") {
          return error;
        }

        if (error && typeof error === "object") {
          const item = error as Record<string, unknown>;

          return String(item.message || item.field || "Invalid value");
        }

        return String(error);
      })
      .join(", ");
  }

  const message = data.message || data.error || response.statusText || "Request failed";

  return details ? `${message}: ${details}` : message;
}

// --------------------------------------------------
// Common API Request
// --------------------------------------------------

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const authToken = getToken();

  const headers = new Headers(options.headers);

  if (options.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  if (authToken) {
    headers.set("Authorization", `Bearer ${authToken}`);
  }

  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers,
  });

  // Unauthorized
  if (response.status === 401) {
    if (typeof window !== "undefined") {
      localStorage.removeItem("pharmaos_token");
      localStorage.removeItem("pharmaos_user");

      window.location.href = "/login";
    }

    throw new Error("Session expired. Please login again.");
  }

  // API error
  if (!response.ok) {
    throw new Error(await getErrorMessage(response));
  }

  const data = await response.json().catch(() => null);

  if (!data) {
    throw new Error("Invalid server response.");
  }

  if (data.success === false) {
    throw new Error(data.message || "Request failed.");
  }

  return data as T;
}

// --------------------------------------------------
// GET ALL BEDS
// --------------------------------------------------

export async function getBeds(
  params: {
    page?: number;
    limit?: number;
    search?: string;

    wardId?: string;

    // NEW: Room ID filter
    roomId?: string;

    roomNumber?: string;

    bedType?: BedType | "";

    status?: BedStatus | "";
  } = {},
): Promise<BedListResponse> {
  const query = new URLSearchParams();

  if (params.page) {
    query.set("page", String(params.page));
  }

  if (params.limit) {
    query.set("limit", String(params.limit));
  }

  if (params.search?.trim()) {
    query.set("search", params.search.trim());
  }

  if (params.wardId) {
    query.set("wardId", params.wardId);
  }

  // NEW: Send Room ObjectId
  if (params.roomId) {
    query.set("roomId", params.roomId);
  }

  // Existing Room Number filter
  if (params.roomNumber?.trim()) {
    query.set("roomNumber", params.roomNumber.trim());
  }

  if (params.bedType) {
    query.set("bedType", params.bedType);
  }

  if (params.status) {
    query.set("status", params.status);
  }

  const queryString = query.toString();

  return request<BedListResponse>(`${BASE_PATH}${queryString ? `?${queryString}` : ""}`);
}

// --------------------------------------------------
// GET BED BY ID
// --------------------------------------------------

export async function getBedById(id: string): Promise<BedResponse> {
  return request<BedResponse>(`${BASE_PATH}/${encodeURIComponent(id)}`);
}

// --------------------------------------------------
// CREATE BED
// --------------------------------------------------

export async function createBed(payload: BedPayload): Promise<BedResponse> {
  if (!payload.roomId) {
    throw new Error("Please select a valid room.");
  }

  const requestPayload = {
    ...payload,

    // Send Room ID
    roomId: payload.roomId,
  };

  // Remove generated fields from request
  delete requestPayload.bedNumber;
  delete requestPayload.bedCode;

  return request<BedResponse>(BASE_PATH, {
    method: "POST",
    body: JSON.stringify(requestPayload),
  });
}

// --------------------------------------------------
// UPDATE BED
// --------------------------------------------------

export async function updateBed(id: string, payload: Partial<BedPayload>): Promise<BedResponse> {
  if (payload.roomId !== undefined && !payload.roomId) {
    throw new Error("Please select a valid room.");
  }

  const requestPayload = {
    ...payload,
  };

  // Generated fields must not be changed
  delete requestPayload.bedNumber;
  delete requestPayload.bedCode;

  return request<BedResponse>(`${BASE_PATH}/${encodeURIComponent(id)}`, {
    method: "PUT",
    body: JSON.stringify(requestPayload),
  });
}

// --------------------------------------------------
// DELETE BED
// --------------------------------------------------

export async function deleteBed(id: string): Promise<BedDeleteResponse> {
  return request<BedDeleteResponse>(`${BASE_PATH}/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}
