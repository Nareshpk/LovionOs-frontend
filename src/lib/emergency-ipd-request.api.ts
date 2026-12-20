const API_BASE_URL = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api").replace(
  /\/+$/,
  "",
);

const REQUEST_URL = `${API_BASE_URL}/hospital/emergency-ipd-requests`;

function getToken() {
  if (typeof window === "undefined") return "";
  return localStorage.getItem("pharmaos_token") || "";
}

async function request<T>(url: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers);
  headers.set("Accept", "application/json");

  if (options.body) {
    headers.set("Content-Type", "application/json");
  }

  const token = getToken();
  if (token) headers.set("Authorization", `Bearer ${token}`);

  const response = await fetch(url, {
    ...options,
    headers,
    cache: "no-store",
  });

  const result = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(result?.message || `Request failed (${response.status})`);
  }

  return result as T;
}

export type EmergencyIPDRequestStatus = "PENDING" | "ACCEPTED" | "REJECTED" | "COMPLETED";

export interface EmergencyIPDRequest {
  _id: string;
  emergencyId: any;
  patientId: any;
  doctorId?: any;
  reason: string;
  status: EmergencyIPDRequestStatus;
  ipdAdmissionId?: string | null;
  rejectionReason?: string;
  requestedAt: string;
  reviewedAt?: string | null;
}

export interface APIResponse<T> {
  success: boolean;
  message?: string;
  data: T;
}

export async function createEmergencyIPDRequest(emergencyId: string, reason?: string) {
  return request<APIResponse<EmergencyIPDRequest>>(REQUEST_URL, {
    method: "POST",
    body: JSON.stringify({ emergencyId, reason }),
  });
}

export async function getEmergencyIPDRequests(status = "PENDING") {
  return request<APIResponse<EmergencyIPDRequest[]>>(
    `${REQUEST_URL}?status=${encodeURIComponent(status)}`,
  );
}

export async function getEmergencyIPDRequestById(id: string) {
  return request<APIResponse<EmergencyIPDRequest>>(`${REQUEST_URL}/${encodeURIComponent(id)}`);
}

export async function acceptEmergencyIPDRequest(id: string) {
  return request<APIResponse<EmergencyIPDRequest>>(
    `${REQUEST_URL}/${encodeURIComponent(id)}/accept`,
    { method: "PATCH" },
  );
}

export async function rejectEmergencyIPDRequest(id: string, rejectionReason: string) {
  return request<APIResponse<EmergencyIPDRequest>>(
    `${REQUEST_URL}/${encodeURIComponent(id)}/reject`,
    {
      method: "PATCH",
      body: JSON.stringify({ rejectionReason }),
    },
  );
}

export async function getRequestByEmergency(emergencyId: string) {
  return request<APIResponse<EmergencyIPDRequest | null>>(
    `${REQUEST_URL}/by-emergency/${encodeURIComponent(emergencyId)}`,
  );
}
