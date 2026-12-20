
"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";

import { API_URL } from "@/lib/api";

import {
  extractList,
  NursingVital,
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

interface Patient {
  _id: string;
  firstName: string;
  lastName?: string;
  uhid?: string;
  phone?: string;
  status?: string;
}

interface IPDAdmission {
  _id: string;
  admissionNumber?: string;
  admissionDate?: string;
  status?: string;
  patientId?: Patient | string | null;
}

const initial = {
  patientId: "",
  admissionId: "",
  temperatureC: "",
  pulseBpm: "",
  respiratoryRate: "",
  systolicBP: "",
  diastolicBP: "",
  spo2: "",
  bloodGlucose: "",
  painScore: "",
  notes: "",
};

function getPatientId(value: Patient | string | null | undefined) {
  if (!value) return "";
  return typeof value === "string" ? value : value._id;
}

function getPatientName(patient: Patient) {
  return `${patient.firstName || ""} ${patient.lastName || ""}`.trim();
}

function getVitalPatientId(value: any) {
  if (!value) return "—";

  if (typeof value === "object") {
    const name = getPatientName(value);
    return name || value.uhid || value._id || "—";
  }

  return value;
}

export default function VitalsPage() {
  const [form, setForm] = useState(initial);

  const [patients, setPatients] = useState<Patient[]>([]);
  const [admissions, setAdmissions] = useState<IPDAdmission[]>([]);

  const [items, setItems] = useState<NursingVital[]>([]);

  const [patientSearch, setPatientSearch] = useState("");
  const [showPatientDropdown, setShowPatientDropdown] = useState(false);

  const [loading, setLoading] = useState(true);
  const [patientsLoading, setPatientsLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // --------------------------------------------------
  // Load patients from Patient GET API
  // Load only ADMITTED IPD records
  // --------------------------------------------------

  async function loadPatientsAndAdmissions() {
    setPatientsLoading(true);

    try {
      const token =
        localStorage.getItem("pharmaos_token") ||
        localStorage.getItem("token");

      if (!token) {
        throw new Error("Login session expired. Please login again.");
      }

      const [patientResponse, admissionResponse] = await Promise.all([
        fetch(
          `${API_URL}/hospital/patients?page=1&limit=100&status=ACTIVE`,
          {
            method: "GET",
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
          }
        ),
        nursingApi.listActiveAdmissions(),
      ]);

      if (!patientResponse.ok) {
        const result = await patientResponse.json();
        throw new Error(result.message || "Failed to fetch patients.");
      }

      const patientResult = await patientResponse.json();

      // Patient API response:
      // { success: true, patients: [], pagination: {} }

      const patientList: Patient[] =
        patientResult.patients ||
        patientResult.data?.patients ||
        (Array.isArray(patientResult.data) ? patientResult.data : []);

      // IPD API response:
      // { success: true, data: [...] }

      const admissionList = extractList(
        admissionResponse
      ) as IPDAdmission[];

      setPatients(patientList);

      setAdmissions(
        admissionList.filter(
          (item) => item.status === "ADMITTED"
        )
      );
    } catch (e: any) {
      setError(e.message || "Failed to load patient records.");
    } finally {
      setPatientsLoading(false);
    }
  }

  // --------------------------------------------------
  // Load vital records
  // --------------------------------------------------

  async function loadVitals() {
    setLoading(true);

    try {
      const result = await nursingApi.listVitals({
        page: 1,
        limit: 50,
      });

      setItems(extractList(result));
    } catch (e: any) {
      setError(e.message || "Failed to load vital records.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadPatientsAndAdmissions();
    void loadVitals();
  }, []);

  // --------------------------------------------------
  // Show only patients with active IPD admission
  // --------------------------------------------------

  const admittedPatients = useMemo(() => {
    const admittedIds = new Set(
      admissions.map((admission) =>
        getPatientId(admission.patientId)
      )
    );

    return patients.filter((patient) =>
      admittedIds.has(patient._id)
    );
  }, [patients, admissions]);

  // --------------------------------------------------
  // Patient autocomplete search
  // --------------------------------------------------

  const filteredPatients = useMemo(() => {
    const search = patientSearch.toLowerCase().trim();

    if (!search) {
      return admittedPatients;
    }

    return admittedPatients.filter((patient) => {
      const name = getPatientName(patient).toLowerCase();
      const uhid = (patient.uhid || "").toLowerCase();
      const phone = (patient.phone || "").toLowerCase();

      return (
        name.includes(search) ||
        uhid.includes(search) ||
        phone.includes(search)
      );
    });
  }, [patientSearch, admittedPatients]);

  // --------------------------------------------------
  // Select Patient
  // Automatically fill Patient ID + Admission ID
  // --------------------------------------------------

  function handlePatientSelect(patient: Patient) {
    const matchingAdmission = admissions
      .filter(
        (admission) =>
          getPatientId(admission.patientId) === patient._id &&
          admission.status === "ADMITTED"
      )
      .sort(
        (a, b) =>
          new Date(b.admissionDate || 0).getTime() -
          new Date(a.admissionDate || 0).getTime()
      )[0];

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
      `${getPatientName(patient)} (${patient.uhid || "No UHID"})`
    );

    setShowPatientDropdown(false);
    setError("");
    setSuccess("");
  }

  // --------------------------------------------------
  // Submit Vital Signs
  // Backend receives MongoDB IDs
  // --------------------------------------------------

  async function submit(e: FormEvent) {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (!form.patientId || !form.admissionId) {
      setError("Please select an admitted patient.");
      return;
    }

    setSaving(true);

    try {
      await nursingApi.createVital({
        patientId: form.patientId,
        admissionId: form.admissionId,

        ...(form.temperatureC !== ""
          ? { temperatureC: Number(form.temperatureC) }
          : {}),

        ...(form.pulseBpm !== ""
          ? { pulseBpm: Number(form.pulseBpm) }
          : {}),

        ...(form.respiratoryRate !== ""
          ? { respiratoryRate: Number(form.respiratoryRate) }
          : {}),

        ...(form.systolicBP !== ""
          ? { systolicBP: Number(form.systolicBP) }
          : {}),

        ...(form.diastolicBP !== ""
          ? { diastolicBP: Number(form.diastolicBP) }
          : {}),

        ...(form.spo2 !== ""
          ? { spo2: Number(form.spo2) }
          : {}),

        ...(form.bloodGlucose !== ""
          ? { bloodGlucose: Number(form.bloodGlucose) }
          : {}),

        ...(form.painScore !== ""
          ? { painScore: Number(form.painScore) }
          : {}),

        notes: form.notes,
      });

      setForm(initial);
      setPatientSearch("");

      setSuccess("Vital signs recorded successfully.");

      await loadVitals();
    } catch (e: any) {
      setError(e.message || "Failed to record vital signs.");
    } finally {
      setSaving(false);
    }
  }

  // --------------------------------------------------
  // UI
  // --------------------------------------------------

  return (
    <PageShell
      title="Vital Signs"
      description="Record and review vital signs for admitted patients."
    >
      {error && (
        <Notice tone="error">
          {error}
        </Notice>
      )}

      {success && (
        <Notice tone="success">
          {success}
        </Notice>
      )}

      {/* Record Vital Signs */}

      <Panel title="Record Vital Signs">
        <form
          onSubmit={submit}
          className="grid gap-4 md:grid-cols-2 xl:grid-cols-3"
        >
          {/* Patient Autocomplete */}

          <div className="relative">
            <Field label="Patient">
              <input
                type="text"
                required
                autoComplete="off"
                className={inputClass}
                value={patientSearch}
                placeholder={
                  patientsLoading
                    ? "Loading patients..."
                    : "Search patient name / UHID"
                }
                disabled={patientsLoading}
                onFocus={() => setShowPatientDropdown(true)}
                onChange={(e) => {
                  setPatientSearch(e.target.value);

                  // Clear previous patient and admission IDs
                  setForm((previous) => ({
                    ...previous,
                    patientId: "",
                    admissionId: "",
                  }));

                  setShowPatientDropdown(true);
                  setError("");
                }}
              />
            </Field>

            {showPatientDropdown && !patientsLoading && (
              <div className="absolute left-0 right-0 top-full z-30 mt-2 max-h-64 overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-xl">
                {filteredPatients.length === 0 ? (
                  <div className="p-4 text-sm text-slate-500">
                    No admitted patients found.
                  </div>
                ) : (
                  filteredPatients.map((patient) => (
                    <button
                      key={patient._id}
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => handlePatientSelect(patient)}
                      className="flex w-full flex-col border-b border-slate-100 px-4 py-3 text-left transition last:border-0 hover:bg-emerald-50"
                    >
                      <span className="text-sm font-semibold text-slate-800">
                        {getPatientName(patient)}
                      </span>

                      <span className="mt-1 text-xs text-slate-500">
                        UHID: {patient.uhid || "—"}
                        {patient.phone
                          ? ` · ${patient.phone}`
                          : ""}
                      </span>
                    </button>
                  ))
                )}
              </div>
            )}
          </div>

          {/* Admission ID - Auto Filled */}

          <Field label="IPD Admission ID">
            <input
              type="text"
              readOnly
              required
              className={`${inputClass} bg-slate-50 text-slate-600`}
              value={form.admissionId}
              placeholder="Automatically filled after patient selection"
            />
          </Field>

          {/* Vital Fields */}

          {([
            ["Temperature (°C)", "temperatureC"],
            ["Pulse (bpm)", "pulseBpm"],
            ["Respiratory Rate", "respiratoryRate"],
            ["Systolic BP", "systolicBP"],
            ["Diastolic BP", "diastolicBP"],
            ["SpO₂ (%)", "spo2"],
            ["Blood Glucose", "bloodGlucose"],
            ["Pain Score (0–10)", "painScore"],
          ] as const).map(([label, key]) => (
            <Field key={key} label={label}>
              <input
                type="number"
                step="any"
                min={key === "painScore" ? 0 : undefined}
                max={key === "painScore" ? 10 : undefined}
                className={inputClass}
                value={form[key]}
                onChange={(e) =>
                  setForm({
                    ...form,
                    [key]: e.target.value,
                  })
                }
              />
            </Field>
          ))}

          {/* Notes */}

          <div className="md:col-span-2 xl:col-span-3">
            <Field label="Notes">
              <textarea
                className={inputClass}
                rows={2}
                value={form.notes}
                onChange={(e) =>
                  setForm({
                    ...form,
                    notes: e.target.value,
                  })
                }
                placeholder="Enter additional observations..."
              />
            </Field>
          </div>

          {/* Submit */}

          <div className="flex flex-wrap items-center gap-3 md:col-span-2 xl:col-span-3">
            <button
              type="submit"
              disabled={
                saving ||
                !form.patientId ||
                !form.admissionId
              }
              className={buttonClass}
            >
              {saving ? "Saving..." : "Save Vital Signs"}
            </button>

            <button
              type="button"
              onClick={() => {
                setForm(initial);
                setPatientSearch("");
                setError("");
                setSuccess("");
              }}
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
            >
              Clear
            </button>
          </div>
        </form>
      </Panel>

      {/* Recent Vital Records */}

      <Panel title="Recent Vital Records">
        {loading ? (
          <p className="text-sm text-slate-500">
            Loading...
          </p>
        ) : items.length === 0 ? (
          <Empty />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-400">
                  <th className="p-3">Recorded</th>
                  <th className="p-3">Patient</th>
                  <th className="p-3">Temperature</th>
                  <th className="p-3">Pulse</th>
                  <th className="p-3">BP</th>
                  <th className="p-3">SpO₂</th>
                  <th className="p-3">Pain</th>
                </tr>
              </thead>

              <tbody>
                {items.map((v) => (
                  <tr
                    key={v._id}
                    className="border-b border-slate-100 last:border-0 hover:bg-slate-50"
                  >
                    <td className="p-3 text-slate-600">
                      {formatDate(v.recordedAt)}
                    </td>

                    <td className="p-3 font-medium text-slate-700">
                      {getVitalPatientId(v.patientId)}
                    </td>

                    <td className="p-3 text-slate-600">
                      {v.temperatureC ?? "—"} °C
                    </td>

                    <td className="p-3 text-slate-600">
                      {v.pulseBpm ?? "—"}
                    </td>

                    <td className="p-3 text-slate-600">
                      {v.systolicBP ?? "—"}/
                      {v.diastolicBP ?? "—"}
                    </td>

                    <td className="p-3 text-slate-600">
                      {v.spo2 ?? "—"}%
                    </td>

                    <td className="p-3 text-slate-600">
                      {v.painScore ?? "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </PageShell>
  );
}
