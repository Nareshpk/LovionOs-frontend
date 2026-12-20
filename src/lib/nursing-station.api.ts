import { API_URL } from "@/lib/api";

const BASE_URL = `${API_URL}/hospital/nursing`;

export type ApiResponse<T> = {
  success: boolean;
  message?: string;
  data: T;
};

export type Pagination<T> = {
  items: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
};

export type NursingTaskStatus = "PENDING" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED";

export type NursingTaskPriority = "LOW" | "NORMAL" | "HIGH" | "URGENT";

export type MedicationAdministrationStatus = "GIVEN" | "NOT_GIVEN" | "REFUSED" | "HELD";

// =====================================================
// PATIENT
// =====================================================

export interface PatientOption {
  _id: string;
  firstName?: string;
  lastName?: string;
  fullName?: string;
  patientName?: string;
  name?: string;
  uhid?: string;
  patientCode?: string;
  phone?: string;
  gender?: string;
  age?: number;
}

// =====================================================
// NURSING PATIENT
// =====================================================

export interface NursingPatient {
  _id: string;
  patientId?:
    | string
    | {
        _id: string;
        firstName?: string;
        lastName?: string;
        fullName?: string;
        patientName?: string;
        patientCode?: string;
      };
  admissionNumber?: string;
  patientName?: string;
  fullName?: string;
  name?: string;
  doctorName?: string;
  wardName?: string;
  bedNumber?: string;
  status?: string;
  admissionDate?: string;
}

// =====================================================
// VITALS
// =====================================================

export interface NursingVital {
  _id: string;
  patientId: string;
  admissionId: string;
  recordedAt: string;
  temperatureC?: number;
  pulseBpm?: number;
  respiratoryRate?: number;
  systolicBP?: number;
  diastolicBP?: number;
  spo2?: number;
  bloodGlucose?: number;
  weightKg?: number;
  heightCm?: number;
  painScore?: number;
  notes?: string;
}

// =====================================================
// NURSING NOTES
// =====================================================

export interface NursingNote {
  _id: string;
  patientId: string;
  admissionId: string;
  note: string;
  category: string;
  notedAt: string;
}

// =====================================================
// MEDICATION ADMINISTRATION
// =====================================================

export interface MedicationAdministration {
  _id: string;
  patientId: string;
  admissionId: string;
  prescriptionId: string;
  medicineId: string;
  medicineName: string;
  dose: string;
  route: string;
  scheduledAt: string;
  administeredAt?: string;
  status: MedicationAdministrationStatus;
  reason?: string;
  notes?: string;
}

export interface CreateMedicationAdministrationInput {
  patientId: string;
  admissionId: string;
  prescriptionId: string;
  medicineId: string;
  medicineName: string;
  dose: string;
  route: string;
  scheduledAt: string;
  administeredAt?: string;
  status: MedicationAdministrationStatus;
  reason?: string;
  notes?: string;
}

export type BulkMedicationItemInput = Omit<
  CreateMedicationAdministrationInput,
  "patientId" | "admissionId"
>;

export interface BulkMedicationAdministrationInput {
  patientId: string;
  admissionId: string;
  medicines: BulkMedicationItemInput[];
}

export interface FailedMedicationAdministration {
  index: number;
  medicineId?: string;
  medicineName?: string;
  message: string;
  code?: number | string;
}

export interface BulkMedicationAdministrationResult {
  total: number;
  savedCount: number;
  failedCount: number;
  savedRecords: MedicationAdministration[];
  failedRecords: FailedMedicationAdministration[];
}

// =====================================================
// INTAKE & OUTPUT
// =====================================================

export interface IntakeOutput {
  _id: string;
  patientId: string;
  admissionId: string;
  entryType: "INTAKE" | "OUTPUT";
  category: string;
  amountMl: number;
  recordedAt: string;
  notes?: string;
}

// =====================================================
// NURSING TASKS
// =====================================================

export interface NursingTask {
  _id: string;
  patientId: string;
  admissionId: string;
  title: string;
  description?: string;
  priority: NursingTaskPriority;
  status: NursingTaskStatus;
  dueAt?: string;
  assignedTo?: string;
  completionNotes?: string;
  createdAt?: string;
}

// =====================================================
// OBSERVATIONS
// =====================================================

export interface NursingObservation {
  _id: string;
  patientId: string;
  admissionId: string;
  title: string;
  details: string;
  severity: "NORMAL" | "WARNING" | "CRITICAL";
  observedAt: string;
}

// =====================================================
// DASHBOARD
// =====================================================

export interface NursingDashboard {
  activeAdmissions: number;
  pendingTasks: number;
  urgentTasks: number;
  todayVitals: number;
  criticalObservations: number;
  dueMedications: number;
}

// =====================================================
// AUTH TOKEN
// =====================================================

function getToken(): string {
  if (typeof window === "undefined") return "";

  return localStorage.getItem("pharmaos_token") || localStorage.getItem("token") || "";
}

// =====================================================
// COMMON NURSING REQUEST
// =====================================================

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();

  const response = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
    cache: "no-store",
  });

  const payload = await response.json().catch(() => null);

  if (!response.ok || payload?.success === false) {
    throw new Error(payload?.message || `Request failed (${response.status})`);
  }

  return (payload?.data ?? payload) as T;
}

