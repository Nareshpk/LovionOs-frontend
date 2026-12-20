
"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";

import {
  extractList,
  NursingNote,
  nursingApi,
} from "@/lib/nursing-station.api";

import {
  PageShell,
  Notice,
  Panel,
  Field,
  inputClass,
  buttonClass,
  Empty,
  formatDate,
} from "@/components/hospital/nursing-ui";

// ======================================================
// TYPES
// ======================================================

interface Patient {
  _id: string;
  firstName?: string;
  lastName?: string;
  fullName?: string;
  patientName?: string;
  name?: string;
  uhid?: string;
  phone?: string;
  status?: string;
}

interface IPDAdmission {
  _id: string;
  admissionNumber?: string;
  patientId: Patient | string;
  status: string;
}

interface PopulatedReference {
  _id?: string;
  admissionNumber?: string;
  firstName?: string;
  lastName?: string;
  fullName?: string;
  patientName?: string;
  name?: string;
  uhid?: string;
}

// ======================================================
// INITIAL STATE
// ======================================================

const initial = {
  patientId: "",
  admissionId: "",
  category: "GENERAL",
  note: "",
};

// ======================================================
// HELPERS
// ======================================================

function getPatientId(value: Patient | string | undefined): string {
  if (!value) return "";

  return typeof value === "string" ? value : value._id;
}

function getPatientName(patient: Patient | undefined): string {
  if (!patient) return "";

  return (
    patient.fullName ||
    patient.patientName ||
    patient.name ||
    [patient.firstName, patient.lastName]
      .filter(Boolean)
      .join(" ")
      .trim() ||
    ""
  );
}

function getReferenceId(value: unknown): string {
  if (!value) return "";

  if (typeof value === "string") return value;

  if (typeof value === "object" && "_id" in value) {
    const id = (value as PopulatedReference)._id;
    return typeof id === "string" ? id : "";
  }

  return "";
}

function getErrorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : "Something went wrong.";
}

// ======================================================
// COMPONENT
// ======================================================

