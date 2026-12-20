
"use client";

import { FormEvent, useEffect, useState } from "react";
import {
  Patient,
  PatientInput,
  PatientGender,
  PatientStatus,
  BloodGroup,
} from "@/lib/hospital-patient-api";

interface PatientFormProps {
  open: boolean;
  patient?: Patient | null;
  onClose: () => void;
  onSubmit: (data: PatientInput) => Promise<void>;
}

const bloodGroups: { value: BloodGroup; label: string }[] = [
  { value: "UNKNOWN", label: "Unknown" },
  { value: "A_POSITIVE", label: "A+" },
  { value: "A_NEGATIVE", label: "A-" },
  { value: "B_POSITIVE", label: "B+" },
  { value: "B_NEGATIVE", label: "B-" },
  { value: "AB_POSITIVE", label: "AB+" },
  { value: "AB_NEGATIVE", label: "AB-" },
  { value: "O_POSITIVE", label: "O+" },
  { value: "O_NEGATIVE", label: "O-" },
];

const inputClass =
  "mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 disabled:bg-slate-100";

const labelClass =
  "block text-xs font-semibold uppercase tracking-wide text-slate-500";

const sectionTitleClass = "mb-3 text-sm font-bold text-slate-800";

function getEmptyForm(): PatientInput {
  return {
    firstName: "",
    lastName: "",
    gender: "MALE",
    dateOfBirth: "",
    bloodGroup: "UNKNOWN",
    phone: "",
    alternatePhone: "",
    email: "",
    address: "",
    city: "",
    state: "",
    country: "India",
    pincode: "",
    emergencyContact: {
      name: "",
      relationship: "",
      phone: "",
    },
    allergies: [],
    medicalConditions: [],
    currentMedications: [],
    insurance: {
      provider: "",
      policyNumber: "",
      validUntil: "",
    },
    status: "ACTIVE",
  };
}

function formatDate(value?: string | null): string {
  if (!value) return "";

  return value.slice(0, 10);
}

