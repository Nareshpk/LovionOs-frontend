import { API_URL } from "@/lib/api";

export type PatientGender = "MALE" | "FEMALE" | "OTHER";

export type PatientStatus = "ACTIVE" | "INACTIVE" | "DECEASED";

export type BloodGroup =
  | "A_POSITIVE"
  | "A_NEGATIVE"
  | "B_POSITIVE"
  | "B_NEGATIVE"
  | "AB_POSITIVE"
  | "AB_NEGATIVE"
  | "O_POSITIVE"
  | "O_NEGATIVE"
  | "UNKNOWN";

export interface EmergencyContact {
  name?: string;
  relationship?: string;
  phone?: string;
}

export interface PatientInsurance {
  provider?: string;
  policyNumber?: string;
  validUntil?: string | null;
}

export interface PatientInput {
  firstName: string;
  lastName: string;
  gender: PatientGender;
  dateOfBirth?: string | null;
  bloodGroup?: BloodGroup;
  phone: string;
  alternatePhone?: string;
  email?: string;
  address?: string;
  city?: string;
  state?: string;
  country?: string;
  pincode?: string;
  emergencyContact?: EmergencyContact;
  allergies?: string[];
  medicalConditions?: string[];
  currentMedications?: string[];
  insurance?: PatientInsurance;
  status?: PatientStatus;
}

export interface Patient extends PatientInput {
  _id: string;
  hospitalId: string;
  uhid: string;
  bloodGroup: BloodGroup;
  status: PatientStatus;
  createdAt: string;
  updatedAt: string;
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface PatientListResponse {
  success: boolean;
  message?: string;
  patients: Patient[];
  pagination: Pagination;
}

export interface PatientResponse {
  success: boolean;
  message: string;
  patient: Patient;
}

export interface PatientDeleteResponse {
  success: boolean;
  message: string;
}

export interface PatientQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: PatientStatus;
  gender?: PatientGender;
  bloodGroup?: BloodGroup;
}

const BASE_URL = `${API_URL}/hospital/patients`;

function getToken(): string {
  if (typeof window === "undefined") return "";

  return localStorage.getItem("pharmaos_token") || "";
}

async function request<T>(path: string = "", init: RequestInit = {}): Promise<T> {
  const token = getToken();

  const headers = new Headers(init.headers);

  if (!headers.has("Content-Type") && init.body) {
    headers.set("Content-Type", "application/json");
  }

  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  let response: Response;

  try {
    response = await fetch(`${BASE_URL}${path}`, {
      ...init,
      headers,
    });
  } catch {
    throw new Error("Unable to connect to server. Please check your internet or API server.");
  }

  if (response.status === 401) {
    if (typeof window !== "undefined") {
      localStorage.removeItem("pharmaos_token");
      localStorage.removeItem("pharmaos_user");
      window.location.href = "/login";
    }

    throw new Error("Session expired. Please login again.");
  }

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    const message = Array.isArray(data?.errors)
      ? data.errors.join(", ")
      : data?.message || data?.error || `Request failed with status ${response.status}`;

    throw new Error(message);
  }

  return data as T;
}

// GET: All patients with search, filters and pagination
export async function getPatients(params: PatientQueryParams = {}): Promise<PatientListResponse> {
  const query = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      query.set(key, String(value));
    }
  });

  const queryString = query.toString();

  return request<PatientListResponse>(queryString ? `?${queryString}` : "");
}

// GET: Patient by ID
export async function getPatientById(id: string): Promise<PatientResponse> {
  if (!id) {
    throw new Error("Patient ID is required.");
  }

  return request<PatientResponse>(`/${encodeURIComponent(id)}`);
}

// POST: Create patient
export async function createPatient(payload: PatientInput): Promise<PatientResponse> {
  return request<PatientResponse>("", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

// PUT: Update patient
export async function updatePatient(
  id: string,
  payload: Partial<PatientInput>,
): Promise<PatientResponse> {
  if (!id) {
    throw new Error("Patient ID is required.");
  }

  return request<PatientResponse>(`/${encodeURIComponent(id)}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

// DELETE: Deactivate patient (soft delete)
export async function deactivatePatient(id: string): Promise<PatientDeleteResponse> {
  if (!id) {
    throw new Error("Patient ID is required.");
  }

  return request<PatientDeleteResponse>(`/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}
