import { API_URL } from "@/lib/api";

// ------------------------------------------------------
// Types
// ------------------------------------------------------

export type NurseStatus = "ACTIVE" | "INACTIVE" | "ON_LEAVE";
export type NurseGender = "MALE" | "FEMALE" | "OTHER";
export type NurseShift = "MORNING" | "EVENING" | "NIGHT" | "ROTATIONAL";

export type EmploymentType = "FULL_TIME" | "PART_TIME" | "CONTRACT" | "TEMPORARY";

export type NurseCertificateType =
  | "NURSING_CERTIFICATE"
  | "REGISTRATION_CERTIFICATE"
  | "EXPERIENCE_CERTIFICATE"
  | "EDUCATION_CERTIFICATE"
  | "OTHER";

export interface NurseCertificate {
  _id?: string;
  certificateName: string;
  certificateType: NurseCertificateType;
  fileName: string;
  filePath: string;
  mimeType: string;
  fileSize: number;
  uploadedAt?: string;
}

export interface NurseDepartment {
  _id: string;
  departmentName: string;
  departmentCode?: string;
}

export interface NurseWard {
  _id: string;
  wardName: string;
  wardCode?: string;
}

export interface Nurse {
  _id: string;
  hospitalId?: string;

  nurseId: string;
  registrationNumber: string;

  firstName: string;
  lastName: string;
  gender: NurseGender;

  dateOfBirth?: string | null;

  qualification: string[];
  specialization?: string;
  experienceYears: number;

  phone: string;
  alternatePhone?: string;
  email?: string;

  address?: string;
  city?: string;
  state?: string;
  pincode?: string;

  departmentId?: NurseDepartment | string | null;
  wardId?: NurseWard | string | null;

  joiningDate?: string | null;

  shift: NurseShift;
  employmentType: EmploymentType;
  status: NurseStatus;

  profileImage?: string | null;
  certificates?: NurseCertificate[];

  createdAt?: string;
  updatedAt?: string;
}

export type NursePayload = Omit<
  Nurse,
  | "_id"
  | "hospitalId"
  | "nurseId"
  | "createdAt"
  | "updatedAt"
  | "departmentId"
  | "wardId"
  | "profileImage"
  | "certificates"
> & {
  departmentId?: string;
  wardId?: string;
};

export interface NurseCertificateUpload {
  certificateName: string;
  certificateType: NurseCertificateType;
  file: File;
}

export interface NurseUploadOptions {
  profileImage?: File | null;
  certificates?: NurseCertificateUpload[];
}

export interface NurseCredentials {
  username: string;
  password: string;
  userId: string;
}

export interface NursePagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface NurseListResponse {
  success: boolean;
  nurses: Nurse[];
  pagination: NursePagination;
}

export interface NurseResponse {
  success: boolean;
  nurse: Nurse;
}

export interface CreateNurseResponse {
  success: boolean;
  message: string;
  nurse: Nurse;
  credentials: NurseCredentials;
}

export interface UpdateNurseResponse {
  success: boolean;
  message: string;
  nurse: Nurse;
}

export interface NurseDeactivateResponse {
  success: boolean;
  message: string;
}

// ------------------------------------------------------
// API Configuration
// ------------------------------------------------------

const NURSE_API_URL = `${API_URL.replace(/\/+$/, "")}/hospital/nurses`;

const TOKEN_KEY = "pharmaos_token";
const USER_KEY = "pharmaos_user";

// ------------------------------------------------------
// Authentication Headers
// ------------------------------------------------------

function authHeaders(isFormData = false): Headers {
  const headers = new Headers();

  if (!isFormData) {
    headers.set("Content-Type", "application/json");
  }

  if (typeof window !== "undefined") {
    const token = localStorage.getItem(TOKEN_KEY);

    if (token) {
      headers.set("Authorization", `Bearer ${token}`);
    }
  }

  return headers;
}

// ------------------------------------------------------
// Common API Request
// ------------------------------------------------------

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const isFormData = typeof FormData !== "undefined" && options.body instanceof FormData;

  const headers = authHeaders(isFormData);

  if (options.headers) {
    const customHeaders = new Headers(options.headers);

    customHeaders.forEach((value, key) => {
      headers.set(key, value);
    });
  }

  // Browser must set multipart boundary automatically.
  if (isFormData) {
    headers.delete("Content-Type");
  }

  const response = await fetch(`${NURSE_API_URL}${path}`, {
    ...options,
    headers,
  });

  if (response.status === 401) {
    if (typeof window !== "undefined") {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
      window.location.href = "/login";
    }

    throw new Error("Session expired. Please login again.");
  }

  const contentType = response.headers.get("content-type") || "";

  let data: any = {};

  if (contentType.includes("application/json")) {
    data = await response.json().catch(() => ({}));
  } else {
    const responseText = await response.text().catch(() => "");
    data = responseText ? { message: responseText } : {};
  }

  if (!response.ok) {
    const errorMessage =
      data?.message ||
      data?.error ||
      data?.errors?.join?.(", ") ||
      `Request failed with status ${response.status}`;

    throw new Error(errorMessage);
  }

  return data as T;
}

