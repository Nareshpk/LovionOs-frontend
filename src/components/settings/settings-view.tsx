
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

import {
  Bell,
  CalendarDays,
  ChevronRight,
  CreditCard,
  Database,
  Package,
  RotateCcw,
  Save,
  ShieldCheck,
  SlidersHorizontal,
  Loader2,
  CheckCircle2,
  AlertCircle,
  UserRoundCog,
  type LucideIcon,
} from "lucide-react";

import {
  getSettings,
  resetSettings,
  saveSettingsSection,
  type Settings,
  type SettingsSection,
} from "@/lib/settings-api";

/* =========================================
   TYPES
========================================= */

type FieldType = "text" | "number" | "select" | "toggle";

type Field = {
  key: string;
  label: string;
  type: FieldType;
  description?: string;
  options?: {
    label: string;
    value: string;
  }[];
  min?: number;
  max?: number;
};

type SectionConfig = {
  key: SettingsSection;
  label: string;
  description: string;
  icon: LucideIcon;
  fields: Field[];
};

type Message = {
  type: "success" | "error";
  text: string;
};

/* =========================================
   SETTINGS SECTIONS
========================================= */

const sections: SectionConfig[] = [
  {
    key: "general",
    label: "General",
    description: "Regional and application defaults",
    icon: SlidersHorizontal,
    fields: [
      {
        key: "timezone",
        label: "Timezone",
        type: "select",
        options: [
          {
            label: "India Standard Time",
            value: "Asia/Kolkata",
          },
          {
            label: "UTC",
            value: "UTC",
          },
          {
            label: "Singapore",
            value: "Asia/Singapore",
          },
        ],
      },
      {
        key: "dateFormat",
        label: "Date format",
        type: "select",
        options: [
          {
            label: "DD/MM/YYYY",
            value: "DD/MM/YYYY",
          },
          {
            label: "MM/DD/YYYY",
            value: "MM/DD/YYYY",
          },
          {
            label: "YYYY-MM-DD",
            value: "YYYY-MM-DD",
          },
        ],
      },
      {
        key: "timeFormat",
        label: "Time format",
        type: "select",
        options: [
          {
            label: "12-hour",
            value: "12h",
          },
          {
            label: "24-hour",
            value: "24h",
          },
        ],
      },
      {
        key: "currency",
        label: "Currency code",
        type: "text",
        description: "Use a 3-letter code, for example INR.",
      },
      {
        key: "language",
        label: "Language code",
        type: "text",
        description: "For example en or ta.",
      },
    ],
  },

  {
    key: "notifications",
    label: "Notifications",
    description: "Choose which alerts are enabled",
    icon: Bell,
    fields: [
      {
        key: "inAppEnabled",
        label: "In-app notifications",
        type: "toggle",
      },
      {
        key: "emailEnabled",
        label: "Email notifications",
        type: "toggle",
      },
      {
        key: "smsEnabled",
        label: "SMS notifications",
        type: "toggle",
      },
      {
        key: "lowStockAlerts",
        label: "Low stock alerts",
        type: "toggle",
      },
      {
        key: "expiryAlerts",
        label: "Medicine expiry alerts",
        type: "toggle",
      },
      {
        key: "billingAlerts",
        label: "Billing alerts",
        type: "toggle",
      },
      {
        key: "appointmentAlerts",
        label: "Appointment alerts",
        type: "toggle",
      },
      {
        key: "newAdmissionAlerts",
        label: "New admission alerts",
        type: "toggle",
      },
    ],
  },

  {
    key: "security",
    label: "Security",
    description: "Account and session policy preferences",
    icon: ShieldCheck,
    fields: [
      {
        key: "sessionTimeoutMinutes",
        label: "Session timeout (minutes)",
        type: "number",
        min: 5,
        max: 1440,
      },
      {
        key: "passwordMinLength",
        label: "Minimum password length",
        type: "number",
        min: 8,
        max: 64,
      },
      {
        key: "requireUppercase",
        label: "Require uppercase letter",
        type: "toggle",
      },
      {
        key: "requireNumber",
        label: "Require number",
        type: "toggle",
      },
      {
        key: "requireSpecialCharacter",
        label: "Require special character",
        type: "toggle",
      },
      {
        key: "twoFactorEnabled",
        label: "Two-factor authentication",
        type: "toggle",
      },
      {
        key: "loginAlerts",
        label: "Login alerts",
        type: "toggle",
      },
    ],
  },

  {
    key: "billing",
    label: "Billing & Tax",
    description: "Invoice defaults and tax preferences",
    icon: CreditCard,
    fields: [
      {
        key: "gstEnabled",
        label: "Enable GST",
        type: "toggle",
      },
      {
        key: "defaultGstPercent",
        label: "Default GST (%)",
        type: "number",
        min: 0,
        max: 100,
      },
      {
        key: "invoicePrefix",
        label: "Invoice prefix",
        type: "text",
      },
      {
        key: "nextInvoiceNumber",
        label: "Next invoice number",
        type: "number",
        min: 1,
      },
      {
        key: "invoiceFooter",
        label: "Invoice footer",
        type: "text",
      },
      {
        key: "roundOffEnabled",
        label: "Enable invoice round-off",
        type: "toggle",
      },
    ],
  },

  {
    key: "pharmacy",
    label: "Pharmacy",
    description: "Inventory and medicine tracking defaults",
    icon: Package,
    fields: [
      {
        key: "expiryAlertDays",
        label: "Expiry alert lead time (days)",
        type: "number",
        min: 0,
        max: 3650,
      },
      {
        key: "lowStockThreshold",
        label: "Low stock threshold",
        type: "number",
        min: 0,
      },
      {
        key: "reorderLevel",
        label: "Reorder level",
        type: "number",
        min: 0,
      },
      {
        key: "batchTrackingEnabled",
        label: "Enable batch tracking",
        type: "toggle",
      },
      {
        key: "allowNegativeStock",
        label: "Allow negative stock",
        type: "toggle",
      },
      {
        key: "autoReorderEnabled",
        label: "Enable automatic reorder preference",
        type: "toggle",
      },
    ],
  },

  {
    key: "appointments",
    label: "Appointments",
    description: "Appointment booking defaults",
    icon: CalendarDays,
    fields: [
      {
        key: "defaultDurationMinutes",
        label: "Default duration (minutes)",
        type: "number",
        min: 5,
        max: 480,
      },
      {
        key: "allowOnlineBooking",
        label: "Allow online booking",
        type: "toggle",
      },
      {
        key: "requireConfirmation",
        label: "Require confirmation",
        type: "toggle",
      },
      {
        key: "cancellationWindowHours",
        label: "Cancellation window (hours)",
        type: "number",
        min: 0,
        max: 720,
      },
      {
        key: "allowRescheduling",
        label: "Allow rescheduling",
        type: "toggle",
      },
    ],
  },

  {
    key: "system",
    label: "System & Backup",
    description: "Retention and maintenance preferences",
    icon: Database,
    fields: [
      {
        key: "backupFrequency",
        label: "Backup frequency",
        type: "select",
        options: [
          {
            label: "Daily",
            value: "daily",
          },
          {
            label: "Weekly",
            value: "weekly",
          },
          {
            label: "Monthly",
            value: "monthly",
          },
          {
            label: "Disabled",
            value: "disabled",
          },
        ],
      },
      {
        key: "dataRetentionDays",
        label: "Data retention (days)",
        type: "number",
        min: 1,
        max: 36500,
      },
      {
        key: "maintenanceMode",
        label: "Maintenance mode preference",
        type: "toggle",
      },
    ],
  },

  {
    key: "userPreferences",
    label: "User Preferences",
    description: "Personal dashboard appearance",
    icon: UserRoundCog,
    fields: [
      {
        key: "theme",
        label: "Theme",
        type: "select",
        options: [
          {
            label: "System",
            value: "system",
          },
          {
            label: "Light",
            value: "light",
          },
          {
            label: "Dark",
            value: "dark",
          },
        ],
      },
      {
        key: "compactSidebar",
        label: "Compact sidebar",
        type: "toggle",
      },
      {
        key: "dashboardLayout",
        label: "Dashboard layout",
        type: "select",
        options: [
          {
            label: "Comfortable",
            value: "comfortable",
          },
          {
            label: "Compact",
            value: "compact",
          },
        ],
      },
    ],
  },
];

