import { API_URL } from "@/lib/api";

/* -----------------------------------------
   TYPES
------------------------------------------ */

export type NotificationType =
  | "GENERAL"
  | "STAFF"
  | "PAYROLL"
  | "PHARMACY"
  | "BILLING"
  | "APPOINTMENT"
  | "INVENTORY"
  | "SYSTEM"
  | "PERMISSION_UPDATE";

export type NotificationPriority = "LOW" | "MEDIUM" | "HIGH" | "URGENT";

export type NotificationAudience = "USER" | "STAFF" | "DEPARTMENT" | "ALL_STAFF";

export type NotificationRecipientType = "HOSPITAL_USER" | "SUPER_ADMIN";

export interface NotificationItem {
  _id: string;

  hospitalId?: string;
  recipientId?: string;
  recipientType?: NotificationRecipientType;

  senderId?: string;
  senderType?: NotificationRecipientType;

  roleId?: string;

  title: string;
  message: string;

  type: NotificationType;
  priority: NotificationPriority;

  audience?: NotificationAudience;

  actionUrl?: string;

  metadata?: {
    roleName?: string;
    permissions?: string[];
    [key: string]: unknown;
  };

  isRead: boolean;
  readAt?: string | null;

  status?: "ACTIVE" | "ARCHIVED";

  createdAt: string;
  updatedAt?: string;
}

export interface NotificationListResponse {
  success: boolean;
  notifications: NotificationItem[];
  count?: number;

  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface NotificationFilters {
  page?: number;
  limit?: number;
  isRead?: boolean;
  type?: NotificationType | "";
  priority?: NotificationPriority | "";
  status?: "ACTIVE" | "ARCHIVED";
}

export interface NotificationPayload {
  title: string;
  message: string;
  type: NotificationType;
  priority: NotificationPriority;
  audience: "ALL_STAFF" | "DEPARTMENT";
  departmentId?: string;
  actionUrl?: string;
}

export interface DepartmentOption {
  _id: string;
  departmentName: string;
  departmentCode?: string;
  status?: string;
}

export interface NotificationActionResponse {
  success: boolean;
  message?: string;
  modifiedCount?: number;
  deletedCount?: number;
  notification?: NotificationItem;
}

interface ApiResponse {
  success: boolean;
  message?: string;
  error?: string;
}

/* -----------------------------------------
   API URL
------------------------------------------ */

// API_URL example:
// http://localhost:5000/api

const BASE_API_URL = API_URL.replace(/\/+$/, "");

const NOTIFICATION_URL = `${BASE_API_URL}/hospital/notifications`;

const DEPARTMENT_URL = `${BASE_API_URL}/hospital/departments`;

/* -----------------------------------------
   AUTH HELPERS
------------------------------------------ */

function getAuthToken(): string {
  if (typeof window === "undefined") {
    throw new Error("This API can only be called from the browser.");
  }

  const token = localStorage.getItem("pharmaos_token");

  if (!token) {
    window.location.href = "/login";
    throw new Error("Please login first.");
  }

  return token;
}

function handleUnauthorized(): never {
  if (typeof window !== "undefined") {
    localStorage.removeItem("pharmaos_token");
    localStorage.removeItem("pharmaos_user");

    window.location.href = "/login";
  }

  throw new Error("Session expired. Please login again.");
}

/* -----------------------------------------
   COMMON API REQUEST
------------------------------------------ */

async function notificationRequest<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const token = getAuthToken();

  const normalizedEndpoint = endpoint ? (endpoint.startsWith("/") ? endpoint : `/${endpoint}`) : "";

  const response = await fetch(`${NOTIFICATION_URL}${normalizedEndpoint}`, {
    ...options,

    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/json",

      ...(options.body ? { "Content-Type": "application/json" } : {}),

      ...options.headers,
    },

    cache: "no-store",
  });

  if (response.status === 401) {
    handleUnauthorized();
  }

  const data = await response.json().catch(() => ({}));

  if (!response.ok || data.success === false) {
    throw new Error(data.message || data.error || "Unable to process notification request.");
  }

  return data as T;
}

/* -----------------------------------------
   GET NOTIFICATIONS
------------------------------------------ */

export const getNotifications = (filters: NotificationFilters = {}) => {
  const params = new URLSearchParams();

  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== "") {
      params.set(key, String(value));
    }
  });

  const query = params.toString();

  return notificationRequest<NotificationListResponse>(query ? `/?${query}` : "/");
};

/* -----------------------------------------
   GET UNREAD COUNT
------------------------------------------ */

export const getUnreadNotificationCount = () =>
  notificationRequest<{
    success: boolean;
    unreadCount: number;
  }>("/unread-count");

/* -----------------------------------------
   MARK ONE NOTIFICATION AS READ
------------------------------------------ */

export const markNotificationAsRead = (id: string) =>
  notificationRequest<NotificationActionResponse>(`/${encodeURIComponent(id)}/read`, {
    method: "PATCH",
  });

/* -----------------------------------------
   MARK ALL NOTIFICATIONS AS READ
------------------------------------------ */

export const markAllNotificationsAsRead = () =>
  notificationRequest<NotificationActionResponse>("/mark-all-read", {
    method: "PATCH",
  });

/* -----------------------------------------
   DELETE / ARCHIVE ONE NOTIFICATION

   Backend:
   DELETE /hospital/notifications/:id
------------------------------------------ */

export const archiveNotification = (id: string) =>
  notificationRequest<NotificationActionResponse>(`/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });

/* -----------------------------------------
   DELETE / ARCHIVE ALL NOTIFICATIONS

   Backend:
   DELETE /hospital/notifications/archive-all
------------------------------------------ */

export const archiveAllNotifications = () =>
  notificationRequest<NotificationActionResponse>("/archive-all", {
    method: "DELETE",
  });

/* -----------------------------------------
   CREATE NOTIFICATION
------------------------------------------ */

export const createNotification = (payload: NotificationPayload) =>
  notificationRequest<NotificationActionResponse>("", {
    method: "POST",
    body: JSON.stringify(payload),
  });

/* -----------------------------------------
   GET ACTIVE DEPARTMENTS
------------------------------------------ */

export async function getActiveDepartments(): Promise<DepartmentOption[]> {
  const token = getAuthToken();

  const params = new URLSearchParams({
    page: "1",
    limit: "200",
    status: "ACTIVE",
  });

  const response = await fetch(`${DEPARTMENT_URL}?${params.toString()}`, {
    method: "GET",

    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/json",
    },

    cache: "no-store",
  });

  if (response.status === 401) {
    handleUnauthorized();
  }

  const data = await response.json().catch(() => ({}));

  if (!response.ok || data.success === false) {
    throw new Error(data.message || "Unable to load departments.");
  }

  return Array.isArray(data.departments) ? data.departments : [];
}

/* -----------------------------------------
   BACKWARD-COMPATIBLE API OBJECT
------------------------------------------ */

export const notificationsApi = {
  list: getNotifications,

  unreadCount: getUnreadNotificationCount,

  markRead: markNotificationAsRead,

  markAllRead: markAllNotificationsAsRead,

  archive: archiveNotification,

  archiveAll: archiveAllNotifications,

  create: createNotification,
};

/* -----------------------------------------
   DELETE ALIASES
------------------------------------------ */

// Use these aliases in NotificationBell.tsx
// if you prefer the name "delete".

export const deleteNotification = archiveNotification;

export const deleteAllNotifications = archiveAllNotifications;

export default notificationsApi;
