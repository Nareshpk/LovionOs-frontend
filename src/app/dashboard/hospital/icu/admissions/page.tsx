
"use client";

import { useEffect, useMemo, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import {
  Plus,
  RefreshCw,
  Search,
  UserRound,
} from "lucide-react";

import {
  nursingApi,
  extractList,
} from "@/lib/nursing-station.api";

import {
  Button,
  Cell,
  Empty,
  ErrorMessage,
  Field,
  Loading,
  Panel,
  SelectField,
  Table,
} from "@/components/icu/IcuUI";

import { icuApi } from "@/lib/icu-api";

// ======================================================
// TYPES
// ======================================================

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
  patientId: Patient | string;
  status: string;
}

interface ICUBed {
  _id: string;
  unitName?: string;
  bedNumber?: string;
  floor?: string;
  room?: string;
}

interface ICUAdmission {
  _id: string;
  patientId: Patient | string;
  bedId?: ICUBed | null;
  diagnosis?: string;
  acuity: string;
  admittedAt?: string;
}

interface AdmissionForm {
  patientId: string;
  ipdAdmissionId: string;
  bedId: string;
  diagnosis: string;
  acuity: string;
  reason: string;
}

// ======================================================
// INITIAL FORM
// ======================================================

const initialForm: AdmissionForm = {
  patientId: "",
  ipdAdmissionId: "",
  bedId: "",
  diagnosis: "",
  acuity: "WATCH",
  reason: "",
};

// ======================================================
// HELPERS
// ======================================================

function getPatientId(
  value: Patient | string | undefined
): string {
  if (!value) return "";

  return typeof value === "string" ? value : value._id;
}

function getPatientName(
  value: Patient | string | undefined
): string {
  if (!value) return "Unknown Patient";

  if (typeof value === "string") {
    return "Patient";
  }

  const fullName = `${value.firstName || ""} ${value.lastName || ""
    }`.trim();

  return fullName || value.uhid || "Unknown Patient";
}

function getErrorMessage(
  error: unknown,
  fallback: string
): string {
  if (
    error &&
    typeof error === "object" &&
    "message" in error &&
    typeof error.message === "string"
  ) {
    return error.message;
  }

  return fallback;
}

// ======================================================
// COMPONENT
// ======================================================