/* =========================================
   HELPER FUNCTIONS
========================================= */

function getSectionDraft(
  settings: Settings,
  section: SettingsSection,
): Record<string, unknown> {
  return {
    ...settings[section],
  };
}

/* =========================================
   SETTINGS VIEW
========================================= */

export default function SettingsView() {
  const [settings, setSettings] = useState<Settings | null>(null);

  const [active, setActive] =
    useState<SettingsSection>("general");

  const [draft, setDraft] = useState<Record<string, unknown>>({});

  const [loading, setLoading] = useState(true);

  const [saving, setSaving] = useState(false);

  const [message, setMessage] = useState<Message | null>(null);

  const current = useMemo(
    () => sections.find((section) => section.key === active)!,
    [active],
  );

  /* =========================================
     LOAD SETTINGS
  ========================================= */

  const loadSettings = useCallback(async () => {
    setLoading(true);
    setMessage(null);

    try {
      const data = await getSettings();

      setSettings(data);
      setDraft(getSectionDraft(data, active));
    } catch (error) {
      setMessage({
        type: "error",
        text:
          error instanceof Error
            ? error.message
            : "Unable to load settings.",
      });
    } finally {
      setLoading(false);
    }
  }, [active]);

  useEffect(() => {
    void loadSettings();
  }, [loadSettings]);

  /* =========================================
     CHANGE SECTION
  ========================================= */

  const changeSection = (key: SettingsSection) => {
    if (!settings) return;

    setActive(key);
    setDraft(getSectionDraft(settings, key));
    setMessage(null);
  };

  /* =========================================
     UPDATE FIELD
  ========================================= */

  const updateField = (key: string, value: unknown) => {
    setDraft((previous) => ({
      ...previous,
      [key]: value,
    }));

    setMessage(null);
  };

  /* =========================================
     VALIDATE FORM
  ========================================= */

  const validateDraft = (): string | null => {
    for (const field of current.fields) {
      const value = draft[field.key];

      if (field.type === "number") {
        if (value === "" || value === undefined || value === null) {
          return `${field.label} is required.`;
        }

        const numberValue = Number(value);

        if (!Number.isFinite(numberValue)) {
          return `${field.label} must be a valid number.`;
        }

        if (
          field.min !== undefined &&
          numberValue < field.min
        ) {
          return `${field.label} must be at least ${field.min}.`;
        }

        if (
          field.max !== undefined &&
          numberValue > field.max
        ) {
          return `${field.label} cannot exceed ${field.max}.`;
        }
      }
    }

    if (active === "general") {
      const currency = String(draft.currency ?? "");

      if (!/^[A-Z]{3}$/.test(currency)) {
        return "Currency must be a 3-letter uppercase code, such as INR.";
      }
    }

    return null;
  };

  /* =========================================
     SAVE SETTINGS
  ========================================= */

  const save = async () => {
    const validationError = validateDraft();

    if (validationError) {
      setMessage({
        type: "error",
        text: validationError,
      });

      return;
    }

    setSaving(true);
    setMessage(null);

    try {
      const updated = await saveSettingsSection(active, draft);

      setSettings(updated);
      setDraft(getSectionDraft(updated, active));

      setMessage({
        type: "success",
        text: `${current.label} settings saved successfully.`,
      });
    } catch (error) {
      setMessage({
        type: "error",
        text:
          error instanceof Error
            ? error.message
            : "Unable to save settings.",
      });
    } finally {
      setSaving(false);
    }
  };

  /* =========================================
     RESET SETTINGS
  ========================================= */

  const reset = async () => {
    const confirmed = window.confirm(
      "Are you sure you want to reset all hospital settings to their default values?",
    );

    if (!confirmed) return;

    setSaving(true);
    setMessage(null);

    try {
      const updated = await resetSettings();

      setSettings(updated);
      setDraft(getSectionDraft(updated, active));

      setMessage({
        type: "success",
        text: "All settings have been restored to defaults.",
      });
    } catch (error) {
      setMessage({
        type: "error",
        text:
          error instanceof Error
            ? error.message
            : "Unable to reset settings.",
      });
    } finally {
      setSaving(false);
    }
  };

  /* =========================================
     RENDER FIELD
  ========================================= */

  const renderField = (field: Field) => {
    const value = draft[field.key];

    if (field.type === "toggle") {
      return (
        <label
          key={field.key}
          className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-slate-100 p-3 transition hover:border-emerald-200 hover:bg-emerald-50/30"
        >
          <span>
            <span className="block text-sm font-semibold text-slate-800">
              {field.label}
            </span>

            {field.description && (
              <span className="mt-1 block text-xs text-slate-500">
                {field.description}
              </span>
            )}
          </span>

          <input
            type="checkbox"
            checked={Boolean(value)}
            onChange={(event) =>
              updateField(field.key, event.target.checked)
            }
            className="h-5 w-5 cursor-pointer accent-emerald-600"
          />
        </label>
      );
    }

    return (
      <label
        key={field.key}
        className={`block ${field.key === "invoiceFooter" ? "sm:col-span-2" : ""
          }`}
      >
        <span className="mb-2 block text-sm font-semibold text-slate-700">
          {field.label}
        </span>

        {field.type === "select" ? (
          <select
            value={String(value ?? "")}
            onChange={(event) =>
              updateField(field.key, event.target.value)
            }
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
          >
            {field.options?.map((option) => (
              <option
                key={option.value}
                value={option.value}
              >
                {option.label}
              </option>
            ))}
          </select>
        ) : (
          <input
            type={field.type}
            value={
              value === undefined || value === null
                ? ""
                : String(value)
            }
            min={field.min}
            max={field.max}
            step={field.type === "number" ? "any" : undefined}
            onChange={(event) => {
              const inputValue = event.target.value;

              updateField(
                field.key,
                field.type === "number"
                  ? inputValue === ""
                    ? ""
                    : Number(inputValue)
                  : inputValue,
              );
            }}
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
          />
        )}

        {field.description && (
          <span className="mt-1 block text-xs text-slate-500">
            {field.description}
          </span>
        )}
      </label>
    );
  };

  /* =========================================
     UI
  ========================================= */

  return (
    <div className="space-y-6">

      {/* HEADER */}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[.16em] text-emerald-700">
            Configuration
          </p>

          <h1 className="mt-1 text-2xl font-bold text-slate-900">
            Settings
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Manage application behaviour and operational preferences
            for your hospital.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void loadSettings()}
            disabled={loading || saving}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <RotateCcw size={16} />
            Refresh
          </button>

          <button
            type="button"
            onClick={() => void reset()}
            disabled={loading || saving}
            className="inline-flex items-center gap-2 rounded-xl border border-rose-200 bg-white px-4 py-2.5 text-sm font-semibold text-rose-700 transition hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Reset defaults
          </button>
        </div>
      </div>

      {/* MESSAGE */}

      {message && (
        <div
          className={`flex items-center gap-2 rounded-xl border px-4 py-3 text-sm ${message.type === "success"
            ? "border-emerald-200 bg-emerald-50 text-emerald-800"
            : "border-rose-200 bg-rose-50 text-rose-700"
            }`}
        >
          {message.type === "success" ? (
            <CheckCircle2 size={17} />
          ) : (
            <AlertCircle size={17} />
          )}

          {message.text}
        </div>
      )}

      {/* MAIN CONTENT */}

      <div className="grid gap-5 lg:grid-cols-[260px_minmax(0,1fr)]">

        {/* SIDEBAR */}

        <aside className="h-fit rounded-2xl border border-slate-200 bg-white p-2 shadow-sm">
          {sections.map((section) => {
            const Icon = section.icon;
            const isActive = active === section.key;

            return (
              <button
                key={section.key}
                type="button"
                onClick={() => changeSection(section.key)}
                disabled={loading || saving || !settings}
                className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left transition ${isActive
                  ? "bg-emerald-50 text-emerald-800"
                  : "text-slate-600 hover:bg-slate-50"
                  } disabled:cursor-not-allowed disabled:opacity-60`}
              >
                <span
                  className={`rounded-lg p-2 ${isActive ? "bg-white" : "bg-slate-100"
                    }`}
                >
                  <Icon size={17} />
                </span>

                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold">
                    {section.label}
                  </span>

                  <span className="block truncate text-xs opacity-70">
                    {section.description}
                  </span>
                </span>

                {isActive && <ChevronRight size={16} />}
              </button>
            );
          })}
        </aside>

        {/* SETTINGS PANEL */}

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

          {/* SECTION HEADER */}

          <div className="border-b border-slate-100 px-5 py-4 sm:px-6">
            <h2 className="text-lg font-bold text-slate-900">
              {current.label}
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              {current.description}
            </p>
          </div>

          {/* FORM */}

          {loading ? (
            <div className="flex min-h-64 items-center justify-center text-sm text-slate-500">
              <Loader2
                className="mr-2 animate-spin"
                size={18}
              />
              Loading settings...
            </div>
          ) : !settings ? (
            <div className="flex min-h-64 flex-col items-center justify-center gap-3 px-5 text-center">
              <AlertCircle size={28} className="text-rose-500" />

              <p className="text-sm font-medium text-slate-700">
                Settings could not be loaded.
              </p>

              <button
                type="button"
                onClick={() => void loadSettings()}
                className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800"
              >
                Try again
              </button>
            </div>
          ) : (
            <div className="grid gap-x-8 gap-y-5 p-5 sm:grid-cols-2 sm:p-6">
              {current.fields.map(renderField)}
            </div>
          )}

          {/* FOOTER */}

          <div className="flex flex-col-reverse gap-3 border-t border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <p className="text-xs text-slate-400">
              Changes apply after the related module is integrated
              with these preferences.
            </p>

            <button
              type="button"
              onClick={() => void save()}
              disabled={loading || saving || !settings}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? (
                <Loader2
                  size={16}
                  className="animate-spin"
                />
              ) : (
                <Save size={16} />
              )}

              {saving ? "Saving..." : "Save changes"}
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
