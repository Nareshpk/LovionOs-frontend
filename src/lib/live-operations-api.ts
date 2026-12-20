import { API_URL } from "@/lib/api";

export type LiveOperationsData = {
  generatedAt: string;
  today: { from: string; to: string };
  summary: {
    opdToday: number; opdWaiting: number; opdInProgress: number; opdCompleted: number;
    appointmentsToday: number; appointmentsUpcoming: number; ipdAdmitted: number;
    bedsTotal: number; bedsOccupied: number; bedsAvailable: number; bedsReserved: number;
    bedsMaintenance: number; bedOccupancyRate: number;
  };
  opdStatuses: { status: string; count: number }[];
  appointmentStatuses: { status: string; count: number }[];
  bedStatuses: { status: string; count: number }[];
  opdQueue: {
    id: string; patientId: string | null; doctorId: string | null; department: string;
    tokenNumber: string | number | null; status: string; registeredAt: string | null;
  }[];
  upcomingAppointments: {
    id: string; patientId: string | null; doctorId: string | null; departmentId: string | null;
    appointmentAt: string | null; status: string;
  }[];
  currentAdmissions: {
    id: string; patientId: string | null; bedId: string | null;
    admissionDate: string | null; admissionType: string;
  }[];
  activities: { id: string; type: string; title: string; detail: string; at: string | null }[];
};

export async function getLiveOperations(): Promise<LiveOperationsData> {
  const token = typeof window !== "undefined" ? localStorage.getItem("pharmaos_token") : null;
  if (!token) throw new Error("Please login again. Authentication token not found.");
  const response = await fetch(`${API_URL}/hospital/live-operations/overview`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  });
  const result = await response.json().catch(() => null);
  if (!response.ok || !result?.success) throw new Error(result?.message || "Unable to load live operations");
  return result.data as LiveOperationsData;
}