function parseCommaSeparated(value: string): string[] {
  return value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function getTodayDate(): string {
  const today = new Date();

  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

export default function PatientForm({
  open,
  patient,
  onClose,
  onSubmit,
}: PatientFormProps) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [form, setForm] = useState<PatientInput>(getEmptyForm());

  // Separate text states for comma-separated inputs
  const [allergiesText, setAllergiesText] = useState("");
  const [medicalConditionsText, setMedicalConditionsText] = useState("");
  const [currentMedicationsText, setCurrentMedicationsText] = useState("");

  // Load patient data when editing
  useEffect(() => {
    if (!open) return;

    if (patient) {
      setForm({
        firstName: patient.firstName || "",
        lastName: patient.lastName || "",
        gender: patient.gender || "MALE",
        dateOfBirth: formatDate(patient.dateOfBirth),
        bloodGroup: patient.bloodGroup || "UNKNOWN",
        phone: patient.phone || "",
        alternatePhone: patient.alternatePhone || "",
        email: patient.email || "",
        address: patient.address || "",
        city: patient.city || "",
        state: patient.state || "",
        country: patient.country || "India",
        pincode: patient.pincode || "",

        emergencyContact: {
          name: patient.emergencyContact?.name || "",
          relationship: patient.emergencyContact?.relationship || "",
          phone: patient.emergencyContact?.phone || "",
        },

        allergies: patient.allergies || [],
        medicalConditions: patient.medicalConditions || [],
        currentMedications: patient.currentMedications || [],

        insurance: {
          provider: patient.insurance?.provider || "",
          policyNumber: patient.insurance?.policyNumber || "",
          validUntil: formatDate(patient.insurance?.validUntil),
        },

        status: patient.status || "ACTIVE",
      });

      setAllergiesText((patient.allergies || []).join(", "));
      setMedicalConditionsText(
        (patient.medicalConditions || []).join(", ")
      );
      setCurrentMedicationsText(
        (patient.currentMedications || []).join(", ")
      );
    } else {
      setForm(getEmptyForm());
      setAllergiesText("");
      setMedicalConditionsText("");
      setCurrentMedicationsText("");
    }

    setError("");
  }, [open, patient]);

  function setField<K extends keyof PatientInput>(
    key: K,
    value: PatientInput[K]
  ) {
    setForm((previous) => ({
      ...previous,
      [key]: value,
    }));
  }

  function setEmergency(
    key: "name" | "relationship" | "phone",
    value: string
  ) {
    setForm((previous) => ({
      ...previous,
      emergencyContact: {
        ...previous.emergencyContact,
        [key]: value,
      },
    }));
  }

  function setInsurance(
    key: "provider" | "policyNumber" | "validUntil",
    value: string
  ) {
    setForm((previous) => ({
      ...previous,
      insurance: {
        ...previous.insurance,
        [key]: value,
      },
    }));
  }

  function buildPayload(): PatientInput {
    const emergencyContact = {
      name: form.emergencyContact?.name?.trim() || "",
      relationship: form.emergencyContact?.relationship?.trim() || "",
      phone: form.emergencyContact?.phone?.trim() || "",
    };

    const insurance = {
      provider: form.insurance?.provider?.trim() || "",
      policyNumber: form.insurance?.policyNumber?.trim() || "",
      validUntil: form.insurance?.validUntil || "",
    };

    const hasEmergencyContact = Object.values(emergencyContact).some(Boolean);
    const hasInsurance = Object.values(insurance).some(Boolean);

    return {
      firstName: form.firstName.trim(),
      lastName: form.lastName.trim(),
      gender: form.gender,
      dateOfBirth: form.dateOfBirth || undefined,
      bloodGroup: form.bloodGroup || "UNKNOWN",

      phone: form.phone.trim(),
      alternatePhone: form.alternatePhone?.trim() || "",
      email: form.email?.trim().toLowerCase() || "",

      address: form.address?.trim() || "",
      city: form.city?.trim() || "",
      state: form.state?.trim() || "",
      country: form.country?.trim() || "India",
      pincode: form.pincode?.trim() || "",

      emergencyContact: hasEmergencyContact
        ? emergencyContact
        : undefined,

      allergies: parseCommaSeparated(allergiesText),
      medicalConditions: parseCommaSeparated(medicalConditionsText),
      currentMedications: parseCommaSeparated(currentMedicationsText),

      insurance: hasInsurance ? insurance : undefined,

      status: form.status || "ACTIVE",
    };
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (saving) return;

    setSaving(true);
    setError("");

    try {
      const payload = buildPayload();

      await onSubmit(payload);

      onClose();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to save patient. Please try again."
      );
    } finally {
      setSaving(false);
    }
  }

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/50 p-3 backdrop-blur-sm sm:p-6"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !saving) {
          onClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="patient-form-title"
        className="flex max-h-[94vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
      >
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-slate-100 px-5 py-4 sm:px-7">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-emerald-600">
              Patient management
            </p>

            <h2
              id="patient-form-title"
              className="mt-1 text-xl font-bold text-slate-900"
            >
              {patient ? "Edit patient" : "Register new patient"}
            </h2>

            <p className="mt-1 text-xs text-slate-500">
              UHID will be generated automatically after registration.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50"
            aria-label="Close"
          >
            ✕
          </button>
        </div>

        {/* Form */}
        <form
          onSubmit={handleSubmit}
          className="min-h-0 flex-1 overflow-y-auto"
        >
          <div className="space-y-6 px-5 py-5 sm:px-7">

            {error && (
              <div
                role="alert"
                className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
              >
                {error}
              </div>
            )}

            {/* Personal Information */}
            <section>
              <h3 className={sectionTitleClass}>
                Personal information
              </h3>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <label className={labelClass}>
                  First name *
                  <input
                    required
                    minLength={2}
                    maxLength={100}
                    className={inputClass}
                    value={form.firstName}
                    onChange={(e) =>
                      setField("firstName", e.target.value)
                    }
                    placeholder="First name"
                    disabled={saving}
                  />
                </label>

                <label className={labelClass}>
                  Last name *
                  <input
                    required
                    maxLength={100}
                    className={inputClass}
                    value={form.lastName}
                    onChange={(e) =>
                      setField("lastName", e.target.value)
                    }
                    placeholder="Last name"
                    disabled={saving}
                  />
                </label>

                <label className={labelClass}>
                  Gender *
                  <select
                    required
                    className={inputClass}
                    value={form.gender}
                    onChange={(e) =>
                      setField(
                        "gender",
                        e.target.value as PatientGender
                      )
                    }
                    disabled={saving}
                  >
                    <option value="MALE">Male</option>
                    <option value="FEMALE">Female</option>
                    <option value="OTHER">Other</option>
                  </select>
                </label>

                <label className={labelClass}>
                  Date of birth
                  <input
                    type="date"
                    max={getTodayDate()}
                    className={inputClass}
                    value={form.dateOfBirth || ""}
                    onChange={(e) =>
                      setField("dateOfBirth", e.target.value)
                    }
                    disabled={saving}
                  />
                </label>

                <label className={labelClass}>
                  Blood group
                  <select
                    className={inputClass}
                    value={form.bloodGroup || "UNKNOWN"}
                    onChange={(e) =>
                      setField(
                        "bloodGroup",
                        e.target.value as BloodGroup
                      )
                    }
                    disabled={saving}
                  >
                    {bloodGroups.map((item) => (
                      <option key={item.value} value={item.value}>
                        {item.label}
                      </option>
                    ))}
                  </select>
                </label>

                {patient && (
                  <label className={labelClass}>
                    Status
                    <select
                      className={inputClass}
                      value={form.status || "ACTIVE"}
                      onChange={(e) =>
                        setField(
                          "status",
                          e.target.value as PatientStatus
                        )
                      }
                      disabled={saving}
                    >
                      <option value="ACTIVE">Active</option>
                      <option value="INACTIVE">Inactive</option>
                      <option value="DECEASED">Deceased</option>
                    </select>
                  </label>
                )}
              </div>
            </section>

            {/* Contact Information */}
            <section>
              <h3 className={sectionTitleClass}>
                Contact information
              </h3>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <label className={labelClass}>
                  Phone number *
                  <input
                    required
                    type="tel"
                    className={inputClass}
                    value={form.phone}
                    onChange={(e) =>
                      setField("phone", e.target.value)
                    }
                    placeholder="9876543210"
                    disabled={saving}
                  />
                </label>

                <label className={labelClass}>
                  Alternate phone
                  <input
                    type="tel"
                    className={inputClass}
                    value={form.alternatePhone || ""}
                    onChange={(e) =>
                      setField("alternatePhone", e.target.value)
                    }
                    disabled={saving}
                  />
                </label>

                <label className={labelClass}>
                  Email
                  <input
                    type="email"
                    className={inputClass}
                    value={form.email || ""}
                    onChange={(e) =>
                      setField("email", e.target.value)
                    }
                    placeholder="patient@example.com"
                    disabled={saving}
                  />
                </label>

                <label className={`${labelClass} sm:col-span-2 lg:col-span-3`}>
                  Address
                  <input
                    className={inputClass}
                    value={form.address || ""}
                    onChange={(e) =>
                      setField("address", e.target.value)
                    }
                    disabled={saving}
                  />
                </label>

                <label className={labelClass}>
                  City
                  <input
                    className={inputClass}
                    value={form.city || ""}
                    onChange={(e) =>
                      setField("city", e.target.value)
                    }
                    disabled={saving}
                  />
                </label>

                <label className={labelClass}>
                  State
                  <input
                    className={inputClass}
                    value={form.state || ""}
                    onChange={(e) =>
                      setField("state", e.target.value)
                    }
                    disabled={saving}
                  />
                </label>

                <label className={labelClass}>
                  Country
                  <input
                    className={inputClass}
                    value={form.country || ""}
                    onChange={(e) =>
                      setField("country", e.target.value)
                    }
                    disabled={saving}
                  />
                </label>

                <label className={labelClass}>
                  Pincode
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    className={inputClass}
                    value={form.pincode || ""}
                    onChange={(e) =>
                      setField("pincode", e.target.value)
                    }
                    disabled={saving}
                  />
                </label>
              </div>
            </section>

            {/* Emergency Contact */}
            <section>
              <h3 className={sectionTitleClass}>
                Emergency contact
              </h3>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <label className={labelClass}>
                  Contact name
                  <input
                    className={inputClass}
                    value={form.emergencyContact?.name || ""}
                    onChange={(e) =>
                      setEmergency("name", e.target.value)
                    }
                    disabled={saving}
                  />
                </label>

                <label className={labelClass}>
                  Relationship
                  <input
                    className={inputClass}
                    value={form.emergencyContact?.relationship || ""}
                    onChange={(e) =>
                      setEmergency("relationship", e.target.value)
                    }
                    disabled={saving}
                  />
                </label>

                <label className={labelClass}>
                  Contact phone
                  <input
                    type="tel"
                    className={inputClass}
                    value={form.emergencyContact?.phone || ""}
                    onChange={(e) =>
                      setEmergency("phone", e.target.value)
                    }
                    disabled={saving}
                  />
                </label>
              </div>
            </section>

            {/* Clinical Information */}
            <section>
              <h3 className={sectionTitleClass}>
                Clinical information
              </h3>

              <p className="mb-3 text-xs text-slate-500">
                Enter multiple values separated by commas.
              </p>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className={labelClass}>
                  Allergies
                  <input
                    className={inputClass}
                    value={allergiesText}
                    onChange={(e) =>
                      setAllergiesText(e.target.value)
                    }
                    placeholder="Penicillin, Dust"
                    disabled={saving}
                  />
                </label>

                <label className={labelClass}>
                  Medical conditions
                  <input
                    className={inputClass}
                    value={medicalConditionsText}
                    onChange={(e) =>
                      setMedicalConditionsText(e.target.value)
                    }
                    placeholder="Diabetes, Hypertension"
                    disabled={saving}
                  />
                </label>

                <label className={labelClass}>
                  Current medications
                  <input
                    className={inputClass}
                    value={currentMedicationsText}
                    onChange={(e) =>
                      setCurrentMedicationsText(e.target.value)
                    }
                    placeholder="Metformin, Amlodipine"
                    disabled={saving}
                  />
                </label>
              </div>
            </section>

            {/* Insurance */}
            <section>
              <h3 className={sectionTitleClass}>
                Insurance information
              </h3>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <label className={labelClass}>
                  Insurance provider
                  <input
                    className={inputClass}
                    value={form.insurance?.provider || ""}
                    onChange={(e) =>
                      setInsurance("provider", e.target.value)
                    }
                    disabled={saving}
                  />
                </label>

                <label className={labelClass}>
                  Policy number
                  <input
                    className={inputClass}
                    value={form.insurance?.policyNumber || ""}
                    onChange={(e) =>
                      setInsurance("policyNumber", e.target.value)
                    }
                    disabled={saving}
                  />
                </label>

                <label className={labelClass}>
                  Insurance valid until
                  <input
                    type="date"
                    className={inputClass}
                    value={form.insurance?.validUntil || ""}
                    onChange={(e) =>
                      setInsurance("validUntil", e.target.value)
                    }
                    disabled={saving}
                  />
                </label>
              </div>
            </section>
          </div>

          {/* Footer */}
          <div className="sticky bottom-0 flex flex-col-reverse gap-2 border-t border-slate-100 bg-slate-50 px-5 py-4 sm:flex-row sm:justify-end sm:px-7">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-100 disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              disabled={saving}
              type="submit"
              className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving
                ? "Saving..."
                : patient
                  ? "Save changes"
                  : "Register patient"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
