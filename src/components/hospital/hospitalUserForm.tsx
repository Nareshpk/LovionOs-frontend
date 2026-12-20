
"use client";

import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import {
  createHospitalUser,
  updateHospitalUser,
  type HospitalUser,
  type HospitalUserPayload,
  type HospitalUserRole,
  type HospitalUserStatus,
  type LinkedProfileType,
} from "@/lib/hospital-user-api";
import { getDepartments } from "@/lib/hospital-department-api";
import { API_URL } from "@/lib/api";

type DepartmentOption = {
  _id: string;
  departmentName: string;
};

type LinkedProfileOption = {
  _id: string;
  name: string;
  code?: string;
};

interface Props {
  user?: HospitalUser | null;
  onClose: () => void;
  onSaved: () => void;
}

const roles: { value: HospitalUserRole; label: string }[] = [
  { value: "HOSPITAL_ADMIN", label: "Hospital Admin" },
  { value: "DOCTOR", label: "Doctor" },
  { value: "NURSE", label: "Nurse" },
  { value: "RECEPTIONIST", label: "Receptionist" },
  { value: "PHARMACIST", label: "Pharmacist" },
  { value: "LAB_TECHNICIAN", label: "Lab Technician" },
  { value: "BILLING_STAFF", label: "Billing Staff" },
  { value: "HR_MANAGER", label: "HR Manager" },
  { value: "ACCOUNTANT", label: "Accountant" },
  { value: "STAFF", label: "Staff" },
];

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-50";

const labelClass =
  "mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500";

function getDepartmentId(value: HospitalUser["departmentId"]) {
  return typeof value === "string" ? value : value?._id || "";
}

function getProfileEndpoint(type: LinkedProfileType) {
  switch (type) {
    case "DOCTOR":
      return "doctors";
    case "NURSE":
      return "nurses";
    case "STAFF":
      return "staff";
    default:
      return "";
  }
}

function getProfileName(profile: any): string {
  if (!profile) return "";

  return (
    profile.fullName ||
    [profile.firstName, profile.lastName].filter(Boolean).join(" ") ||
    profile.name ||
    ""
  );
}

function getProfileCode(profile: any, type: LinkedProfileType) {
  if (type === "DOCTOR") {
    return profile.doctorCode || profile.registrationNumber || "";
  }

  if (type === "NURSE") {
    return profile.nurseId || profile.registrationNumber || "";
  }

  if (type === "STAFF") {
    return profile.employeeId || profile.employeeCode || "";
  }

  return "";
}

async function fetchWithAuth(url: string) {
  const token = localStorage.getItem("pharmaos_token");

  const response = await fetch(url, {
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });

  if (response.status === 401) {
    localStorage.removeItem("pharmaos_token");
    localStorage.removeItem("pharmaos_user");
    window.location.href = "/login";
    throw new Error("Session expired");
  }

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.message || "Unable to load profiles");
  }

  return data;
}

