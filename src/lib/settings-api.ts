import { API_URL } from "@/lib/api";

/* =========================================
   SETTINGS TYPES
========================================= */

export type SettingsSection =
  | "general"
  | "notifications"
  | "security"
  | "billing"
  | "pharmacy"
  | "appointments"
  | "system"
  | "userPreferences";

export type TimeFormat = "12h" | "24h";

export type Settings = {
  _id?: string;
  hospitalId?: string;

  general: {
    timezone: string;
    dateFormat: string;
    timeFormat: TimeFormat;
    currency: string;
    language: string;
  };

  notifications: {
    inAppEnabled: boolean;
    emailEnabled: boolean;
    smsEnabled: boolean;
    lowStockAlerts: boolean;
    expiryAlerts: boolean;
    billingAlerts: boolean;
    appointmentAlerts: boolean;
    newAdmissionAlerts: boolean;
  };

  security: {
    sessionTimeoutMinutes: number;
    passwordMinLength: number;
    requireUppercase: boolean;
    requireNumber: boolean;
    requireSpecialCharacter: boolean;
    twoFactorEnabled: boolean;
    loginAlerts: boolean;
  };

  billing: {
    gstEnabled: boolean;
    defaultGstPercent: number;
    invoicePrefix: string;
    nextInvoiceNumber: number;
    invoiceFooter: string;
    roundOffEnabled: boolean;
  };

  pharmacy: {
    expiryAlertDays: number;
    lowStockThreshold: number;
    reorderLevel: number;
    batchTrackingEnabled: boolean;
    allowNegativeStock: boolean;
    autoReorderEnabled: boolean;
  };

  appointments: {
    defaultDurationMinutes: number;
    allowOnlineBooking: boolean;
    requireConfirmation: boolean;
    cancellationWindowHours: number;
    allowRescheduling: boolean;
  };

  system: {
    backupFrequency: "daily" | "weekly" | "monthly" | "disabled";
    dataRetentionDays: number;
    maintenanceMode: boolean;
  };

  userPreferences: {
    theme: "light" | "dark" | "system";
    compactSidebar: boolean;
    dashboardLayout: "comfortable" | "compact";
  };

  createdAt?: string;
  updatedAt?: string;
};

/* =========================================
   API RESPONSE TYPES
========================================= */

type ApiResponse<T> = {
  success?: boolean;
  message?: string;
  data: T;
};

/* =========================================
   ALLOWED SETTINGS FIELDS
========================================= */

const allowedFields: Record<SettingsSection, string[]> = {
  general: ["timezone", "dateFormat", "timeFormat", "currency", "language"],

  notifications: [
    "inAppEnabled",
    "emailEnabled",
    "smsEnabled",
    "lowStockAlerts",
    "expiryAlerts",
    "billingAlerts",
    "appointmentAlerts",
    "newAdmissionAlerts",
  ],

  security: [
    "sessionTimeoutMinutes",
    "passwordMinLength",
    "requireUppercase",
    "requireNumber",
    "requireSpecialCharacter",
    "twoFactorEnabled",
    "loginAlerts",
  ],

  billing: [
    "gstEnabled",
    "defaultGstPercent",
    "invoicePrefix",
    "nextInvoiceNumber",
    "invoiceFooter",
    "roundOffEnabled",
  ],

  pharmacy: [
    "expiryAlertDays",
    "lowStockThreshold",
    "reorderLevel",
    "batchTrackingEnabled",
    "allowNegativeStock",
    "autoReorderEnabled",
  ],

  appointments: [
    "defaultDurationMinutes",
    "allowOnlineBooking",
    "requireConfirmation",
    "cancellationWindowHours",
    "allowRescheduling",
  ],

  system: ["backupFrequency", "dataRetentionDays", "maintenanceMode"],

  userPreferences: ["theme", "compactSidebar", "dashboardLayout"],
};

/* =========================================
   NORMALIZE SETTINGS
========================================= */

function normalizeSettings(settings: Settings): Settings {
  return {
    ...settings,

    general: {
      ...settings.general,

      timeFormat:
        settings.general?.timeFormat === "24h" ||
        (settings.general?.timeFormat as string) === "24-hour"
          ? "24h"
          : "12h",
    },
  };
}

/* =========================================
   API REQUEST HELPER
========================================= */

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = typeof window !== "undefined" ? localStorage.getItem("pharmaos_token") : null;

  if (typeof window !== "undefined" && !token) {
    throw new Error("Authentication token not found. Please login again.");
  }

  const baseUrl = API_URL.replace(/\/+$/, "");

  const url = `${baseUrl}/hospital/settings${path}`;

  let response: Response;

  try {
    response = await fetch(url, {
      ...init,

      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",

        ...(token ? { Authorization: `Bearer ${token}` } : {}),

        ...init.headers,
      },
    });
  } catch {
    throw new Error("Unable to connect to the server. Please check your backend connection.");
  }

  const result = (await response.json().catch(() => null)) as
    | ApiResponse<T>
    | { message?: string }
    | null;

  if (!response.ok) {
    const message =
      result && "message" in result && result.message
        ? result.message
        : `Request failed with status ${response.status}.`;

    throw new Error(message);
  }

  if (!result || !("data" in result)) {
    throw new Error("Invalid response received from the server.");
  }

  return result.data as T;
}

/* =========================================
   GET ALL SETTINGS
========================================= */

export async function getSettings(): Promise<Settings> {
  const settings = await request<Settings>("");

  return normalizeSettings(settings);
}

/* =========================================
   UPDATE SETTINGS SECTION
========================================= */

export async function saveSettingsSection(
  section: SettingsSection,
  values: Record<string, unknown>,
): Promise<Settings> {
  // Build payload using only allowed fields.
  // Extra fields such as currencySymbol are ignored.
  const payload: Record<string, unknown> = {};

  for (const key of allowedFields[section]) {
    if (Object.prototype.hasOwnProperty.call(values, key)) {
      payload[key] = values[key];
    }
  }

  // Normalize time format before sending.
  if (section === "general" && "timeFormat" in payload) {
    if (payload.timeFormat === "12-hour") {
      payload.timeFormat = "12h";
    } else if (payload.timeFormat === "24-hour") {
      payload.timeFormat = "24h";
    }
  }

  const settings = await request<Settings>(`/${section}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });

  return normalizeSettings(settings);
}

/* =========================================
   RESET SETTINGS
========================================= */

export async function resetSettings(): Promise<Settings> {
  const settings = await request<Settings>("/reset", {
    method: "POST",
    body: JSON.stringify({}),
  });

  return normalizeSettings(settings);
}
