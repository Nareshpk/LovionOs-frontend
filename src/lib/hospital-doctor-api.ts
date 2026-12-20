import { API_URL } from "@/lib/api";

// =====================================================
// TYPES
// =====================================================

export type DoctorGender = "MALE" | "FEMALE" | "OTHER";

export type DoctorStatus = "ACTIVE" | "INACTIVE" | "ON_LEAVE";

export type DoctorCertificateType =
  | "MEDICAL_DEGREE"
  | "SPECIALIZATION"
  | "MEDICAL_REGISTRATION"
  | "EXPERIENCE"
  | "OTHER";

// =====================================================
// DEPARTMENT
// =====================================================

export interface DoctorDepartment {
  _id: string;
  departmentName: string;
  departmentCode: string;
}

// =====================================================
// DOCTOR CERTIFICATE
// =====================================================

export interface DoctorCertificate {
  _id: string;
  certificateName: string;
  certificateType: DoctorCertificateType;
  fileName: string;
  filePath: string;
  mimeType: string;
  fileSize: number;
  uploadedAt: string;
}

// =====================================================
// HOSPITAL DOCTOR
// =====================================================

export interface HospitalDoctor {
  _id: string;
  hospitalId?: string;

  departmentId?: string | DoctorDepartment | null;

  doctorCode: string;
  registrationNumber: string;

  firstName: string;
  lastName: string;

  gender: DoctorGender;
  dateOfBirth?: string | null;

  email: string;
  phone: string;
  alternatePhone?: string;

  qualification: string[];

  specialization: string;
  experienceYears: number;
  consultationFee: number;

  licenseNumber: string;
  joiningDate?: string | null;

  address?: string;
  city?: string;
  state?: string;
  pincode?: string;

  profileImage?: string | null;

  certificates: DoctorCertificate[];

  status: DoctorStatus;

  createdAt?: string;
  updatedAt?: string;
}

// =====================================================
// DOCTOR PAYLOAD
// =====================================================

export interface DoctorPayload {
  departmentId: string;

  doctorCode: string;
  registrationNumber: string;

  firstName: string;
  lastName: string;

  gender: DoctorGender;
  dateOfBirth?: string | null;

  email: string;
  phone: string;
  alternatePhone?: string;

  qualification: string[];

  specialization: string;
  experienceYears: number;
  consultationFee: number;

  licenseNumber: string;
  joiningDate?: string | null;

  address?: string;
  city?: string;
  state?: string;
  pincode?: string;

  status?: DoctorStatus;
}

// =====================================================
// CERTIFICATE UPLOAD
// =====================================================

export interface DoctorCertificateUpload {
  certificateName: string;
  certificateType: DoctorCertificateType;
  file: File;
}

// =====================================================
// DOCTOR UPLOAD OPTIONS
// =====================================================

export interface DoctorUploadOptions {
  profileImage?: File | null;
  certificates?: DoctorCertificateUpload[];
}

// =====================================================
// DOCTOR LOGIN CREDENTIALS
// =====================================================

export interface DoctorCredentials {
  username: string;
  password: string;
  userId: string;
}

// =====================================================
// API RESPONSES
// =====================================================

export interface DoctorListResponse {
  success: boolean;
  doctors: HospitalDoctor[];

  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface DoctorResponse {
  success: boolean;
  message?: string;
  doctor: HospitalDoctor;
}

export interface CreateDoctorResponse extends DoctorResponse {
  credentials: DoctorCredentials;
}

export interface DoctorDeleteResponse {
  success: boolean;
  message: string;
  doctor?: HospitalDoctor;
}

// =====================================================
// API URL
// =====================================================

const API_BASE_URL = API_URL.replace(/\/+$/, "");

// =====================================================
// AUTHENTICATION
// =====================================================

function getToken(): string {
  if (typeof window === "undefined") {
    return "";
  }

  return localStorage.getItem("pharmaos_token") || "";
}

// =====================================================
// API ERROR
// =====================================================

function getErrorMessage(data: any): string {
  let message = data?.message || data?.error || "Something went wrong. Please try again.";

  if (Array.isArray(data?.errors)) {
    const errors = data.errors
      .map((error: any) =>
        typeof error === "string" ? error : error?.message || error?.msg || JSON.stringify(error),
      )
      .filter(Boolean);

    if (errors.length > 0) {
      message += `: ${errors.join(", ")}`;
    }
  }

  return message;
}

// =====================================================
// API REQUEST HELPER
// Supports JSON and FormData
// =====================================================

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();

  const isFormData = typeof FormData !== "undefined" && options.body instanceof FormData;