export default function IcuAdmissionsPage() {
  const [items, setItems] = useState<ICUAdmission[]>([]);
  const [beds, setBeds] = useState<ICUBed[]>([]);
  const [admissions, setAdmissions] = useState<IPDAdmission[]>([]);

  const [loading, setLoading] = useState(true);
  const [loadingPatients, setLoadingPatients] = useState(true);

  const [error, setError] = useState("");
  const [show, setShow] = useState(false);
  const [saving, setSaving] = useState(false);

  // Patient Search
  const [patientSearch, setPatientSearch] = useState("");
  const [showPatientDropdown, setShowPatientDropdown] =
    useState(false);

  // IDs are stored internally.
  // They are sent to backend but never displayed.
  const [form, setForm] = useState<AdmissionForm>(initialForm);

  // ======================================================
  // ACTIVE IPD PATIENTS
  // ======================================================

  const admittedPatients = useMemo(() => {
    const patientMap = new Map<string, Patient>();

    admissions.forEach((admission) => {
      const patient = admission.patientId;

      if (
        patient &&
        typeof patient === "object" &&
        patient._id
      ) {
        patientMap.set(patient._id, patient);
      }
    });

    return Array.from(patientMap.values());
  }, [admissions]);

  // ======================================================
  // FILTER PATIENTS
  // ======================================================

  const filteredPatients = useMemo(() => {
    const search = patientSearch.trim().toLowerCase();

    if (!search) {
      return admittedPatients.slice(0, 10);
    }

    return admittedPatients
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
  }, [admittedPatients, patientSearch]);

  // ======================================================
  // LOAD ICU DATA
  // ======================================================

  async function load() {
    try {
      setError("");

      const [admissionResponse, bedResponse] =
        await Promise.all([
          icuApi.admissions("?status=ACTIVE"),
          icuApi.beds("?status=AVAILABLE"),
        ]);

      setItems(admissionResponse.items || []);
      setBeds(bedResponse.items || []);
    } catch (error: unknown) {
      setError(
        getErrorMessage(error, "Unable to load ICU data.")
      );
    } finally {
      setLoading(false);
    }
  }

  // ======================================================
  // LOAD ACTIVE IPD ADMISSIONS
  // ======================================================

  async function loadPatientsAndAdmissions() {
    setLoadingPatients(true);

    try {
      const result = await nursingApi.listActiveAdmissions();

      const admissionList =
        extractList(result) as IPDAdmission[];

      const admittedList = admissionList.filter(
        (admission) => admission.status === "ADMITTED"
      );

      setAdmissions(admittedList);
    } catch (error: unknown) {
      setError(
        getErrorMessage(
          error,
          "Unable to load active IPD admissions."
        )
      );
    } finally {
      setLoadingPatients(false);
    }
  }

  // ======================================================
  // INITIAL LOAD
  // ======================================================

  useEffect(() => {
    void load();
    void loadPatientsAndAdmissions();
  }, []);

  // ======================================================
  // SELECT PATIENT
  // ======================================================

  function handlePatientSelect(patient: Patient) {
    const matchingAdmission = admissions.find(
      (admission) =>
        getPatientId(admission.patientId) === patient._id &&
        admission.status === "ADMITTED"
    );

    if (!matchingAdmission) {
      setError(
        "No active IPD admission found for this patient."
      );
      return;
    }

    // Store IDs internally for backend.
    // Do not display IDs in the form.
    setForm((previous) => ({
      ...previous,
      patientId: patient._id,
      ipdAdmissionId: matchingAdmission._id,
    }));

    setPatientSearch(
      `${getPatientName(patient)}${patient.uhid ? ` (${patient.uhid})` : ""
      }`
    );

    setShowPatientDropdown(false);
    setError("");
  }

  // ======================================================
  // PATIENT SEARCH
  // ======================================================

  function handlePatientSearch(value: string) {
    setPatientSearch(value);
    setShowPatientDropdown(true);

    // Clear previous selection when search changes.
    setForm((previous) => ({
      ...previous,
      patientId: "",
      ipdAdmissionId: "",
    }));

    setError("");
  }

  // ======================================================
  // SUBMIT ICU ADMISSION
  // ======================================================

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (saving) return;

    setError("");

    if (!form.patientId || !form.ipdAdmissionId) {
      setError(
        "Please select a patient with an active IPD admission."
      );
      return;
    }

    if (!form.bedId) {
      setError("Please select an available ICU bed.");
      return;
    }

    if (!form.diagnosis.trim()) {
      setError("Please enter the diagnosis.");
      return;
    }

    setSaving(true);

    try {
      // Backend payload.
      // Patient ID and IPD Admission ID are hidden from UI.
      const payload = {
        patientId: form.patientId,
        ipdAdmissionId: form.ipdAdmissionId,
        bedId: form.bedId,
        diagnosis: form.diagnosis.trim(),
        acuity: form.acuity,
        reason: form.reason.trim(),
      };

      await icuApi.createAdmission(payload);

      setShow(false);
      setForm({ ...initialForm });
      setPatientSearch("");
      setShowPatientDropdown(false);

      await Promise.all([
        load(),
        loadPatientsAndAdmissions(),
      ]);
    } catch (error: unknown) {
      setError(
        getErrorMessage(
          error,
          "Unable to create ICU admission."
        )
      );
    } finally {
      setSaving(false);
    }
  }

  // ======================================================
  // UPDATE ACUITY
  // ======================================================

  async function updateAcuity(
    id: string,
    value: string
  ) {
    try {
      setError("");

      await icuApi.updateAcuity(id, value);

      await load();
    } catch (error: unknown) {
      setError(
        getErrorMessage(error, "Unable to update acuity.")
      );
    }
  }

  // ======================================================
  // DISCHARGE
  // ======================================================

  async function discharge(id: string) {
    const summary = window.prompt(
      "Enter discharge summary"
    );

    if (!summary?.trim()) return;

    try {
      setError("");

      await icuApi.discharge(id, {
        dischargeSummary: summary.trim(),
      });

      await Promise.all([
        load(),
        loadPatientsAndAdmissions(),
      ]);
    } catch (error: unknown) {
      setError(
        getErrorMessage(error, "Unable to discharge patient.")
      );
    }
  }

  // ======================================================
  // RESET FORM
  // ======================================================

  function resetForm() {
    setShow(false);
    setForm({ ...initialForm });
    setPatientSearch("");
    setShowPatientDropdown(false);
    setError("");
  }

  // ======================================================
  // RENDER
  // ======================================================

  return (
    <div className="space-y-5">

      {/* ACTIONS */}
      <div className="flex flex-wrap justify-end gap-2">
        <Button
          variant="secondary"
          onClick={() => {
            void load();
            void loadPatientsAndAdmissions();
          }}
          disabled={loading || loadingPatients}
        >
          <RefreshCw className="h-4 w-4" />
          Refresh
        </Button>

        <Button
          onClick={() => {
            setShow((previous) => !previous);
            setError("");
          }}
        >
          <Plus className="h-4 w-4" />
          New ICU Admission
        </Button>
      </div>

      {/* ERROR */}
      {error && <ErrorMessage message={error} />}

      {/* NEW ICU ADMISSION FORM */}
      {show && (
        <Panel title="Admit Patient to ICU">
          <form
            onSubmit={submit}
            className="grid gap-4 md:grid-cols-2"
          >

            {/* PATIENT SEARCH */}
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-slate-700">
                Patient Name{" "}
                <span className="text-rose-500">*</span>
              </label>

              <div className="relative">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />

                  <input
                    type="text"
                    value={patientSearch}
                    placeholder={
                      loadingPatients
                        ? "Loading admitted patients..."
                        : "Search name, UHID or phone"
                    }
                    disabled={loadingPatients}
                    autoComplete="off"
                    onFocus={() =>
                      setShowPatientDropdown(true)
                    }
                    onChange={(e) =>
                      handlePatientSearch(e.target.value)
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-10 pr-3 text-sm text-slate-800 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100 disabled:bg-slate-100"
                  />
                </div>

                {/* PATIENT DROPDOWN */}
                {showPatientDropdown && !loadingPatients && (
                  <div className="absolute left-0 right-0 top-full z-30 mt-1 max-h-64 overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-xl">

                    {filteredPatients.length > 0 ? (
                      filteredPatients.map((patient) => (
                        <button
                          key={patient._id}
                          type="button"
                          onClick={() =>
                            handlePatientSelect(patient)
                          }
                          className="block w-full border-b border-slate-100 px-4 py-3 text-left last:border-0 hover:bg-teal-50"
                        >
                          <div className="flex items-center gap-2">
                            <UserRound className="h-4 w-4 text-teal-600" />

                            <span className="font-semibold text-slate-800">
                              {getPatientName(patient)}
                            </span>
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
            </div>

            {/* IPD ADMISSION NUMBER */}
            <Field
              label="IPD Admission Number"
              value={
                admissions.find(
                  (admission) =>
                    admission._id === form.ipdAdmissionId
                )?.admissionNumber || ""
              }
              readOnly
              placeholder="Automatically filled after patient selection"
            />

            {/* ICU BED */}
            <SelectField
              label="Available ICU Bed"
              value={form.bedId}
              onChange={(e: ChangeEvent<HTMLSelectElement>) =>
                setForm((previous) => ({
                  ...previous,
                  bedId: e.target.value,
                }))
              }
              required
            >
              <option value="">Select ICU Bed</option>

              {beds.map((bed) => (
                <option key={bed._id} value={bed._id}>
                  {bed.unitName} / {bed.bedNumber}
                  {bed.floor ? ` / ${bed.floor}` : ""}
                  {bed.room ? ` / ${bed.room}` : ""}
                </option>
              ))}
            </SelectField>

            {/* ACUITY */}
            <SelectField
              label="Acuity"
              value={form.acuity}
              onChange={(e: ChangeEvent<HTMLSelectElement>) =>
                setForm((previous) => ({
                  ...previous,
                  acuity: e.target.value,
                }))
              }
            >
              <option value="STABLE">STABLE</option>
              <option value="WATCH">WATCH</option>
              <option value="CRITICAL">CRITICAL</option>
            </SelectField>

            {/* DIAGNOSIS */}
            <Field
              label="Diagnosis"
              value={form.diagnosis}
              onChange={(e: ChangeEvent<HTMLInputElement>) =>
                setForm((previous) => ({
                  ...previous,
                  diagnosis: e.target.value,
                }))
              }
              required
            />

            {/* REASON */}
            <Field
              label="Reason for ICU"
              value={form.reason}
              onChange={(e: ChangeEvent<HTMLInputElement>) =>
                setForm((previous) => ({
                  ...previous,
                  reason: e.target.value,
                }))
              }
            />

            {/* FORM ACTIONS */}
            <div className="flex gap-2 md:col-span-2">
              <Button
                disabled={
                  saving ||
                  loadingPatients ||
                  !form.patientId ||
                  !form.ipdAdmissionId ||
                  !form.bedId ||
                  !form.diagnosis.trim()
                }
              >
                {saving ? "Saving..." : "Admit Patient"}
              </Button>

              <Button
                type="button"
                variant="secondary"
                onClick={resetForm}
              >
                Cancel
              </Button>
            </div>
          </form>

          <p className="mt-3 text-xs text-slate-500">
            Only patients with an active IPD admission are available
            for ICU admission.
          </p>
        </Panel>
      )}

      {/* ACTIVE ICU ADMISSIONS */}
      <Panel title="Active ICU Admissions">
        {loading ? (
          <Loading />
        ) : items.length > 0 ? (
          <Table
            headers={[
              "Patient",
              "Bed",
              "Diagnosis",
              "Acuity",
              "Admitted",
              "Actions",
            ]}
          >
            {items.map((admission) => (
              <tr key={admission._id}>
                <Cell>
                  {getPatientName(admission.patientId)}
                </Cell>

                <Cell>
                  {admission.bedId?.bedNumber || "—"}
                </Cell>

                <Cell>
                  {admission.diagnosis || "—"}
                </Cell>

                <Cell>
                  <select
                    className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-slate-800 outline-none focus:border-teal-500"
                    value={admission.acuity}
                    onChange={(e) =>
                      updateAcuity(
                        admission._id,
                        e.target.value
                      )
                    }
                  >
                    <option value="STABLE">STABLE</option>
                    <option value="WATCH">WATCH</option>
                    <option value="CRITICAL">CRITICAL</option>
                  </select>
                </Cell>

                <Cell>
                  {admission.admittedAt
                    ? new Date(
                      admission.admittedAt
                    ).toLocaleString()
                    : "—"}
                </Cell>

                <Cell>
                  <Button
                    variant="secondary"
                    onClick={() =>
                      discharge(admission._id)
                    }
                  >
                    Discharge
                  </Button>
                </Cell>
              </tr>
            ))}
          </Table>
        ) : (
          <Empty>No active ICU admissions.</Empty>
        )}
      </Panel>
    </div>
  );
}
