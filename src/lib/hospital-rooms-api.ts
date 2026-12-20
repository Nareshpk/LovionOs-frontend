export type RoomType = "GENERAL" | "PRIVATE" | "SEMI_PRIVATE" | "ICU" | "OTHER";
export type RoomStatus = "ACTIVE" | "INACTIVE";

export interface WardOption {
  _id: string;
  wardName?: string;
  wardCode?: string;
  floor?: string;
  status?: string;
}

export interface HospitalRoom {
  _id: string;
  wardId: WardOption | string;
  roomNumber: string;
  roomType: RoomType;
  floor: string;
  description?: string;
  status: RoomStatus;
  createdAt?: string;
  updatedAt?: string;
}

export interface RoomPayload {
  wardId: string;
  roomNumber: string;
  roomType: RoomType;
  floor: string;
  description: string;
}

export interface RoomListResponse {
  success?: boolean;
  data?: HospitalRoom[];
  rooms?: HospitalRoom[];
  pagination?: {
    total?: number;
    page?: number;
    limit?: number;
    totalPages?: number;
  };
  total?: number;
}

const API_URL = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api").replace(/\/$/, "");
const TOKEN_KEY = "pharmaos_token";

function getAuthHeaders(): HeadersInit {
  const token = typeof window !== "undefined" ? localStorage.getItem(TOKEN_KEY) : null;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      ...getAuthHeaders(),
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...options.headers,
    },
    cache: "no-store",
  });

  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    const validationMessage = Array.isArray(result.errors) ? result.errors.join(", ") : "";
    throw new Error(result.message || validationMessage || `API request failed (${response.status})`);
  }
  return result as T;
}

export async function getHospitalWards(): Promise<WardOption[]> {
  const result = await request<any>("/hospital/wards?limit=100&status=ACTIVE");
  const list = Array.isArray(result)
    ? result
    : result.wards || result.data || result.results || [];
  return list.filter((ward: WardOption) => ward.status !== "INACTIVE");
}

export async function getHospitalRooms(params: {
  page?: number;
  limit?: number;
  search?: string;
  wardId?: string;
  status?: string;
} = {}): Promise<RoomListResponse> {
  const query = new URLSearchParams({
    page: String(params.page || 1),
    limit: String(params.limit || 10),
  });
  if (params.search?.trim()) query.set("search", params.search.trim());
  if (params.wardId) query.set("wardId", params.wardId);
  if (params.status) query.set("status", params.status);
  return request<RoomListResponse>(`/hospital/rooms?${query.toString()}`);
}

export async function createHospitalRoom(payload: RoomPayload) {
  return request<{ success: boolean; room: HospitalRoom }>("/hospital/rooms", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function updateHospitalRoom(roomId: string, payload: RoomPayload) {
  return request<{ success: boolean; room: HospitalRoom }>(`/hospital/rooms/${roomId}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export async function deactivateHospitalRoom(roomId: string) {
  return request<{ success: boolean; room: HospitalRoom }>(`/hospital/rooms/${roomId}`, {
    method: "DELETE",
  });
}
