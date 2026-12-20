export const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";
export type AuthUser = { id: string; name: string; email: string; phone?: string; pharmacyName: string; role: string };
export type AuthResponse = { accessToken: string; user: AuthUser; message: string };
export async function postAuth(path: string, data: object): Promise<AuthResponse> {
  const response = await fetch(`${API_URL}/auth/${path}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
  const json = await response.json();
  if (!response.ok) {
    const details = json.errors && typeof json.errors === "object" ? Object.values(json.errors).flat().join("; ") : "";
    throw new Error(details || json.message || "Request failed");
  }
  return json as AuthResponse;
}
export function saveSession(result: AuthResponse) {
  localStorage.setItem("pharmaos_token", result.accessToken);
  localStorage.setItem("pharmaos_user", JSON.stringify(result.user));
}
