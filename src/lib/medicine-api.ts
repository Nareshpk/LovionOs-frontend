import { API_URL } from "@/lib/api";

async function medicineRequest(endpoint: string, options: RequestInit = {}) {
  const token = localStorage.getItem("pharmaos_token");

  if (!token) {
    window.location.href = "/login";
    throw new Error("Please login first");
  }

  const response = await fetch(`${API_URL}/medicines${endpoint}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/json",
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...options.headers,
    },
  });

  if (response.status === 401) {
    localStorage.removeItem("pharmaos_token");
    localStorage.removeItem("pharmaos_user");

    window.location.href = "/login";

    throw new Error("Session expired");
  }

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "API request failed");
  }

  return data;
}

export const getMedicines = () => medicineRequest("");

export const createMedicine = (data: object) =>
  medicineRequest("", {
    method: "POST",
    body: JSON.stringify(data),
  });

export const getMedicineById = (id: string) => medicineRequest(`/${id}`);

export const updateMedicine = (id: string, data: object) =>
  medicineRequest(`/${id}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });

export const deleteMedicine = (id: string) =>
  medicineRequest(`/${id}`, {
    method: "DELETE",
  });
