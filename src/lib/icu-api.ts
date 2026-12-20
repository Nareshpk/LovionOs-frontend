const API_URL = (process.env.NEXT_PUBLIC_API_URL || "").replace(/\/$/, "");
const BASE = `${API_URL}/hospital/icu`;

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

export type PageResult<T> = {
  items: T[];
  pagination?: { page: number; limit: number; total: number; totalPages: number };
};

export const icuApi = {
  dashboard: () => request<any>("/dashboard"),
  beds: (query = "") => request<PageResult<any>>(`/beds${query}`),
  createBed: (body: any) => request<any>("/beds", { method: "POST", body: JSON.stringify(body) }),
  updateBed: (id: string, body: any) => request<any>(`/beds/${id}`, { method: "PATCH", body: JSON.stringify(body) }),
  markBedAvailable: (id: string) => request<any>(`/beds/${id}/mark-available`, { method: "PATCH" }),
  admissions: (query = "") => request<PageResult<any>>(`/admissions${query}`),
  createAdmission: (body: any) => request<any>("/admissions", { method: "POST", body: JSON.stringify(body) }),
  admission: (id: string) => request<any>(`/admissions/${id}`),
  updateAcuity: (id: string, acuity: string) => request<any>(`/admissions/${id}/acuity`, { method: "PATCH", body: JSON.stringify({ acuity }) }),
  discharge: (id: string, body: any) => request<any>(`/admissions/${id}/discharge`, { method: "POST", body: JSON.stringify(body) }),
  observations: (admissionId: string) => request<PageResult<any>>(`/admissions/${admissionId}/observations`),
  createObservation: (body: any) => request<any>("/observations", { method: "POST", body: JSON.stringify(body) }),
  ventilators: (query = "") => request<PageResult<any>>(`/ventilators${query}`),
  createVentilator: (body: any) => request<any>("/ventilators", { method: "POST", body: JSON.stringify(body) }),
  assignVentilator: (body: any) => request<any>("/ventilators/assign", { method: "POST", body: JSON.stringify(body) }),
  releaseVentilator: (id: string) => request<any>(`/ventilator-assignments/${id}/release`, { method: "PATCH" }),
  nursingRecords: (id: string) => request<PageResult<any>>(`/admissions/${id}/nursing-records`),
  createNursingRecord: (body: any) => request<any>("/nursing-records", { method: "POST", body: JSON.stringify(body) }),
  doctorRounds: (id: string) => request<PageResult<any>>(`/admissions/${id}/doctor-rounds`),
  createDoctorRound: (body: any) => request<any>("/doctor-rounds", { method: "POST", body: JSON.stringify(body) }),
};

export function patientName(patient: any) {
  if (!patient) return "Unknown patient";
  if (typeof patient === "string") return patient;
  return patient.fullName || patient.patientName || patient.name ||
    [patient.firstName, patient.lastName].filter(Boolean).join(" ") || patient.uhid || "Unknown patient";
}
