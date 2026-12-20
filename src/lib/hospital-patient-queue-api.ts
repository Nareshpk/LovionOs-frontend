import { API_URL } from "@/lib/api";

export type QueueStatus = "WAITING" | "IN_CONSULTATION" | "COMPLETED" | "SKIPPED" | "CANCELLED";

export type QueuePriority = "NORMAL" | "URGENT" | "EMERGENCY";
export type QueueVisitType = "WALK_IN" | "APPOINTMENT";

export type QueuePerson = {
  _id: string;
  firstName?: string;
  lastName?: string;
  name?: string;
  patientName?: string;
  uhid?: string;
  phone?: string;
  phoneNumber?: string;
  specialization?: string;
  departmentName?: string;
};

export type PatientQueue = {
  _id: string;
  tokenNumber: number;
  patientId: string | QueuePerson;
  doctorId?: string | QueuePerson | null;
  queueDate: string;
  departmentName: string;
  visitType: QueueVisitType;
  priority: QueuePriority;
  status: QueueStatus;
  chiefComplaint?: string;
  notes?: string;
  calledAt?: string | null;
  consultationStartedAt?: string | null;
  completedAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
};

export type PatientQueueInput = {
  patientId: string;
  doctorId?: string | null;
  departmentName: string;
  visitType: QueueVisitType;
  priority: QueuePriority;
  chiefComplaint?: string;
  notes?: string;
  queueDate?: string;
};

export type QueueListResult = {
  items: PatientQueue[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
};

const BASE = "/hospital/opd/queue";

function token() {
  if (typeof window === "undefined") return "";
  return localStorage.getItem("pharmaos_token") || "";
}

export async function queueRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const authToken = token();
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    cache: "no-store",
    headers: {
      "Content-Type": "application/json",
      ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
      ...(options.headers || {}),
    },
  });

  const json = await response.json().catch(() => null);
  if (!response.ok || json?.success === false) {
    throw new Error(
      json?.message || json?.Message || json?.error || `Request failed (${response.status})`,
    );
  }
  return json as T;
}

export function unwrapArray(value: any): any[] {
  if (Array.isArray(value)) return value;
  if (!value || typeof value !== "object") return [];
  for (const key of ["items", "patients", "doctors", "data", "results"]) {
    if (Array.isArray(value[key])) return value[key];
  }
  if (value.data && typeof value.data === "object") return unwrapArray(value.data);
  return [];
}

export async function getQueueEntries(params: Record<string, string | number | undefined> = {}) {
  const query = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === "") return;

    // Frontend date parameter -> Backend queueDate
    const apiKey = key === "date" ? "queueDate" : key;

    query.set(apiKey, String(value));
  });

  const suffix = query.toString() ? `?${query.toString()}` : "";

  const result = await queueRequest<any>(`${BASE}${suffix}`);

  // Backend returns data as a direct array
  const items = Array.isArray(result?.data)
    ? result.data
    : Array.isArray(result?.data?.items)
      ? result.data.items
      : Array.isArray(result?.items)
        ? result.items
        : [];

  // Backend pagination is outside data
  const pagination = result?.pagination || result?.data?.pagination || {};

  return {
    items,
    pagination: {
      page: pagination.page || 1,
      limit: pagination.limit || 20,
      total: pagination.total || items.length,
      pages: pagination.totalPages || pagination.pages || 1,
    },
  } as QueueListResult;
}

export async function getQueueEntry(id: string) {
  const result = await queueRequest<any>(`${BASE}/${id}`);
  return (result?.data ?? result) as PatientQueue;
}

export async function createQueueEntry(input: PatientQueueInput) {
  const result = await queueRequest<any>(BASE, {
    method: "POST",
    body: JSON.stringify(input),
  });
  return result?.data as PatientQueue;
}

export async function updateQueueEntry(
  id: string,
  input: Partial<PatientQueueInput> & { status?: QueueStatus },
) {
  const result = await queueRequest<any>(`${BASE}/${id}`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });
  return result?.data as PatientQueue;
}

export async function deleteQueueEntry(id: string) {
  return queueRequest<any>(`${BASE}/${id}`, { method: "DELETE" });
}

export async function callNextPatient(doctorId?: string) {
  const result = await queueRequest<any>(`${BASE}/call-next`, {
    method: "POST",
    body: JSON.stringify(doctorId ? { doctorId } : {}),
  });
  return result?.data as PatientQueue;
}

export async function getQueueLookups() {
  const [patientsResult, doctorsResult] = await Promise.all([
    queueRequest<any>("/hospital/patients"),
    queueRequest<any>("/hospital/doctors"),
  ]);
  return {
    patients: unwrapArray(patientsResult?.data ?? patientsResult),
    doctors: unwrapArray(doctorsResult?.data ?? doctorsResult),
  };
}

export function personName(person: any): string {
  if (!person) return "—";
  if (typeof person === "string") return person;
  return (
    person.name ||
    person.patientName ||
    [person.firstName, person.lastName].filter(Boolean).join(" ") ||
    "Unknown"
  );
}

export function personId(person: any): string {
  if (!person) return "";
  return typeof person === "string" ? person : String(person._id || person.id || "");
}