export default function HospitalUserForm({
  user,
  onClose,
  onSaved,
}: Props) {
  const [departments, setDepartments] = useState<DepartmentOption[]>([]);
  const [profiles, setProfiles] = useState<LinkedProfileOption[]>([]);

  const [loading, setLoading] = useState(false);
  const [profileLoading, setProfileLoading] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);

  const [error, setError] = useState("");

  const [profileSearch, setProfileSearch] = useState("");
  const [selectedProfileName, setSelectedProfileName] = useState("");

  const [form, setForm] = useState({
    firstName: user?.firstName || "",
    lastName: user?.lastName || "",
    email: user?.email || "",
    phone: user?.phone || "",
    password: "",
    role: (user?.role || "RECEPTIONIST") as HospitalUserRole,
    departmentId: getDepartmentId(user?.departmentId),
    linkedProfileType: (user?.linkedProfileType || "NONE") as LinkedProfileType,
    linkedProfileId: user?.linkedProfileId || "",
    status: (user?.status || "ACTIVE") as HospitalUserStatus,
  });

  useEffect(() => {
    let active = true;

    getDepartments({ page: 1, limit: 200 })
      .then((result) => {
        if (active) {
          setDepartments(result.departments || []);
        }
      })
      .catch((err) => {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load departments"
          );
        }
      });

    return () => {
      active = false;
    };
  }, []);

  // Load selected profile name when editing an existing user.
  useEffect(() => {
    if (
      !user?.linkedProfileId ||
      !user.linkedProfileType ||
      user.linkedProfileType === "NONE"
    ) {
      return;
    }

    let active = true;

    async function loadSelectedProfile() {
      try {
        const endpoint = getProfileEndpoint(user!.linkedProfileType);

        const data = await fetchWithAuth(
          `${API_URL}/hospital/${endpoint}/${user!.linkedProfileId}`
        );

        const profile =
          data.doctor || data.nurse || data.staff || data.entity;

        if (active && profile) {
          setSelectedProfileName(getProfileName(profile));
          setProfileSearch(getProfileName(profile));
        }
      } catch (err) {
        console.error("Unable to load linked profile:", err);
      }
    }

    loadSelectedProfile();

    return () => {
      active = false;
    };
  }, [user?.linkedProfileId, user?.linkedProfileType]);

  // Search Doctor / Nurse / Staff records automatically.
  useEffect(() => {
    if (
      form.linkedProfileType === "NONE" ||
      profileSearch.trim().length < 1
    ) {
      setProfiles([]);
      return;
    }

    let active = true;

    const timer = setTimeout(async () => {
      try {
        setProfileLoading(true);

        const endpoint = getProfileEndpoint(form.linkedProfileType);

        const query = new URLSearchParams({
          page: "1",
          limit: "10",
          search: profileSearch.trim(),
        });

        const data = await fetchWithAuth(
          `${API_URL}/hospital/${endpoint}?${query.toString()}`
        );

        const records =
          data.doctors ||
          data.nurses ||
          data.staff ||
          data.entities ||
          [];

        if (active) {
          const options: LinkedProfileOption[] = records.map(
            (item: any) => ({
              _id: item._id,
              name: getProfileName(item),
              code: getProfileCode(item, form.linkedProfileType),
            })
          );

          setProfiles(options);
          setShowSuggestions(true);
        }
      } catch (err) {
        if (active) {
          setProfiles([]);
          setError(
            err instanceof Error
              ? err.message
              : "Unable to search profiles"
          );
        }
      } finally {
        if (active) {
          setProfileLoading(false);
        }
      }
    }, 300);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [profileSearch, form.linkedProfileType]);

  function change<K extends keyof typeof form>(
    key: K,
    value: (typeof form)[K]
  ) {
    setForm((current) => ({
      ...current,
      [key]: value,
    }));
  }

  function handleProfileTypeChange(value: LinkedProfileType) {
    change("linkedProfileType", value);
    change("linkedProfileId", "");

    setProfileSearch("");
    setSelectedProfileName("");
    setProfiles([]);
    setShowSuggestions(false);
  }

  function selectProfile(profile: LinkedProfileOption) {
    // Display the name in the input.
    setSelectedProfileName(profile.name);
    setProfileSearch(profile.name);

    // Store only MongoDB ObjectId for backend.
    change("linkedProfileId", profile._id);

    setShowSuggestions(false);
    setProfiles([]);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setLoading(true);
    setError("");

    if (
      form.linkedProfileType !== "NONE" &&
      !form.linkedProfileId
    ) {
      setError("Please select a valid Doctor, Nurse or Staff profile.");
      setLoading(false);
      return;
    }

    const payload: HospitalUserPayload = {
      firstName: form.firstName.trim(),
      lastName: form.lastName.trim(),
      email: form.email.trim().toLowerCase(),
      phone: form.phone.trim() || undefined,
      role: form.role,
      departmentId: form.departmentId || undefined,
      linkedProfileType: form.linkedProfileType,
      linkedProfileId:
        form.linkedProfileType === "NONE"
          ? undefined
          : form.linkedProfileId,
      status: form.status,
      ...(!user ? { password: form.password } : {}),
    };

    try {
      if (user) {
        await updateHospitalUser(user._id, payload);
      } else {
        await createHospitalUser(payload);
      }

      onSaved();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to save user"
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-3 backdrop-blur-sm">
      <div className="flex max-h-[94vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">

        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              {user ? "Edit User" : "Create Hospital User"}
            </h2>

            <p className="mt-0.5 text-xs text-slate-500">
              Login account, role and profile assignment
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-3 py-2 text-sm text-slate-500 hover:bg-slate-100"
          >
            ✕
          </button>
        </div>

        <form onSubmit={submit} className="overflow-y-auto px-6 py-5">

          {error && (
            <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">

            <Field label="First Name *">
              <input
                required
                className={inputClass}
                value={form.firstName}
                onChange={(e) => change("firstName", e.target.value)}
              />
            </Field>

            <Field label="Last Name *">
              <input
                required
                className={inputClass}
                value={form.lastName}
                onChange={(e) => change("lastName", e.target.value)}
              />
            </Field>

            <Field label="Email *">
              <input
                required
                type="email"
                className={inputClass}
                value={form.email}
                onChange={(e) => change("email", e.target.value)}
              />
            </Field>

            <Field label="Phone">
              <input
                type="tel"
                className={inputClass}
                value={form.phone}
                onChange={(e) => change("phone", e.target.value)}
              />
            </Field>

            {!user && (
              <Field label="Initial Password *">
                <input
                  required
                  minLength={8}
                  type="password"
                  autoComplete="new-password"
                  className={inputClass}
                  value={form.password}
                  onChange={(e) => change("password", e.target.value)}
                  placeholder="Minimum 8 characters"
                />
              </Field>
            )}

            <Field label="Role *">
              <select
                required
                className={inputClass}
                value={form.role}
                onChange={(e) =>
                  change("role", e.target.value as HospitalUserRole)
                }
              >
                {roles.map((role) => (
                  <option key={role.value} value={role.value}>
                    {role.label}
                  </option>
                ))}
              </select>
            </Field>

            <Field label="Department">
              <select
                className={inputClass}
                value={form.departmentId}
                onChange={(e) => change("departmentId", e.target.value)}
              >
                <option value="">No department</option>

                {departments.map((department) => (
                  <option key={department._id} value={department._id}>
                    {department.departmentName}
                  </option>
                ))}
              </select>
            </Field>

            <Field label="Account Status">
              <select
                className={inputClass}
                value={form.status}
                onChange={(e) =>
                  change("status", e.target.value as HospitalUserStatus)
                }
              >
                <option value="ACTIVE">Active</option>
                <option value="INACTIVE">Inactive</option>
                <option value="LOCKED">Locked</option>
              </select>
            </Field>

            {/* Linked Profile Type */}
            <Field label="Linked Profile Type">
              <select
                className={inputClass}
                value={form.linkedProfileType}
                onChange={(e) =>
                  handleProfileTypeChange(
                    e.target.value as LinkedProfileType
                  )
                }
              >
                <option value="NONE">No linked profile</option>
                <option value="DOCTOR">Doctor</option>
                <option value="NURSE">Nurse</option>
                <option value="STAFF">Staff</option>
              </select>
            </Field>

            {/* Linked Profile Autocomplete */}
            {form.linkedProfileType !== "NONE" && (
              <div className="relative md:col-span-2">
                <Field label={`Select ${form.linkedProfileType} *`}>
                  <div className="relative">
                    <input
                      required
                      autoComplete="off"
                      className={inputClass}
                      placeholder={`Search ${form.linkedProfileType.toLowerCase()} name...`}
                      value={profileSearch}
                      onFocus={() => {
                        if (profiles.length > 0) {
                          setShowSuggestions(true);
                        }
                      }}
                      onChange={(e) => {
                        setProfileSearch(e.target.value);
                        setSelectedProfileName("");
                        change("linkedProfileId", "");
                        setShowSuggestions(true);
                      }}
                    />

                    {profileLoading && (
                      <span className="absolute right-3 top-3 text-xs text-slate-400">
                        Searching...
                      </span>
                    )}

                    {showSuggestions &&
                      profileSearch.trim().length > 0 && (
                        <div className="absolute left-0 right-0 top-full z-20 mt-1 max-h-56 overflow-y-auto rounded-xl border border-slate-200 bg-white py-1 shadow-xl">

                          {profiles.length > 0 ? (
                            profiles.map((profile) => (
                              <button
                                key={profile._id}
                                type="button"
                                onClick={() => selectProfile(profile)}
                                className="flex w-full items-center justify-between px-4 py-3 text-left transition hover:bg-emerald-50"
                              >
                                <div>
                                  <p className="text-sm font-semibold text-slate-800">
                                    {profile.name}
                                  </p>

                                  {profile.code && (
                                    <p className="mt-0.5 text-xs text-slate-400">
                                      {profile.code}
                                    </p>
                                  )}
                                </div>

                                <span className="text-xs font-medium text-emerald-600">
                                  Select
                                </span>
                              </button>
                            ))
                          ) : (
                            !profileLoading && (
                              <p className="px-4 py-3 text-sm text-slate-500">
                                No matching profiles found.
                              </p>
                            )
                          )}
                        </div>
                      )}
                  </div>
                </Field>

                {/* Selected profile display */}
                {form.linkedProfileId && (
                  <div className="mt-2 flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2">
                    <div>
                      <p className="text-xs font-semibold text-emerald-700">
                        Selected: {selectedProfileName || profileSearch}
                      </p>

                      <p className="mt-0.5 text-[10px] text-emerald-600">
                        Profile selected successfully
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        change("linkedProfileId", "");
                        setProfileSearch("");
                        setSelectedProfileName("");
                      }}
                      className="text-xs font-semibold text-rose-600 hover:text-rose-700"
                    >
                      Remove
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="mt-6 flex flex-col-reverse justify-end gap-2 border-t border-slate-100 pt-4 sm:flex-row">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>

            <button
              disabled={loading}
              type="submit"
              className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-60"
            >
              {loading
                ? "Saving..."
                : user
                  ? "Update User"
                  : "Create User"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <label className="block">
      <span className={labelClass}>{label}</span>
      {children}
    </label>
  );
}