export default function NursingNotesPage() {
  const [form, setForm] = useState(initial);

  const [items, setItems] = useState<NursingNote[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [admissions, setAdmissions] = useState<IPDAdmission[]>([]);

  // Patient autocomplete
  const [patientSearch, setPatientSearch] = useState("");
  const [showPatientDropdown, setShowPatientDropdown] = useState(false);

  // Messages and loading
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [saving, setSaving] = useState(false);
  const [loadingPatients, setLoadingPatients] = useState(true);
  const [loadingNotes, setLoadingNotes] = useState(false);

  // ====================================================
  // PATIENT LOOKUP
  // ====================================================

  const patientById = useMemo(() => {
    const map = new Map<string, Patient>();

    patients.forEach((patient) => {
      map.set(patient._id, patient);
    });

    admissions.forEach((admission) => {
      const patient = admission.patientId;

      if (
        patient &&
        typeof patient === "object" &&
        patient._id
      ) {
        map.set(patient._id, patient);
      }
    });

    return map;
  }, [patients, admissions]);

  const admissionById = useMemo(() => {
    const map = new Map<string, IPDAdmission>();

    admissions.forEach((admission) => {
      map.set(admission._id, admission);
    });

    return map;
  }, [admissions]);

  // Resolve patient name whether patientId is a string or object
  function getNotePatientName(value: unknown): string {
    if (!value) return "Unknown Patient";

    if (typeof value === "object") {
      const patient = value as Patient;

      const populatedName = getPatientName(patient);

      if (populatedName) return populatedName;

      const patientId = getReferenceId(value);
      const matchedPatient = patientById.get(patientId);

      return (
        getPatientName(matchedPatient) ||
        patient.uhid ||
        "Patient details unavailable"
      );
    }

    if (typeof value === "string") {
      const matchedPatient = patientById.get(value);

      return (
        getPatientName(matchedPatient) ||
        "Patient details unavailable"
      );
    }

    return "Unknown Patient";
  }

  // Resolve admission number whether admissionId is a string or object
  function getNoteAdmissionNumber(value: unknown): string {
    if (!value) return "—";

    if (typeof value === "object") {
      const admission = value as PopulatedReference;

      if (admission.admissionNumber) {
        return admission.admissionNumber;
      }

      const admissionId = getReferenceId(value);

      return (
        admissionById.get(admissionId)?.admissionNumber ||
        admissionId ||
        "—"
      );
    }

    if (typeof value === "string") {
      return (
        admissionById.get(value)?.admissionNumber ||
        value
      );
    }

    return "—";
  }

  // ====================================================
  // FILTER PATIENTS
  // ====================================================

  const filteredPatients = useMemo(() => {
    const search = patientSearch.trim().toLowerCase();

    if (!search) {
      return patients.slice(0, 10);
    }

    return patients
      .filter((patient) => {
        const name = getPatientName(patient).toLowerCase();
        const uhid = (patient.uhid || "").toLowerCase();
        const phone = (patient.phone || "").toLowerCase();

        return (
          name.includes(search) ||
          uhid.includes(search) ||
          phone.includes(search)
        );
      })
      .slice(0, 10);
  }, [patients, patientSearch]);

  // ====================================================
  // LOAD NURSING NOTES
  // ====================================================

  async function load() {
    setLoadingNotes(true);

    try {
      const result = await nursingApi.listNotes({
        page: 1,
        limit: 50,
      });

      setItems(extractList<NursingNote>(result));
    } catch (loadError) {
      setError(getErrorMessage(loadError));
    } finally {
      setLoadingNotes(false);
    }
  }

  // ====================================================
  // LOAD ACTIVE IPD ADMISSIONS AND PATIENTS
  // ====================================================

  async function loadPatientsAndAdmissions() {
    setLoadingPatients(true);
    setError("");

    try {
      const result = await nursingApi.listActiveAdmissions();

      const admissionList = extractList<IPDAdmission>(result);

      const admittedList = admissionList.filter(
        (admission) =>
          admission.status?.toUpperCase() === "ADMITTED"
      );

      setAdmissions(admittedList);

      const patientMap = new Map<string, Patient>();

      admittedList.forEach((admission) => {
        const patient = admission.patientId;

        if (
          patient &&
          typeof patient === "object" &&
          patient._id
        ) {
          patientMap.set(patient._id, patient);
        }
      });

      setPatients(Array.from(patientMap.values()));
    } catch (loadError) {
      setError(
        getErrorMessage(loadError) ||
        "Unable to load admitted patients."
      );
    } finally {
      setLoadingPatients(false);
    }
  }

  // ====================================================
  // INITIAL LOAD
  // ====================================================

  useEffect(() => {
    void load();
    void loadPatientsAndAdmissions();
  }, []);

  // ====================================================
  // SELECT PATIENT
  // ====================================================

  function handlePatientSelect(patient: Patient) {
    const matchingAdmission = admissions.find(
      (admission) =>
        getPatientId(admission.patientId) === patient._id &&
        admission.status?.toUpperCase() === "ADMITTED"
    );

    if (!matchingAdmission) {
      setError("No active IPD admission found for this patient.");
      return;
    }

    setForm((previous) => ({
      ...previous,
      patientId: patient._id,
      admissionId: matchingAdmission._id,
    }));

    setPatientSearch(
      `${getPatientName(patient) || "Unknown Patient"}${patient.uhid ? ` (${patient.uhid})` : ""
      }`
    );

    setShowPatientDropdown(false);
    setError("");
    setSuccess("");
  }

  // ====================================================
  // PATIENT SEARCH
  // ====================================================

  function handlePatientSearch(value: string) {
    setPatientSearch(value);
    setShowPatientDropdown(true);

    setForm((previous) => ({
      ...previous,
      patientId: "",
      admissionId: "",
    }));

    setError("");
    setSuccess("");
  }

  // ====================================================
  // SUBMIT NURSING NOTE
  // ====================================================

  async function submit(e: FormEvent) {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (!form.patientId) {
      setError("Please select a patient.");
      return;
    }

    if (!form.admissionId) {
      setError("No active IPD admission found for this patient.");
      return;
    }

    if (!form.note.trim()) {
      setError("Please enter a nursing note.");
      return;
    }

    setSaving(true);

    try {
      await nursingApi.createNote({
        ...form,
        note: form.note.trim(),
      });

      setForm(initial);
      setPatientSearch("");
      setShowPatientDropdown(false);

      setSuccess("Nursing note saved successfully.");

      await load();
    } catch (submitError) {
      setError(getErrorMessage(submitError));
    } finally {
      setSaving(false);
    }
  }

  // ====================================================
  // RENDER
  // ====================================================

  return (
    <PageShell
      title="Nursing Notes"
      description="Document nursing assessments, care plans, handovers and incidents."
    >
      {error && <Notice tone="error">{error}</Notice>}
      {success && <Notice tone="success">{success}</Notice>}

      <Panel title="Create Nursing Note">
        <form
          onSubmit={submit}
          className="grid gap-4 md:grid-cols-2"
        >
          {/* Patient Autocomplete */}
          <Field label="Patient">
            <div className="relative">
              <input
                type="text"
                required
                autoComplete="off"
                className={inputClass}
                placeholder={
                  loadingPatients
                    ? "Loading admitted patients..."
                    : "Search patient name, UHID or phone"
                }
                value={patientSearch}
                disabled={loadingPatients}
                onFocus={() =>
                  setShowPatientDropdown(true)
                }
                onChange={(e) =>
                  handlePatientSearch(e.target.value)
                }
              />

              {showPatientDropdown && !loadingPatients && (
                <div className="absolute left-0 right-0 top-full z-30 mt-1 max-h-64 overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-xl">
                  {filteredPatients.length > 0 ? (
                    filteredPatients.map((patient) => (
                      <button
                        type="button"
                        key={patient._id}
                        onClick={() =>
                          handlePatientSelect(patient)
                        }
                        className="block w-full border-b border-slate-100 px-4 py-3 text-left last:border-0 hover:bg-emerald-50"
                      >
                        <div className="font-semibold text-slate-800">
                          {getPatientName(patient) ||
                            "Unknown Patient"}
                        </div>

                        <div className="mt-1 text-xs text-slate-500">
                          UHID: {patient.uhid || "-"}
                          {" · "}
                          Phone: {patient.phone || "-"}
                        </div>
                      </button>
                    ))
                  ) : (
                    <div className="px-4 py-3 text-sm text-slate-500">
                      No admitted patients found.
                    </div>
                  )}
                </div>
              )}
            </div>
          </Field>

          {/* IPD Admission */}
          <Field label="IPD Admission ID">
            <input
              type="text"
              readOnly
              className={`${inputClass} bg-slate-50 text-slate-600`}
              value={
                admissions.find(
                  (admission) =>
                    admission._id === form.admissionId
                )?.admissionNumber || ""
              }
              placeholder="Automatically filled after patient selection"
            />
          </Field>

          {/* Category */}
          <Field label="Category">
            <select
              className={inputClass}
              value={form.category}
              onChange={(e) =>
                setForm((previous) => ({
                  ...previous,
                  category: e.target.value,
                }))
              }
            >
              {[
                "GENERAL",
                "ASSESSMENT",
                "CARE_PLAN",
                "HANDOVER",
                "INCIDENT",
              ].map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </Field>

          {/* Nursing Note */}
          <div className="md:col-span-2">
            <Field label="Nursing Note">
              <textarea
                required
                rows={4}
                className={inputClass}
                value={form.note}
                onChange={(e) =>
                  setForm((previous) => ({
                    ...previous,
                    note: e.target.value,
                  }))
                }
                placeholder="Enter clinical nursing note..."
              />
            </Field>
          </div>

          {/* Submit */}
          <div>
            <button
              type="submit"
              disabled={
                saving ||
                loadingPatients ||
                !form.patientId ||
                !form.admissionId
              }
              className={buttonClass}
            >
              {saving ? "Saving..." : "Save Note"}
            </button>
          </div>
        </form>
      </Panel>

      {/* Recent Nursing Notes */}
      <Panel title="Recent Nursing Notes">
        {loadingNotes ? (
          <div className="py-8 text-center text-sm text-slate-500">
            Loading nursing notes...
          </div>
        ) : items.length === 0 ? (
          <Empty />
        ) : (
          <div className="space-y-3">
            {items.map((note) => {
              // Never render MongoDB reference objects directly.
              const patientValue: unknown = note.patientId;
              const admissionValue: unknown = note.admissionId;

              return (
                <article
                  key={note._id}
                  className="rounded-xl border border-slate-200 p-4"
                >
                  <div className="flex flex-wrap justify-between gap-2">
                    <span className="text-xs font-bold text-emerald-700">
                      {note.category}
                    </span>

                    <span className="text-xs text-slate-400">
                      {formatDate(note.notedAt)}
                    </span>
                  </div>

                  <p className="mt-2 whitespace-pre-wrap text-sm text-slate-700">
                    {note.note}
                  </p>

                  <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
                    <span>
                      Patient:{" "}
                      <strong className="font-medium text-slate-700">
                        {getNotePatientName(patientValue)}
                      </strong>
                    </span>

                    <span>
                      Admission:{" "}
                      <strong className="font-medium text-slate-700">
                        {getNoteAdmissionNumber(
                          admissionValue
                        )}
                      </strong>
                    </span>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </Panel>
    </PageShell>
  );
}