  const headers = new Headers(options.headers);

  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  // Let the browser set multipart boundary automatically.
  if (isFormData) {
    headers.delete("Content-Type");
  } else if (options.body !== undefined && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(
    `${API_BASE_URL}${endpoint.startsWith("/") ? endpoint : `/${endpoint}`}`,
    {
      ...options,
      headers,
    },
  );

  // Unauthorized
  if (response.status === 401) {
    if (typeof window !== "undefined") {
      localStorage.removeItem("pharmaos_token");
      localStorage.removeItem("pharmaos_user");

      window.location.href = "/login";
    }

    throw new Error("Session expired. Please login again.");
  }

  // Parse JSON response safely
  const contentType = response.headers.get("content-type") || "";

  let data: any = {};

  if (contentType.includes("application/json")) {
    data = await response.json().catch(() => ({}));
  } else {
    const text = await response.text().catch(() => "");
    data = text ? { message: text } : {};
  }

  if (!response.ok || data?.success === false) {
    throw new Error(getErrorMessage(data));
  }

  return data as T;
}

// =====================================================
// BUILD DOCTOR FORMDATA
// =====================================================

function buildDoctorFormData(
  payload: Partial<DoctorPayload>,
  uploadOptions: DoctorUploadOptions = {},
): FormData {
  const formData = new FormData();

  // Doctor fields
  Object.entries(payload).forEach(([key, value]) => {
    if (value === undefined || value === null) {
      return;
    }

    if (key === "qualification") {
      formData.append(key, JSON.stringify(value));
      return;
    }

    formData.append(key, String(value));
  });

  // Profile image
  if (uploadOptions.profileImage) {
    formData.append("profileImage", uploadOptions.profileImage);
  }

  // Certificate metadata and files
  const certificates = uploadOptions.certificates || [];

  if (certificates.length > 0) {
    const metadata = certificates.map((certificate) => ({
      certificateName: certificate.certificateName,
      certificateType: certificate.certificateType,
    }));

    formData.append("certificatesMetadata", JSON.stringify(metadata));

    certificates.forEach((certificate) => {
      formData.append("certificates", certificate.file);
    });
  }

  return formData;
}

// =====================================================
// GET DOCTORS
// GET /api/hospital/doctors
// =====================================================

export async function getDoctors(
  params: {
    page?: number;
    limit?: number;
    search?: string;
    departmentId?: string;
    status?: DoctorStatus | "";
  } = {},
): Promise<DoctorListResponse> {
  const query = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      query.set(key, String(value));
    }
  });

  const queryString = query.toString();

  return request<DoctorListResponse>(`/hospital/doctors${queryString ? `?${queryString}` : ""}`, {
    method: "GET",
  });
}

// =====================================================
// GET DOCTOR BY ID
// GET /api/hospital/doctors/:id
// =====================================================

export async function getDoctorById(id: string): Promise<DoctorResponse> {
  return request<DoctorResponse>(`/hospital/doctors/${encodeURIComponent(id)}`, {
    method: "GET",
  });
}

// =====================================================
// CREATE DOCTOR
// POST /api/hospital/doctors
//
// Creates:
// 1. Doctor profile
// 2. HospitalUser login account
// 3. Temporary login credentials
// =====================================================

export async function createDoctor(
  payload: DoctorPayload,
  uploadOptions: DoctorUploadOptions = {},
): Promise<CreateDoctorResponse> {
  const formData = buildDoctorFormData(payload, uploadOptions);

  const result = await request<CreateDoctorResponse>("/hospital/doctors", {
    method: "POST",
    body: formData,
  });

  // Validate credentials returned by backend
  if (
    !result.credentials ||
    !result.credentials.username ||
    !result.credentials.password ||
    !result.credentials.userId
  ) {
    throw new Error("Doctor was created, but login credentials were not returned by the server.");
  }

  return result;
}

// =====================================================
// UPDATE DOCTOR
// PUT /api/hospital/doctors/:id
// =====================================================

export async function updateDoctor(
  id: string,
  payload: Partial<DoctorPayload>,
  uploadOptions: DoctorUploadOptions = {},
): Promise<DoctorResponse> {
  const formData = buildDoctorFormData(payload, uploadOptions);

  return request<DoctorResponse>(`/hospital/doctors/${encodeURIComponent(id)}`, {
    method: "PUT",
    body: formData,
  });
}

// =====================================================
// DEACTIVATE DOCTOR
// DELETE /api/hospital/doctors/:id
// =====================================================

export async function deactivateDoctor(id: string): Promise<DoctorDeleteResponse> {
  return request<DoctorDeleteResponse>(`/hospital/doctors/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}

// =====================================================
// DELETE DOCTOR CERTIFICATE
// DELETE /api/hospital/doctors/:id/certificates/:certificateId
// =====================================================

export async function deleteDoctorCertificate(
  doctorId: string,
  certificateId: string,
): Promise<DoctorResponse> {
  return request<DoctorResponse>(
    `/hospital/doctors/${encodeURIComponent(
      doctorId,
    )}/certificates/${encodeURIComponent(certificateId)}`,
    {
      method: "DELETE",
    },
  );
}