// =====================================================
// PATIENT REQUEST
// =====================================================

async function patientRequest<T>(path: string): Promise<T> {
  const token = getToken();

  const response = await fetch(`${API_URL}/hospital${path}`, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    cache: "no-store",
  });

  const payload = await response.json().catch(() => null);

  if (!response.ok || payload?.success === false) {
    throw new Error(payload?.message || `Patient request failed (${response.status})`);
  }

  return (payload?.data ?? payload) as T;
}

// =====================================================
// QUERY STRING
// =====================================================

function queryString(params: Record<string, string | number | undefined>): string {
  const query = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== "") {
      query.set(key, String(value));
    }
  });

  const value = query.toString();

  return value ? `?${value}` : "";
}

// =====================================================
// NURSING API
// =====================================================

export const nursingApi = {
  // ---------------------------------------------------
  // Patients
  // ---------------------------------------------------

  listPatients: () => patientRequest<any>("/patients?page=1&limit=100"),

  // ---------------------------------------------------
  // Dashboard
  // ---------------------------------------------------

  dashboard: () => request<NursingDashboard>("/dashboard"),

  // ---------------------------------------------------
  // Vitals
  // ---------------------------------------------------

  listVitals: (params: Record<string, string | number | undefined> = {}) =>
    request<Pagination<NursingVital>>(`/vitals${queryString(params)}`),

  createVital: (body: Partial<NursingVital>) =>
    request<NursingVital>("/vitals", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  // ---------------------------------------------------
  // Nursing Notes
  // ---------------------------------------------------

  listNotes: (params: Record<string, string | number | undefined> = {}) =>
    request<Pagination<NursingNote>>(`/notes${queryString(params)}`),

  createNote: (body: Partial<NursingNote>) =>
    request<NursingNote>("/notes", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  // ---------------------------------------------------
  // Medication Administration
  // ---------------------------------------------------

  listMedicationAdministrations: (params: Record<string, string | number | undefined> = {}) =>
    request<Pagination<MedicationAdministration>>(
      `/medication-administrations${queryString(params)}`,
    ),

  createMedicationAdministration: (body: CreateMedicationAdministrationInput) =>
    request<MedicationAdministration>("/medication-administrations", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  createBulkMedicationAdministrations: (body: BulkMedicationAdministrationInput) =>
    request<BulkMedicationAdministrationResult>("/medication-administrations/bulk", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  // ---------------------------------------------------
  // Intake & Output
  // ---------------------------------------------------

  listIntakeOutput: (params: Record<string, string | number | undefined> = {}) =>
    request<Pagination<IntakeOutput>>(`/intake-output${queryString(params)}`),

  createIntakeOutput: (body: Partial<IntakeOutput>) =>
    request<IntakeOutput>("/intake-output", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  // ---------------------------------------------------
  // Nursing Tasks
  // ---------------------------------------------------

  listTasks: (params: Record<string, string | number | undefined> = {}) =>
    request<Pagination<NursingTask>>(`/tasks${queryString(params)}`),

  createTask: (body: Partial<NursingTask>) =>
    request<NursingTask>("/tasks", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  updateTask: (taskId: string, body: Partial<NursingTask>) =>
    request<NursingTask>(`/tasks/${taskId}`, {
      method: "PATCH",
      body: JSON.stringify(body),
    }),

  // ---------------------------------------------------
  // Observations
  // ---------------------------------------------------

  listObservations: (params: Record<string, string | number | undefined> = {}) =>
    request<Pagination<NursingObservation>>(`/observations${queryString(params)}`),

  createObservation: (body: Partial<NursingObservation>) =>
    request<NursingObservation>("/observations", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  // ---------------------------------------------------
  // Active Admissions
  // ---------------------------------------------------

  listActiveAdmissions: () => request<any>("/../ipd/admissions?status=ADMITTED"),
};

// =====================================================
// HELPERS
// =====================================================

export function extractList<T>(response: any): T[] {
  if (Array.isArray(response)) return response;

  if (Array.isArray(response?.items)) {
    return response.items;
  }

  if (Array.isArray(response?.data?.items)) {
    return response.data.items;
  }

  if (Array.isArray(response?.data)) {
    return response.data;
  }

  if (Array.isArray(response?.patients)) {
    return response.patients;
  }

  if (Array.isArray(response?.data?.patients)) {
    return response.data.patients;
  }

  if (Array.isArray(response?.results)) {
    return response.results;
  }

  return [];
}

export function idOf(value: any): string {
  if (!value) return "";

  if (typeof value === "string") {
    return value;
  }

  return String(value._id || value.id || "");
}

export function patientLabel(value: any): string {
  const patient = value?.patientId && typeof value.patientId === "object" ? value.patientId : value;

  return (
    patient?.fullName ||
    patient?.patientName ||
    [patient?.firstName, patient?.lastName].filter(Boolean).join(" ") ||
    value?.patientName ||
    value?.fullName ||
    value?.name ||
    "Patient"
  );
}