// ------------------------------------------------------
// Build Nurse FormData
// ------------------------------------------------------

function buildNurseFormData(
  payload: Partial<NursePayload>,
  uploads: NurseUploadOptions = {},
): FormData {
  const formData = new FormData();

  Object.entries(payload).forEach(([key, value]) => {
    if (value === undefined || value === null) {
      return;
    }

    if (key === "qualification") {
      formData.append("qualification", JSON.stringify(value));
      return;
    }

    if (Array.isArray(value)) {
      formData.append(key, JSON.stringify(value));
      return;
    }

    formData.append(key, String(value));
  });

  // Profile image
  if (uploads.profileImage) {
    formData.append("profileImage", uploads.profileImage);
  }

  // Certificate metadata
  const certificates = uploads.certificates || [];

  if (certificates.length > 0) {
    const metadata = certificates.map((certificate) => ({
      certificateName: certificate.certificateName,
      certificateType: certificate.certificateType,
    }));

    formData.append("certificatesMetadata", JSON.stringify(metadata));

    // Each file must have a matching metadata entry.
    certificates.forEach((certificate) => {
      formData.append("certificates", certificate.file);
    });
  }

  return formData;
}

// ------------------------------------------------------
// GET Nurses
// ------------------------------------------------------

export interface NurseFilters {
  page?: number;
  limit?: number;
  search?: string;
  status?: NurseStatus | "";
  gender?: NurseGender | "";
  shift?: NurseShift | "";
  departmentId?: string;
  wardId?: string;
}

export async function getNurses(params: NurseFilters = {}): Promise<NurseListResponse> {
  const query = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      query.set(key, String(value));
    }
  });

  const queryString = query.toString();

  return request<NurseListResponse>(queryString ? `?${queryString}` : "");
}

// ------------------------------------------------------
// GET Nurse By ID
// ------------------------------------------------------

export async function getNurse(id: string): Promise<NurseResponse> {
  if (!id) {
    throw new Error("Nurse ID is required.");
  }

  return request<NurseResponse>(`/${encodeURIComponent(id)}`);
}

// ------------------------------------------------------
// CREATE Nurse
// ------------------------------------------------------

export async function createNurse(
  payload: Partial<NursePayload>,
  uploads: NurseUploadOptions = {},
): Promise<CreateNurseResponse> {
  const formData = buildNurseFormData(payload, uploads);

  const response = await request<CreateNurseResponse>("", {
    method: "POST",
    body: formData,
  });

  if (!response.nurse) {
    throw new Error("Nurse was created, but the nurse details were not returned.");
  }

  if (!response.credentials?.username || !response.credentials?.password) {
    throw new Error("Nurse was created, but login credentials were not returned by the API.");
  }

  return response;
}

// ------------------------------------------------------
// UPDATE Nurse
// ------------------------------------------------------

export async function updateNurse(
  id: string,
  payload: Partial<NursePayload>,
  uploads: NurseUploadOptions = {},
): Promise<UpdateNurseResponse> {
  if (!id) {
    throw new Error("Nurse ID is required.");
  }

  const formData = buildNurseFormData(payload, uploads);

  return request<UpdateNurseResponse>(`/${encodeURIComponent(id)}`, {
    method: "PUT",
    body: formData,
  });
}

// ------------------------------------------------------
// DEACTIVATE Nurse
// Backend route: PATCH /:id/deactivate
// ------------------------------------------------------

export async function deactivateNurse(id: string): Promise<NurseDeactivateResponse> {
  if (!id) {
    throw new Error("Nurse ID is required.");
  }

  return request<NurseDeactivateResponse>(`/${encodeURIComponent(id)}/deactivate`, {
    method: "PATCH",
  });
}

// Backward-compatible function name.
// This performs a soft deactivation, NOT permanent deletion.
export async function deleteNurse(id: string): Promise<NurseDeactivateResponse> {
  return deactivateNurse(id);
}
