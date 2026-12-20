
"use client";

import {
  FormEvent,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  createPrescription,
  getPrescriptionMasterData,
  Prescription,
  PrescriptionMedicine,
  PrescriptionPayload,
  PrescriptionStatus,
  updatePrescription,
  PatientOption,
  DoctorOption,
  ConsultationOption,
} from "@/lib/hospital-prescription-api";

import PrescriptionMedicineForm, {
  emptyMedicine,
} from "./prescriptionMedicineForm";

// =====================================================
// TYPES
// =====================================================

type Props = {
  initialData?: Prescription;
  mode?: "create" | "edit" | "view";
};

type SearchAutocompleteProps<T extends { _id: string }> = {
  label: string;
  placeholder: string;
  options: T[];
  value: string;
  onChange: (id: string) => void;
  getLabel: (item: T) => string;
  getDescription?: (item: T) => string;
  disabled?: boolean;
  loading?: boolean;
  emptyText?: string;
};

// =====================================================
// STYLES
// =====================================================

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 disabled:bg-slate-100 disabled:text-slate-500";

// =====================================================
// HELPERS
// =====================================================

function idOf(value: any): string {
  if (!value) return "";

  return typeof value === "string"
    ? value
    : String(value._id || value.id || "");
}

function fullName(value: any): string {
  if (!value) return "";

  if (typeof value === "string") return value;

  const name = [
    value.firstName,
    value.middleName,
    value.lastName,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    value.name ||
    value.patientName ||
    value.doctorName ||
    value.fullName ||
    name ||
    value.uhid ||
    value.email ||
    ""
  );
}

function getPatientLabel(patient: PatientOption) {
  return (
    fullName(patient) ||
    patient.uhid ||
    patient.email ||
    patient._id
  );
}

function getDoctorLabel(doctor: DoctorOption) {
  return (
    fullName(doctor) ||
    doctor.specialization ||
    doctor.email ||
    doctor._id
  );
}

function getPatientDescription(patient: PatientOption) {
  return [
    patient.uhid,
    patient.phone || patient.phoneNumber,
    patient.email,
  ]
    .filter(Boolean)
    .join(" • ");
}

function getDoctorDescription(doctor: DoctorOption) {
  return [
    doctor.specialization,
    doctor.departmentName,
    doctor.phone,
  ]
    .filter(Boolean)
    .join(" • ");
}

// =====================================================
// REUSABLE SEARCH AUTOCOMPLETE
// =====================================================

function SearchAutocomplete<T extends { _id: string }>({
  label,
  placeholder,
  options,
  value,
  onChange,
  getLabel,
  getDescription,
  disabled = false,
  loading = false,
  emptyText = "No records found",
}: SearchAutocompleteProps<T>) {
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);

  const selected = useMemo(
    () => options.find((item) => item._id === value),
    [options, value]
  );

  useEffect(() => {
    if (selected) {
      setSearch(getLabel(selected));
    } else if (!value) {
      setSearch("");
    }
  }, [selected, value, getLabel]);

  const filteredOptions = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) {
      return options.slice(0, 50);
    }

    return options
      .filter((item) => {
        const searchable = [
          getLabel(item),
          getDescription?.(item) || "",
        ]
          .join(" ")
          .toLowerCase();

        return searchable.includes(query);
      })
      .slice(0, 50);
  }, [options, search, getLabel, getDescription]);

  const selectOption = (item: T) => {
    onChange(item._id);
    setSearch(getLabel(item));
    setOpen(false);
  };

  return (
    <div className="relative">
      <label className="mb-1.5 block text-xs font-medium text-slate-600">
        {label} *
      </label>

      <input
        type="text"
        className={inputClass}
        value={search}
        placeholder={placeholder}
        disabled={disabled}
        autoComplete="off"
        onFocus={() => setOpen(true)}
        onChange={(event) => {
          setSearch(event.target.value);
          setOpen(true);

          if (value) {
            onChange("");
          }
        }}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            setOpen(false);
          }

          if (
            event.key === "Enter" &&
            open &&
            filteredOptions.length > 0
          ) {
            event.preventDefault();
            selectOption(filteredOptions[0]);
          }
        }}
      />

      {open && !disabled && (
        <>
          <button
            type="button"
            aria-label="Close dropdown"
            className="fixed inset-0 z-10 cursor-default"
            onClick={() => setOpen(false)}
          />

          <div className="absolute left-0 right-0 top-full z-20 mt-1 max-h-64 overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-xl">
            {loading ? (
              <div className="px-4 py-3 text-sm text-slate-500">
                Loading...
              </div>
            ) : filteredOptions.length === 0 ? (
              <div className="px-4 py-3 text-sm text-slate-500">
                {emptyText}
              </div>
            ) : (
              filteredOptions.map((item) => (
                <button
                  key={item._id}
                  type="button"
                  onClick={() => selectOption(item)}
                  className={`block w-full border-b border-slate-100 px-4 py-3 text-left last:border-0 hover:bg-emerald-50 ${value === item._id ? "bg-emerald-50" : ""
                    }`}
                >
                  <span className="block text-sm font-semibold text-slate-800">
                    {getLabel(item)}
                  </span>

                  {getDescription && (
                    <span className="mt-1 block text-xs text-slate-500">
                      {getDescription(item)}
                    </span>
                  )}
                </button>
              ))
            )}
          </div>
        </>
      )}
    </div>
  );
}

