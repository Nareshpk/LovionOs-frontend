import { API_URL } from "@/lib/api";

const TOKEN_KEY = "pharmaos_token";
const USER_KEY = "pharmaos_user";

// =====================================================
// TYPES
// =====================================================

export type PrescriptionStatus = "DRAFT" | "ACTIVE" | "COMPLETED" | "CANCELLED";

export type FoodTiming = "BEFORE_FOOD" | "AFTER_FOOD" | "WITH_FOOD" | "ANY_TIME";

export interface PrescriptionMedicine {
  _id?: string;
  medicineId?: string;
  medicineName: string;
  genericName?: string;
  strength?: string;
  dosage: string;
  route?: string;
  frequency: string;
  durationDays: number;
  quantity: number;
  foodTiming: FoodTiming;
  instructions?: string;
}

export interface PrescriptionPayload {
  consultationId: string;
  patientId: string;
  doctorId: string;
  prescriptionDate?: string;
  diagnosis?: string[];
  medicines: PrescriptionMedicine[];
  generalInstructions?: string;
  followUpDate?: string;
  status?: PrescriptionStatus;
}

export interface Prescription {
  _id: string;
  prescriptionNumber: string;
  prescriptionDate: string;
  consultationId: any;
  patientId: any;
  doctorId: any;
  diagnosis: string[];
  medicines: PrescriptionMedicine[];
  generalInstructions?: string;
  followUpDate?: string;
  status: PrescriptionStatus;
  createdAt?: string;
  updatedAt?: string;
}

export interface Pagination {
  currentPage?: number;
  pageSize?: number;
  totalRecords?: number;
  totalPages?: number;
  page?: number;
  limit?: number;
  total?: number;
}

export interface PaginatedPrescriptions {
  data: Prescription[];
  pagination: Pagination;
}

// =====================================================
// MASTER DATA TYPES
// =====================================================

export interface PatientOption {
  _id: string;
  name?: string;
  patientName?: string;
  firstName?: string;
  lastName?: string;
  uhid?: string;
  email?: string;
  phone?: string;
  phoneNumber?: string;
  [key: string]: any;
}

export interface DoctorOption {
  _id: string;
  name?: string;
  doctorName?: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  phone?: string;
  specialization?: string;
  departmentName?: string;
  [key: string]: any;
}

export interface ConsultationOption {
  _id: string;
  consultationNumber?: string;
  patientId?: string | PatientOption;
  doctorId?: string | DoctorOption;
  departmentId?: string | object;
  consultationDate?: string;
  diagnosis?: string | string[];
  [key: string]: any;
}

export interface PrescriptionMasterData {
  consultations: ConsultationOption[];
  patients: PatientOption[];
  doctors: DoctorOption[];
}

// =====================================================
// MEDICINE TYPES
// =====================================================

export interface MedicineOption {
  _id: string;
  name: string;
  brand?: string;
  genericName?: string;
  strength?: string;
  dosageForm?: string;
  category?: string;
  purchasePrice?: number;
  sellingPrice?: number;
  mrp?: number;
  [key: string]: any;
}

// =====================================================
// AUTH
// =====================================================

function getToken(): string {
  if (typeof window === "undefined") return "";

  return localStorage.getItem(TOKEN_KEY) || "";
}

function handleUnauthorized(): never {
  if (typeof window !== "undefined") {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    window.location.href = "/login";
  }

  throw new Error("Session expired. Please login again.");
}

// =====================================================
// COMMON API REQUEST
// =====================================================

async function apiRequest<T>(url: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();

  const response = await fetch(url, {
    ...options,
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
    cache: "no-store",
  });

  if (response.status === 401) {
    return handleUnauthorized();
  }

  const result = await response.json().catch(() => ({}));

  if (!response.ok || result.success === false) {
    throw new Error(
      result.message || result.errors?.join(", ") || "Something went wrong. Please try again.",
    );
  }

  return result as T;
}

// =====================================================
// RESPONSE NORMALIZATION
// =====================================================

function normalizeList<T = any>(response: any, keys: string[]): T[] {
  if (Array.isArray(response)) {
    return response;
  }

  if (!response || typeof response !== "object") {
    return [];
  }

  for (const key of keys) {
    if (Array.isArray(response[key])) {
      return response[key];
    }
  }

  if (Array.isArray(response.data)) {
    return response.data;
  }

  if (response.data && typeof response.data === "object") {
    for (const key of keys) {
      if (Array.isArray(response.data[key])) {
        return response.data[key];
      }
    }

    if (Array.isArray(response.data.items)) {
      return response.data.items;
    }

    if (Array.isArray(response.data.results)) {
      return response.data.results;
    }
  }

  if (Array.isArray(response.results)) {
    return response.results;
  }

  if (Array.isArray(response.items)) {
    return response.items;
  }

  return [];
}

