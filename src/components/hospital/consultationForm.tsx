"use client";

import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import {
  ConsultationPayload,
  ConsultationStatus,
  ConsultationVitals,
  SelectOption,
  getConsultationAppointments,
  getConsultationPatients,
  getConsultationDoctors,
  getConsultationDepartments,
  getDisplayName,
} from "@/lib/hospital-consultation-api";

type AppointmentOption = SelectOption & {
  appointmentNumber?: string;
  tokenNumber?: string | number;
  appointmentDate?: string;
  patientId?: string | SelectOption;
  doctorId?: string | SelectOption;
  departmentId?: string | { _id: string; name?: string };
};

type Props = {
  onSubmit: (payload: ConsultationPayload) => Promise<void>;
  onCancel: () => void;
  submitting?: boolean;
  initialData?: Partial<ConsultationPayload>;
  submitLabel?: string;
};

const inputClass =
  "mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10";
const labelClass = "text-sm font-medium text-slate-700";
const emptyVitals: ConsultationVitals = { temperatureUnit: "C" };

function Section({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
      <div className="mb-4">
        <h2 className="font-semibold text-slate-900">{title}</h2>
        {description && <p className="mt-1 text-xs text-slate-500">{description}</p>}
      </div>
      {children}
    </section>
  );
}

function normalize(value: unknown) {
  return String(value ?? "").toLowerCase().trim().replace(/\s+/g, " ");
}

function getAppointmentLabel(item: AppointmentOption) {
  const number = item.appointmentNumber || item.tokenNumber || item._id;
  const patient =
    typeof item.patientId === "object" && item.patientId
      ? getDisplayName(item.patientId)
      : "";
  const date = item.appointmentDate
    ? new Date(item.appointmentDate).toLocaleDateString()
    : "";
  return [String(number), patient, date].filter(Boolean).join(" · ");
}

function getOptionSearchText(item: SelectOption) {
  return [
    getDisplayName(item),
    item.uhid,
    item.phone,
    ...(item.phones || []),
    item.doctorCode,
    item.specialization,
  ]
    .filter(Boolean)
    .join(" ");
}

function AutocompleteField({
  label,
  placeholder,
  value,
  options,
  getLabel,
  getSearchText,
  onSelect,
  disabled = false,
  required = false,
  emptyText = "No matching results",
}: {
  label: string;
  placeholder: string;
  value: string;
  options: any[];
  getLabel: (item: any) => string;
  getSearchText?: (item: any) => string;
  onSelect: (item: any) => void;
  disabled?: boolean;
  required?: boolean;
  emptyText?: string;
}) {
  const selected = options.find((item) => item._id === value);
  const [query, setQuery] = useState(selected ? getLabel(selected) : "");
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    const current = options.find((item) => item._id === value);
    if (current) setQuery(getLabel(current));
    else if (!value) setQuery("");
  }, [value, options, getLabel]);

  const filtered = useMemo(() => {
    const search = normalize(query);
    if (!search) return options.slice(0, 50);
    return options
      .filter((item) =>
        normalize(`${getLabel(item)} ${getSearchText?.(item) || ""}`).includes(search)
      )
      .slice(0, 50);
  }, [options, query, getLabel, getSearchText]);

  const choose = (item: any) => {
    onSelect(item);
    setQuery(getLabel(item));
    setOpen(false);
  };

  return (
    <div className="relative">
      <label className={labelClass}>
        {label} {required && "*"}
        <input
          className={inputClass}
          value={query}
          disabled={disabled}
          placeholder={placeholder}
          autoComplete="off"
          role="combobox"
          aria-expanded={open}
          aria-autocomplete="list"
          onFocus={() => setOpen(true)}
          onChange={(event) => {
            setQuery(event.target.value);
            setOpen(true);
            setActiveIndex(0);
            if (value) onSelect(null);
          }}
          onKeyDown={(event) => {
            if (!open && (event.key === "ArrowDown" || event.key === "Enter")) {
              setOpen(true);
              return;
            }
            if (event.key === "ArrowDown") {
              event.preventDefault();
              setActiveIndex((index) => Math.min(index + 1, filtered.length - 1));
            } else if (event.key === "ArrowUp") {
              event.preventDefault();
              setActiveIndex((index) => Math.max(index - 1, 0));
            } else if (event.key === "Enter" && open && filtered[activeIndex]) {
              event.preventDefault();
              choose(filtered[activeIndex]);
            } else if (event.key === "Escape") {
              setOpen(false);
            }
          }}
          onBlur={() => {
            // Delay closing so a mouse click on an option can be handled first.
            window.setTimeout(() => setOpen(false), 120);
          }}
        />
      </label>

      {open && !disabled && (
        <div className="absolute z-30 mt-1 max-h-60 w-full overflow-y-auto rounded-xl border border-slate-200 bg-white p-1 shadow-xl">
          {filtered.length ? (
            filtered.map((item, index) => (
              <button
                type="button"
                key={item._id}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => choose(item)}
                className={`block w-full rounded-lg px-3 py-2.5 text-left text-sm transition ${index === activeIndex
                  ? "bg-emerald-50 text-emerald-800"
                  : "text-slate-700 hover:bg-slate-50"
                  }`}
              >
                <span className="block font-medium">{getLabel(item)}</span>
                {getSearchText?.(item) && (
                  <span className="mt-0.5 block truncate text-xs text-slate-400">
                    {getSearchText(item)}
                  </span>
                )}
              </button>
            ))
          ) : (
            <p className="px-3 py-4 text-center text-xs text-slate-400">{emptyText}</p>
          )}
        </div>
      )}
    </div>
  );
}

