import { API_URL } from "@/lib/api";

export type StaffGender = "MALE" | "FEMALE" | "OTHER";
export type StaffStatus = "ACTIVE" | "INACTIVE" | "ON_LEAVE" | "RESIGNED" | "TERMINATED";
export type StaffEmploymentType = "FULL_TIME" | "PART_TIME" | "CONTRACT" | "TEMPORARY";
export type StaffShift = "MORNING" | "EVENING" | "NIGHT" | "ROTATIONAL";

export type StaffLoginRole =
  | "PHARMACY"
  | "LAB_TECHNICIAN"
  | "RECEPTIONIST"
  | "BILLING"
  | "ACCOUNTANT"
  | "STORE_MANAGER"
  | "HR_MANAGER"
  | "GENERAL_STAFF";

/** Custom RBAC role returned by the backend when roleId is populated. */
export interface StaffCustomRole {
  _id: string;
  name: string;
  slug?: string;
  departmentId?: string;
}

export type StaffDepartment =
  | {
      _id: string;
      departmentName: string;
      departmentCode?: string;
    }
  | string;

export interface Staff {
  _id: string;
  employeeId: string;
  employeeCode: string;
  firstName: string;
  lastName: string;
  gender: StaffGender;
  dateOfBirth?: string;
  email?: string;
  phone: string;
  alternatePhone?: string;
  qualification: string[];
  designation: string;
  departmentId?: StaffDepartment;
  /** Custom permission role. This is separate from the legacy loginRole. */
  roleId?: StaffCustomRole | string;
  joiningDate?: string;
  employmentType: StaffEmploymentType;
  shift: StaffShift;
  salary?: number;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  status: StaffStatus;
  hasLoginAccess: boolean;
  /** Legacy HospitalUser account classification. */
  loginRole?: StaffLoginRole;
  profileImage?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface StaffPayload extends Partial<
  Omit<Staff, "_id" | "employeeId" | "createdAt" | "updatedAt" | "departmentId" | "roleId">
> {
  departmentId?: string;
  /** Send the selected custom Role document ID when login access is enabled. */
  roleId?: string;
  credentials?: {
    username?: string;
    email?: string;
    password?: string;
  };
}

export interface StaffListResponse {
  success: boolean;
  staff: Staff[];
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface StaffResponse {
  success: boolean;
  staff: Staff;
  message?: string;
}

function token(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("pharmaos_token");
}

function jsonHeaders(): HeadersInit {
  const value = token();

  return {
    "Content-Type": "application/json",
    ...(value ? { Authorization: `Bearer ${value}` } : {}),
  };
}

async function parse<T>(response: Response): Promise<T> {
  if (response.status === 401 && typeof window !== "undefined") {
    localStorage.removeItem("pharmaos_token");
    localStorage.removeItem("pharmaos_user");
    window.location.assign("/login");
  }

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(data?.message || data?.error || `Request failed (${response.status})`);
  }

  return data as T;
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(`${API_URL}/hospital/staff${path}`, {
    ...options,
    headers: {
      ...jsonHeaders(),
      ...options.headers,
    },
  });

  return parse<T>(response);
}

export interface GetStaffParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: StaffStatus | "";
  departmentId?: string;
  roleId?: string;
  employmentType?: StaffEmploymentType | "";
  shift?: StaffShift | "";
  hasLoginAccess?: boolean | "";
  loginRole?: StaffLoginRole | "";
}

export async function getStaff(params: GetStaffParams = {}): Promise<StaffListResponse> {
  const query = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== "") {
      query.set(key, String(value));
    }
  });

  const queryString = query.toString();

  return request<StaffListResponse>(queryString ? `?${queryString}` : "");
}

export function getStaffById(id: string): Promise<StaffResponse> {
  return request<StaffResponse>(`/${encodeURIComponent(id)}`);
}

export function createStaff(payload: StaffPayload): Promise<StaffResponse> {
  return request<StaffResponse>("", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function updateStaff(id: string, payload: StaffPayload): Promise<StaffResponse> {
  return request<StaffResponse>(`/${encodeURIComponent(id)}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export function deleteStaff(id: string): Promise<StaffResponse> {
  return request<StaffResponse>(`/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}

export async function uploadStaffProfile(id: string, file: File): Promise<StaffResponse> {
  const formData = new FormData();
  formData.append("profileImage", file);

  const value = token();

  const response = await fetch(
    `${API_URL}/hospital/staff/${encodeURIComponent(id)}/profile-image`,
    {
      method: "POST",
      headers: value ? { Authorization: `Bearer ${value}` } : {},
      body: formData,
    },
  );

  return parse<StaffResponse>(response);
}

export function removeStaffProfile(id: string): Promise<StaffResponse> {
  return request<StaffResponse>(`/${encodeURIComponent(id)}/profile-image`, { method: "DELETE" });
}
