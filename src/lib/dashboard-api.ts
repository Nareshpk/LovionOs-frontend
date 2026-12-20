import { API_URL } from "@/lib/api";

export type DashboardOverview = {
  generatedAt: string;
  currency: string;
  patients: { total: number; active: number; newToday: number };
  appointments: { today: number; booked: number; confirmed: number; checkedIn: number; completed: number; cancelled: number; opdRegistrationsToday: number };
  admissions: { currentlyAdmitted: number; today: number };
  beds: { total: number; available: number; occupied: number; reserved: number; maintenance: number };
  billing: { invoicesToday: number; billedToday: number; collectedToday: number; outstandingToday: number; pendingInvoices: number };
  pharmacy: { totalMedicines: number; lowStock: number; expired: number; expiringInNext30Days: number };
  revenueByDay: { date: string; billed: number; collected: number }[];
  departmentAppointments: { department: string; appointments: number }[];
  recentActivities: { id: string; type: string; title: string; description: string; date: string }[];
};

type ApiResponse<T> = { success?: boolean; message?: string; data: T };

export async function getDashboardOverview(): Promise<DashboardOverview> {
  const token = typeof window !== "undefined" ? localStorage.getItem("pharmaos_token") : null;
  if (!token) throw new Error("Authentication token not found. Please login again.");
  const url = `${API_URL.replace(/\/+$/, "")}/hospital/dashboard/overview`;
  let response: Response;
  try {
    response = await fetch(url, {
      method: "GET",
      headers: { Accept: "application/json", Authorization: `Bearer ${token}` },
      cache: "no-store",
    });
  } catch {
    throw new Error("Unable to connect to the server. Please check your backend connection.");
  }
  const result = await response.json().catch(() => null) as ApiResponse<DashboardOverview> | { message?: string } | null;
  if (!response.ok) {
    throw new Error(result && "message" in result && result.message ? result.message : `Dashboard request failed (${response.status}).`);
  }
  if (!result || !("data" in result)) throw new Error("Invalid dashboard response received from the server.");
  return result.data;
}