export default function ConsultationForm({
  onSubmit,
  onCancel,
  submitting = false,
  initialData,
  submitLabel = "Save consultation",
}: Props) {
  const [appointments, setAppointments] = useState<AppointmentOption[]>([]);
  const [patients, setPatients] = useState<SelectOption[]>([]);
  const [doctors, setDoctors] = useState<SelectOption[]>([]);
  const [departments, setDepartments] = useState<SelectOption[]>([]);
  const [loadingMasters, setLoadingMasters] = useState(true);
  const [masterError, setMasterError] = useState("");

  const [appointmentId, setAppointmentId] = useState(initialData?.appointmentId || "");
  const [patientId, setPatientId] = useState(initialData?.patientId || "");
  const [doctorId, setDoctorId] = useState(initialData?.doctorId || "");
  const [departmentId, setDepartmentId] = useState(initialData?.departmentId || "");
  const [consultationDate, setConsultationDate] = useState(
    initialData?.consultationDate?.slice(0, 16) || new Date().toISOString().slice(0, 16)
  );
  const [chiefComplaint, setChiefComplaint] = useState(initialData?.chiefComplaint || "");
  const [symptomsText, setSymptomsText] = useState((initialData?.symptoms || []).join(", "));
  const [clinicalExamination, setClinicalExamination] = useState(
    initialData?.clinicalExamination || ""
  );
  const [diagnosisText, setDiagnosisText] = useState((initialData?.diagnosis || []).join(", "));
  const [doctorNotes, setDoctorNotes] = useState(initialData?.doctorNotes || "");
  const [treatmentPlan, setTreatmentPlan] = useState(initialData?.treatmentPlan || "");
  const [followUpDate, setFollowUpDate] = useState(
    initialData?.followUpDate?.slice(0, 10) || ""
  );
  const [status, setStatus] = useState<ConsultationStatus>(initialData?.status || "DRAFT");
  const [vitals, setVitals] = useState<ConsultationVitals>({
    ...emptyVitals,
    ...(initialData?.vitals || {}),
  });

  useEffect(() => {
    let active = true;

    (async () => {
      setLoadingMasters(true);
      setMasterError("");
      try {
        const [appointmentData, patientData, doctorData, departmentData] = await Promise.all([
          getConsultationAppointments(),
          getConsultationPatients(),
          getConsultationDoctors(),
          getConsultationDepartments(),
        ]);

        if (!active) return;
        setAppointments(appointmentData as AppointmentOption[]);
        setPatients(patientData);
        setDoctors(doctorData);
        setDepartments(departmentData);
      } catch (error) {
        if (active) {
          setMasterError(
            error instanceof Error ? error.message : "Unable to load appointment master data"
          );
        }
      } finally {
        if (active) setLoadingMasters(false);
      }
    })();

    return () => {
      active = false;
    };
  }, []);

  const handleAppointmentSelect = (appointment: AppointmentOption | null) => {
    setAppointmentId(appointment?._id || "");
    if (!appointment) return;

    const pId =
      typeof appointment.patientId === "object"
        ? appointment.patientId?._id
        : appointment.patientId;
    const dId =
      typeof appointment.doctorId === "object"
        ? appointment.doctorId?._id
        : appointment.doctorId;
    const depId =
      typeof appointment.departmentId === "object"
        ? appointment.departmentId?._id
        : appointment.departmentId;

    if (pId) setPatientId(pId);
    if (dId) setDoctorId(dId);
    if (depId) setDepartmentId(depId);

    if (appointment.appointmentDate) {
      const date = new Date(appointment.appointmentDate);
      if (!Number.isNaN(date.getTime())) {
        const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
        setConsultationDate(localDate.toISOString().slice(0, 16));
      }
    }
  };

  const updateVital = (key: keyof ConsultationVitals, value: string) => {
    setVitals((current) => ({
      ...current,
      [key]:
        value === ""
          ? undefined
          : key === "temperatureUnit"
            ? (value as "C" | "F")
            : Number(value),
    }));
  };

  const calculateBmi = () => {
    const height = Number(vitals.height);
    const weight = Number(vitals.weight);
    if (height > 0 && weight > 0) {
      const bmi = Number((weight / (height / 100) ** 2).toFixed(2));
      setVitals((current) => ({ ...current, bmi }));
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMasterError("");

    if (!appointmentId || !patientId || !doctorId || !chiefComplaint.trim()) {
      setMasterError("Please select an appointment, patient, doctor and enter chief complaint.");
      return;
    }

    const cleanList = (value: string) =>
      value.split(",").map((item) => item.trim()).filter(Boolean);

    await onSubmit({
      appointmentId,
      patientId,
      doctorId,
      departmentId: departmentId || undefined,
      consultationDate: consultationDate
        ? new Date(consultationDate).toISOString()
        : undefined,
      vitals,
      chiefComplaint: chiefComplaint.trim(),
      symptoms: cleanList(symptomsText),
      clinicalExamination,
      diagnosis: cleanList(diagnosisText),
      doctorNotes,
      treatmentPlan,
      followUpDate: followUpDate || null,
      status,
    });
  };

  const getDepartmentLabel = (item: SelectOption) =>
    item.name || (item as any).departmentName || getDisplayName(item);

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {masterError && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {masterError}
        </div>
      )}

      {loadingMasters && (
        <p className="text-sm text-slate-500">Loading appointments and master data...</p>
      )}

      <Section
        title="Appointment & Patient"
        description="Type to search and select. Selecting an appointment automatically fills patient, doctor, department and date when those values are included in the appointment response."
      >
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <AutocompleteField
            label="Appointment"
            placeholder="Search appointment number, patient or date..."
            required
            value={appointmentId}
            options={appointments}
            getLabel={getAppointmentLabel}
            getSearchText={(item) =>
              `${getDisplayName(item.patientId)} ${getDisplayName(item.doctorId)} ${item.tokenNumber || ""}`
            }
            onSelect={handleAppointmentSelect}
            disabled={loadingMasters}
          />

          <label className={labelClass}>
            Consultation date
            <input
              className={inputClass}
              type="datetime-local"
              value={consultationDate}
              onChange={(event) => setConsultationDate(event.target.value)}
            />
          </label>

          <AutocompleteField
            label="Patient"
            placeholder="Search patient name, UHID or phone..."
            required
            value={patientId}
            options={patients}
            getLabel={(item) =>
              `${getDisplayName(item)}${item.uhid ? ` (${item.uhid})` : ""}`
            }
            getSearchText={getOptionSearchText}
            onSelect={(item) => setPatientId(item?._id || "")}
            disabled={loadingMasters}
          />

          <AutocompleteField
            label="Doctor"
            placeholder="Search doctor name, code or specialization..."
            required
            value={doctorId}
            options={doctors}
            getLabel={(item) =>
              `${getDisplayName(item)}${item.doctorCode ? ` (${item.doctorCode})` : ""}`
            }
            getSearchText={getOptionSearchText}
            onSelect={(item) => {
              setDoctorId(item?._id || "");
              if (item?.departmentId) {
                setDepartmentId(
                  typeof item.departmentId === "object"
                    ? item.departmentId._id
                    : item.departmentId
                );
              }
            }}
            disabled={loadingMasters}
          />

          <AutocompleteField
            label="Department"
            placeholder="Search department..."
            value={departmentId}
            options={departments}
            getLabel={getDepartmentLabel}
            getSearchText={(item) => item.departmentCode || ""}
            onSelect={(item) => setDepartmentId(item?._id || "")}
            disabled={loadingMasters}
          />

          <label className={labelClass}>
            Status
            <select
              className={inputClass}
              value={status}
              onChange={(event) => setStatus(event.target.value as ConsultationStatus)}
            >
              {(["DRAFT", "IN_PROGRESS", "COMPLETED", "CANCELLED"] as ConsultationStatus[]).map(
                (value) => (
                  <option key={value} value={value}>
                    {value.replace("_", " ")}
                  </option>
                )
              )}
            </select>
          </label>
        </div>
      </Section>

      <Section
        title="Vital Signs"
        description="Enter measured patient vitals. Height is in cm and weight is in kg."
      >
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {(
            [
              ["bloodPressureSystolic", "Systolic BP", "mmHg"],
              ["bloodPressureDiastolic", "Diastolic BP", "mmHg"],
              ["pulse", "Pulse", "bpm"],
              ["temperature", "Temperature", "°"],
              ["spo2", "SpO₂", "%"],
              ["respiratoryRate", "Respiratory rate", "/min"],
              ["height", "Height", "cm"],
              ["weight", "Weight", "kg"],
            ] as [keyof ConsultationVitals, string, string][]
          ).map(([key, title, unit]) => (
            <label key={key} className={labelClass}>
              {title}
              <div className="relative">
                <input
                  className={`${inputClass} pr-12`}
                  type="number"
                  min="0"
                  step="any"
                  value={(vitals[key] as number | undefined) ?? ""}
                  onChange={(event) => updateVital(key, event.target.value)}
                />
                <span className="absolute right-3 top-4 text-xs text-slate-400">{unit}</span>
              </div>
            </label>
          ))}

          <label className={labelClass}>
            Temperature unit
            <select
              className={inputClass}
              value={vitals.temperatureUnit || "C"}
              onChange={(event) => updateVital("temperatureUnit", event.target.value)}
            >
              <option value="C">Celsius</option>
              <option value="F">Fahrenheit</option>
            </select>
          </label>

          <label className={labelClass}>
            BMI
            <div className="flex gap-2">
              <input
                className={inputClass}
                type="number"
                min="0"
                step="any"
                value={vitals.bmi ?? ""}
                onChange={(event) => updateVital("bmi", event.target.value)}
              />
              <button
                type="button"
                onClick={calculateBmi}
                className="mt-1.5 rounded-xl border border-emerald-200 px-3 text-xs font-semibold text-emerald-700 hover:bg-emerald-50"
              >
                Calculate
              </button>
            </div>
          </label>
        </div>
      </Section>

      <Section title="Clinical Assessment">
        <div className="space-y-4">
          <label className={labelClass}>
            Chief complaint *
            <textarea
              className={inputClass}
              rows={3}
              maxLength={2000}
              value={chiefComplaint}
              onChange={(event) => setChiefComplaint(event.target.value)}
              placeholder="Describe the patient's primary complaint..."
            />
          </label>

          <label className={labelClass}>
            Symptoms <span className="font-normal text-slate-400">(comma separated)</span>
            <input
              className={inputClass}
              value={symptomsText}
              onChange={(event) => setSymptomsText(event.target.value)}
              placeholder="Fever, headache, body pain"
            />
          </label>

          <label className={labelClass}>
            Clinical examination
            <textarea
              className={inputClass}
              rows={3}
              value={clinicalExamination}
              onChange={(event) => setClinicalExamination(event.target.value)}
              placeholder="Clinical examination findings..."
            />
          </label>

          <label className={labelClass}>
            Diagnosis <span className="font-normal text-slate-400">(comma separated)</span>
            <input
              className={inputClass}
              value={diagnosisText}
              onChange={(event) => setDiagnosisText(event.target.value)}
              placeholder="Enter diagnosis..."
            />
          </label>
        </div>
      </Section>

      <Section title="Doctor Notes & Treatment">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <label className={labelClass}>
            Doctor notes
            <textarea
              className={inputClass}
              rows={4}
              value={doctorNotes}
              onChange={(event) => setDoctorNotes(event.target.value)}
              placeholder="Additional clinical notes..."
            />
          </label>

          <label className={labelClass}>
            Treatment plan
            <textarea
              className={inputClass}
              rows={4}
              value={treatmentPlan}
              onChange={(event) => setTreatmentPlan(event.target.value)}
              placeholder="Treatment and advice..."
            />
          </label>

          <label className={labelClass}>
            Follow-up date
            <input
              className={inputClass}
              type="date"
              value={followUpDate}
              onChange={(event) => setFollowUpDate(event.target.value)}
            />
          </label>
        </div>
      </Section>

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={submitting || loadingMasters}
          className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting ? "Saving..." : submitLabel}
        </button>
      </div>
    </form>
  );
}