function normalizeId<T extends { _id?: string; id?: string }>(items: T[]): T[] {
  return items
    .map((item) => ({
      ...item,
      _id: String(item._id || item.id || ""),
    }))
    .filter((item) => item._id);
}

// =====================================================
// PRESCRIPTION CRUD
// =====================================================

const PRESCRIPTION_URL = `${API_URL}/hospital/prescriptions`;

// GET ALL PRESCRIPTIONS

export async function getPrescriptions(
  params: {
    page?: number;
    limit?: number;
    search?: string;
    status?: string;
    patientId?: string;
    doctorId?: string;
    fromDate?: string;
    toDate?: string;
  } = {},
) {
  const query = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && String(value).trim() !== "") {
      query.set(key, String(value));
    }
  });

  const queryString = query.toString();

  return apiRequest<PaginatedPrescriptions>(
    `${PRESCRIPTION_URL}${queryString ? `?${queryString}` : ""}`,
  );
}

// GET PRESCRIPTION BY ID

export async function getPrescription(id: string) {
  return apiRequest<{ data: Prescription }>(`${PRESCRIPTION_URL}/${encodeURIComponent(id)}`);
}

// CREATE PRESCRIPTION

export async function createPrescription(payload: PrescriptionPayload) {
  return apiRequest<{
    data: Prescription;
    message: string;
  }>(PRESCRIPTION_URL, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

// UPDATE PRESCRIPTION

export async function updatePrescription(id: string, payload: Partial<PrescriptionPayload>) {
  return apiRequest<{
    data: Prescription;
    message: string;
  }>(`${PRESCRIPTION_URL}/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

// DELETE PRESCRIPTION

export async function deletePrescription(id: string) {
  return apiRequest<{ message: string }>(`${PRESCRIPTION_URL}/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}

// =====================================================
// PATIENT API
// =====================================================

export async function getPrescriptionPatients(
  search = "",
  page = 1,
  limit = 100,
): Promise<PatientOption[]> {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  });

  if (search.trim()) {
    params.set("search", search.trim());
  }

  const response = await apiRequest<any>(`${API_URL}/hospital/patients?${params.toString()}`);

  const patients = normalizeList<PatientOption>(response, ["patients", "data", "items", "results"]);

  return normalizeId(patients);
}

// =====================================================
// DOCTOR API
// =====================================================

export async function getPrescriptionDoctors(
  search = "",
  page = 1,
  limit = 100,
): Promise<DoctorOption[]> {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  });

  if (search.trim()) {
    params.set("search", search.trim());
  }

  const response = await apiRequest<any>(`${API_URL}/hospital/doctors?${params.toString()}`);

  const doctors = normalizeList<DoctorOption>(response, ["doctors", "data", "items", "results"]);

  return normalizeId(doctors);
}

// =====================================================
// CONSULTATION API
// =====================================================

export async function getPrescriptionConsultations(
  search = "",
  page = 1,
  limit = 100,
): Promise<ConsultationOption[]> {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  });

  if (search.trim()) {
    params.set("search", search.trim());
  }

  const response = await apiRequest<any>(`${API_URL}/hospital/consultations?${params.toString()}`);

  const consultations = normalizeList<ConsultationOption>(response, [
    "consultations",
    "data",
    "items",
    "results",
  ]);

  return normalizeId(consultations);
}

// =====================================================
// LOAD ALL PRESCRIPTION MASTER DATA
// =====================================================

export async function getPrescriptionMasterData(): Promise<PrescriptionMasterData> {
  const [consultations, patients, doctors] = await Promise.all([
    getPrescriptionConsultations("", 1, 100),
    getPrescriptionPatients("", 1, 100),
    getPrescriptionDoctors("", 1, 100),
  ]);

  return {
    consultations,
    patients,
    doctors,
  };
}

// =====================================================
// PHARMACY MEDICINE API
// GET /api/medicines
// =====================================================

export async function getPrescriptionMedicines(
  search = "",
  page = 1,
  limit = 100,
): Promise<MedicineOption[]> {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  });

  if (search.trim()) {
    params.set("search", search.trim());
  }

  const response = await apiRequest<any>(`${API_URL}/medicines?${params.toString()}`);

  const medicines = normalizeList<MedicineOption>(response, [
    "medicines",
    "data",
    "items",
    "results",
  ]);

  return normalizeId(medicines);
}

// =====================================================
// SINGLE MEDICINE
// =====================================================

export async function getPrescriptionMedicineById(id: string): Promise<MedicineOption> {
  const response = await apiRequest<any>(`${API_URL}/medicines/${encodeURIComponent(id)}`);

  return (response.medicine || response.data || response) as MedicineOption;
}
