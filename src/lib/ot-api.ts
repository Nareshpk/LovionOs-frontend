const API_URL = (process.env.NEXT_PUBLIC_API_URL || "").replace(/\/$/, "");
const BASE = `${API_URL}/hospital/ot`;

function getToken() {
  if (typeof window === "undefined") return "";

  return localStorage.getItem("pharmaos_token") || localStorage.getItem("token") || "";
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();

  const response = await fetch(`${BASE}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
    cache: "no-store",
  });

  const payload = await response.json().catch(() => ({}));

  if (!response.ok || payload?.success === false) {
    throw new Error(payload?.message || `Request failed (${response.status})`);
  }

  return (payload?.data ?? payload) as T;
}

export interface OTRoom {
  _id: string;
  roomNumber: string;
  roomName: string;
  floor?: string;
  roomType: string;
  equipment: string[];
  notes?: string;
  status: "AVAILABLE" | "OCCUPIED" | "MAINTENANCE" | "CLEANING";
  isActive: boolean;
  createdAt?: string;
}

export interface OTRoomInput {
  roomNumber: string;
  roomName: string;
  floor?: string;
  roomType: string;
  equipment: string[];
  notes?: string;
}

export interface OTPageResult {
  items: OTRoom[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export const otApi = {
  rooms: (query = "") => request<OTPageResult>(`/rooms${query}`),

  room: (id: string) => request<OTRoom>(`/rooms/${id}`),

  createRoom: (body: OTRoomInput) =>
    request<OTRoom>("/rooms", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  updateRoom: (id: string, body: Partial<OTRoomInput>) =>
    request<OTRoom>(`/rooms/${id}`, {
      method: "PATCH",
      body: JSON.stringify(body),
    }),

  updateRoomStatus: (id: string, status: string) =>
    request<OTRoom>(`/rooms/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    }),

  deactivateRoom: (id: string) =>
    request<OTRoom>(`/rooms/${id}`, {
      method: "DELETE",
    }),
};