// =====================================================
// MAIN PRESCRIPTION FORM
// =====================================================

export default function PrescriptionForm({
  initialData,
  mode = "create",
}: Props) {
  const readOnly = mode === "view";

  // ---------------------------------------------------
  // MASTER DATA
  // ---------------------------------------------------

  const [consultations, setConsultations] = useState<
    ConsultationOption[]
  >([]);

  const [patients, setPatients] = useState<PatientOption[]>([]);

  const [doctors, setDoctors] = useState<DoctorOption[]>([]);

  // ---------------------------------------------------
  // FORM STATE
  // ---------------------------------------------------

  const [consultationId, setConsultationId] = useState(
    idOf(initialData?.consultationId)
  );

  const [patientId, setPatientId] = useState(
    idOf(initialData?.patientId)
  );

  const [doctorId, setDoctorId] = useState(
    idOf(initialData?.doctorId)
  );

  const [prescriptionDate, setPrescriptionDate] = useState(
    initialData?.prescriptionDate
      ? initialData.prescriptionDate.slice(0, 10)
      : new Date().toISOString().slice(0, 10)
  );

  const [diagnosis, setDiagnosis] = useState(
    (initialData?.diagnosis || []).join(", ")
  );

  const [medicines, setMedicines] = useState<
    PrescriptionMedicine[]
  >(
    initialData?.medicines?.length
      ? initialData.medicines
      : [emptyMedicine()]
  );

  const [generalInstructions, setGeneralInstructions] =
    useState(initialData?.generalInstructions || "");

  const [followUpDate, setFollowUpDate] = useState(
    initialData?.followUpDate?.slice(0, 10) || ""
  );

  const [status, setStatus] = useState<PrescriptionStatus>(
    initialData?.status || "ACTIVE"
  );

  const [loading, setLoading] = useState(false);
  const [masterLoading, setMasterLoading] = useState(true);
  const [error, setError] = useState("");

  // ---------------------------------------------------
  // LOAD PATIENT, DOCTOR, CONSULTATION
  // ---------------------------------------------------

  const loadMasterData = useCallback(async () => {
    try {
      setMasterLoading(true);
      setError("");

      const result = await getPrescriptionMasterData();

      setConsultations(result.consultations || []);
      setPatients(result.patients || []);
      setDoctors(result.doctors || []);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load master data"
      );
    } finally {
      setMasterLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMasterData();
  }, [loadMasterData]);

  // ---------------------------------------------------
  // SELECTED CONSULTATION
  // ---------------------------------------------------

  const selectedConsultation = useMemo(
    () =>
      consultations.find(
        (item) => item._id === consultationId
      ),
    [consultations, consultationId]
  );

  // ---------------------------------------------------
  // CONSULTATION CHANGE
  // ---------------------------------------------------

  const selectConsultation = (id: string) => {
    setConsultationId(id);

    const consultation = consultations.find(
      (item) => item._id === id
    );

    if (!consultation) return;

    const pId = idOf(consultation.patientId);
    const dId = idOf(consultation.doctorId);

    if (pId) {
      setPatientId(pId);

      // Include populated patient data if it is not
      // already available in the patient list.
      if (
        typeof consultation.patientId === "object" &&
        consultation.patientId !== null
      ) {
        setPatients((previous) => {
          const exists = previous.some(
            (item) => item._id === pId
          );

          return exists
            ? previous
            : [
              consultation.patientId as PatientOption,
              ...previous,
            ];
        });
      }
    }

    if (dId) {
      setDoctorId(dId);

      if (
        typeof consultation.doctorId === "object" &&
        consultation.doctorId !== null
      ) {
        setDoctors((previous) => {
          const exists = previous.some(
            (item) => item._id === dId
          );

          return exists
            ? previous
            : [
              consultation.doctorId as DoctorOption,
              ...previous,
            ];
        });
      }
    }

    if (consultation.diagnosis) {
      const values = Array.isArray(consultation.diagnosis)
        ? consultation.diagnosis
        : [consultation.diagnosis];

      setDiagnosis(values.join(", "));
    }
  };

  // ---------------------------------------------------
  // FORM SUBMIT
  // ---------------------------------------------------

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");

    if (!consultationId) {
      setError("Please select a consultation.");
      return;
    }

    if (!patientId) {
      setError("Please select a patient.");
      return;
    }

    if (!doctorId) {
      setError("Please select a doctor.");
      return;
    }

    if (!prescriptionDate) {
      setError("Please select prescription date.");
      return;
    }

    if (
      medicines.length === 0 ||
      medicines.some(
        (medicine) =>
          !medicine.medicineName?.trim() ||
          !medicine.dosage?.trim() ||
          !medicine.frequency?.trim() ||
          !medicine.durationDays ||
          !medicine.quantity
      )
    ) {
      setError(
        "Complete medicine name, dosage, frequency, duration and quantity."
      );
      return;
    }

    const payload: PrescriptionPayload = {
      consultationId,
      patientId,
      doctorId,

      prescriptionDate: new Date(
        `${prescriptionDate}T00:00:00`
      ).toISOString(),

      diagnosis: diagnosis
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean),

      medicines,

      generalInstructions,

      followUpDate: followUpDate || undefined,

      status,
    };

    try {
      setLoading(true);

      if (mode === "edit" && initialData?._id) {
        await updatePrescription(
          initialData._id,
          payload
        );
      } else {
        await createPrescription(payload);
      }

      window.location.href =
        "/dashboard/hospital/prescriptions";
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to save prescription"
      );
    } finally {
      setLoading(false);
    }
  };

  // ---------------------------------------------------
  // RENDER
  // ---------------------------------------------------

  return (
    <form onSubmit={submit} className="space-y-5">

      {/* ================================================
          PRESCRIPTION INFORMATION
      ================================================ */}

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">

        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Prescription Information
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Select consultation, patient and doctor details.
            </p>
          </div>

          {masterLoading && (
            <span className="rounded-lg bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-700">
              Loading master data...
            </span>
          )}
        </div>

        {/* MASTER DATA COUNTS */}

        {!masterLoading && (
          <div className="mb-5 grid grid-cols-3 gap-3">
            <div className="rounded-xl bg-slate-50 p-3">
              <p className="text-xs text-slate-500">
                Consultations
              </p>

              <p className="mt-1 text-lg font-semibold text-slate-900">
                {consultations.length}
              </p>
            </div>

            <div className="rounded-xl bg-slate-50 p-3">
              <p className="text-xs text-slate-500">
                Patients
              </p>

              <p className="mt-1 text-lg font-semibold text-slate-900">
                {patients.length}
              </p>
            </div>

            <div className="rounded-xl bg-slate-50 p-3">
              <p className="text-xs text-slate-500">
                Doctors
              </p>

              <p className="mt-1 text-lg font-semibold text-slate-900">
                {doctors.length}
              </p>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">

          {/* CONSULTATION */}

          <label className="md:col-span-2">
            <span className="mb-1.5 block text-xs font-medium text-slate-600">
              Consultation *
            </span>

            <select
              className={inputClass}
              value={consultationId}
              disabled={readOnly || masterLoading}
              onChange={(event) =>
                selectConsultation(event.target.value)
              }
              required
            >
              <option value="">
                Select consultation
              </option>

              {consultations.map((item) => (
                <option
                  key={item._id}
                  value={item._id}
                >
                  {item.consultationNumber || item._id}
                  {" — "}
                  {fullName(item.patientId) || "Patient"}
                  {" — "}
                  {item.consultationDate
                    ? new Date(
                      item.consultationDate
                    ).toLocaleDateString()
                    : ""}
                </option>
              ))}
            </select>

            {selectedConsultation && (
              <p className="mt-1.5 text-xs text-emerald-700">
                Consultation selected successfully.
              </p>
            )}

            {!masterLoading && consultations.length === 0 && (
              <p className="mt-1.5 text-xs text-amber-600">
                No consultations found.
              </p>
            )}
          </label>

          {/* PATIENT AUTOCOMPLETE */}

          <SearchAutocomplete
            label="Patient"
            placeholder="Search patient name, UHID or phone..."
            options={patients}
            value={patientId}
            onChange={setPatientId}
            getLabel={getPatientLabel}
            getDescription={getPatientDescription}
            disabled={readOnly || masterLoading}
            emptyText="No patients found"
          />

          {/* DOCTOR AUTOCOMPLETE */}

          <SearchAutocomplete
            label="Doctor"
            placeholder="Search doctor name or specialization..."
            options={doctors}
            value={doctorId}
            onChange={setDoctorId}
            getLabel={getDoctorLabel}
            getDescription={getDoctorDescription}
            disabled={readOnly || masterLoading}
            emptyText="No doctors found"
          />

          {/* PRESCRIPTION DATE */}

          <label>
            <span className="mb-1.5 block text-xs font-medium text-slate-600">
              Prescription Date *
            </span>

            <input
              type="date"
              className={inputClass}
              value={prescriptionDate}
              disabled={readOnly}
              onChange={(event) =>
                setPrescriptionDate(event.target.value)
              }
              required
            />
          </label>

          {/* FOLLOW UP DATE */}

          <label>
            <span className="mb-1.5 block text-xs font-medium text-slate-600">
              Follow-up Date
            </span>

            <input
              type="date"
              className={inputClass}
              value={followUpDate}
              disabled={readOnly}
              min={prescriptionDate}
              onChange={(event) =>
                setFollowUpDate(event.target.value)
              }
            />
          </label>

          {/* DIAGNOSIS */}

          <label className="md:col-span-2">
            <span className="mb-1.5 block text-xs font-medium text-slate-600">
              Diagnosis
            </span>

            <input
              type="text"
              className={inputClass}
              value={diagnosis}
              disabled={readOnly}
              onChange={(event) =>
                setDiagnosis(event.target.value)
              }
              placeholder="e.g. Viral fever, Headache"
            />
          </label>

          {/* STATUS */}

          {mode !== "create" && (
            <label>
              <span className="mb-1.5 block text-xs font-medium text-slate-600">
                Status
              </span>

              <select
                className={inputClass}
                value={status}
                disabled={readOnly}
                onChange={(event) =>
                  setStatus(
                    event.target.value as PrescriptionStatus
                  )
                }
              >
                <option value="DRAFT">Draft</option>
                <option value="ACTIVE">Active</option>
                <option value="COMPLETED">Completed</option>
                <option value="CANCELLED">Cancelled</option>
              </select>
            </label>
          )}

        </div>
      </section>

      {/* ================================================
          MEDICINE FORM
      ================================================ */}

      <PrescriptionMedicineForm
        medicines={medicines}
        onChange={setMedicines}
        readOnly={readOnly}
      />

      {/* ================================================
          GENERAL INSTRUCTIONS
      ================================================ */}

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">

        <h2 className="mb-4 text-base font-semibold text-slate-900">
          General Instructions
        </h2>

        <label className="block">
          <span className="mb-1.5 block text-xs font-medium text-slate-600">
            Instructions
          </span>

          <textarea
            className={`${inputClass} min-h-28 resize-y`}
            value={generalInstructions}
            disabled={readOnly}
            onChange={(event) =>
              setGeneralInstructions(event.target.value)
            }
            placeholder="Advice, diet, rest and other instructions..."
          />
        </label>
      </section>

      {/* ================================================
          ERROR MESSAGE
      ================================================ */}

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* ================================================
          ACTION BUTTONS
      ================================================ */}

      <div className="flex flex-wrap justify-end gap-3">

        <a
          href="/dashboard/hospital/prescriptions"
          className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
        >
          Back
        </a>

        {!readOnly && (
          <button
            type="submit"
            disabled={loading || masterLoading}
            className="rounded-xl bg-emerald-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading
              ? "Saving..."
              : mode === "edit"
                ? "Update Prescription"
                : "Create Prescription"}
          </button>
        )}

      </div>
    </form>
  );
}
