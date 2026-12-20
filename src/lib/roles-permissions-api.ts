import { API_URL } from "@/lib/api";

const BASE = `${API_URL}/hospital/roles-permissions`;

export type Department = { _id: string; name: string; code?: string; status: string };
export type Permission = { key: string; label: string; description: string };
export type PermissionGroup = { key: string; label: string; permissions: Permission[] };
export type Role = {
  _id: string;
  name: string;
  slug: string;
  departmentId: string | { _id: string; name?: string; departmentName?: string };
  description?: string;
  permissions: string[];
  isSystem: boolean;
  status: "active" | "inactive";
};

function getToken() {
  return typeof window === "undefined" ? "" : localStorage.getItem("pharmaos_token") || "";
}
async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(`${BASE}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${getToken()}`,
      ...(options.headers || {}),
    },
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok || payload.success === false)
    throw new Error(payload.message || "Request failed.");
  return payload.data as T;
}

export const rolesPermissionsApi = {
  getDepartments: () => request<Department[]>("/departments"),
  getPermissions: () => request<PermissionGroup[]>("/permissions"),
  getRoles: () => request<Role[]>("/roles"),
  createRole: (body: {
    name: string;
    departmentId: string;
    description: string;
    status: "active" | "inactive";
  }) => request<Role>("/roles", { method: "POST", body: JSON.stringify(body) }),
  updateRole: (
    id: string,
    body: {
      name: string;
      departmentId: string;
      description: string;
      status: "active" | "inactive";
    },
  ) => request<Role>(`/roles/${id}`, { method: "PUT", body: JSON.stringify(body) }),
  savePermissions: (id: string, permissions: string[]) =>
    request<Role>(`/roles/${id}/permissions`, {
      method: "PUT",
      body: JSON.stringify({ permissions }),
    }),
  deleteRole: (id: string) => request<{ id: string }>(`/roles/${id}`, { method: "DELETE" }),
};
