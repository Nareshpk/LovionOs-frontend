"use client";
import {
  useEffect,
  useMemo,
  useState,
  type ChangeEvent,
  useRef,
  type ReactNode,
} from "react";
import {
  API_URL,
} from "@/lib/api";
import {
  createNurse,
  updateNurse,
  type Nurse,
  type NursePayload,
  type NurseGender,
  type NurseShift,
  type EmploymentType,
  type NurseStatus,
  type NurseCertificateType,
  type NurseUploadOptions,
  type CreateNurseResponse,
  type UpdateNurseResponse,
} from "@/lib/hospital-nurse-api";
import { getDepartments } from "@/lib/hospital-department-api";
import { getWards } from "@/lib/hospital-ward-api";
// ------------------------------------------------------
// Types
// ------------------------------------------------------
type DepartmentOption = {
  _id: string;
  departmentName: string;
};
type WardOption = {
  _id: string;
  wardName: string;
  departmentId?: string | { _id: string };
};
type CertificateDraft = {
  id: string;
  certificateName: string;
  certificateType: NurseCertificateType;
  file: File;
};
type NurseFormState = {
  registrationNumber: string;
  firstName: string;
  lastName: string;
  gender: NurseGender;
  dateOfBirth: string;
  qualification: string;
  specialization: string;
  experienceYears: string;
  phone: string;
  alternatePhone: string;
  email: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  departmentId: string;
  wardId: string;
  joiningDate: string;
  shift: NurseShift;
  employmentType: EmploymentType;
  status: NurseStatus;
};
interface Props {
  nurse?: Nurse | null;
  onClose: () => void;
  onSaved: (
    result?: CreateNurseResponse | UpdateNurseResponse,
  ) => void;
}
// ------------------------------------------------------
// Constants
// ------------------------------------------------------
const steps = [
  {
    title: "Personal Information",
    description: "Basic details and contact information",
  },
  {
    title: "Professional Information",
    description: "Qualification and work experience",
  },
  {
    title: "Department & Ward",
    description: "Hospital assignment details",
  },
  {
    title: "Documents",
    description: "Profile image and certificates",
  },
];
const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-50 disabled:bg-slate-100";
const labelClass =
  "mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500";
const certificateTypes: {
  value: NurseCertificateType;
  label: string;
}[] = [
    { value: "NURSING_CERTIFICATE", label: "Nursing Certificate" },
    { value: "REGISTRATION_CERTIFICATE", label: "Registration Certificate" },
    { value: "EXPERIENCE_CERTIFICATE", label: "Experience Certificate" },
    { value: "EDUCATION_CERTIFICATE", label: "Education Certificate" },
    { value: "OTHER", label: "Other Certificate" },
  ];
// ------------------------------------------------------
// Helpers
// ------------------------------------------------------
function idOf(
  value: Nurse["departmentId"] | Nurse["wardId"] | undefined,
): string {
  if (typeof value === "string") return value;
  return value?._id || "";
}
function dateValue(value?: string | null): string {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? ""
    : date.toISOString().slice(0, 10);
}
function getInitialForm(nurse?: Nurse | null): NurseFormState {
  return {
    registrationNumber: nurse?.registrationNumber || "",
    firstName: nurse?.firstName || "",
    lastName: nurse?.lastName || "",
    gender: nurse?.gender || "FEMALE",
    dateOfBirth: dateValue(nurse?.dateOfBirth),
    qualification: nurse?.qualification?.join(", ") || "",
    specialization: nurse?.specialization || "",
    experienceYears: String(nurse?.experienceYears ?? 0),
    phone: nurse?.phone || "",
    alternatePhone: nurse?.alternatePhone || "",
    email: nurse?.email || "",
    address: nurse?.address || "",
    city: nurse?.city || "",
    state: nurse?.state || "",
    pincode: nurse?.pincode || "",
    departmentId: idOf(nurse?.departmentId),
    wardId: idOf(nurse?.wardId),
    joiningDate: dateValue(nurse?.joiningDate),
    shift: nurse?.shift || "MORNING",
    employmentType: nurse?.employmentType || "FULL_TIME",
    status: nurse?.status || "ACTIVE",
  };
}
function createDraftId() {
  return typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}
function getBackendOrigin() {
  try {
    return new URL(API_URL).origin;
  } catch {
    return "";
  }
}
function getFileUrl(filePath?: string | null) {
  if (!filePath) return "";
  if (/^https?:\/\//i.test(filePath)) return filePath;
  return `${getBackendOrigin()}/${filePath.replace(/^\/+/, "")}`;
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
// ------------------------------------------------------
// Main Component
// ------------------------------------------------------
export default function NurseForm({
  nurse,
  onClose,
  onSaved,
}: Props) {
  const [currentStep, setCurrentStep] = useState(0);
  const [departments, setDepartments] = useState<DepartmentOption[]>([]);
  const [wards, setWards] = useState<WardOption[]>([]);
  const [loadingOptions, setLoadingOptions] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState<NurseFormState>(() =>
    getInitialForm(nurse),
  );
  const [profileImage, setProfileImage] = useState<File | null>(null);
  const [profilePreview, setProfilePreview] = useState("");
  const [certificates, setCertificates] = useState<CertificateDraft[]>([]);
  const [certificateName, setCertificateName] = useState("");
  const [certificateType, setCertificateType] =
    useState<NurseCertificateType>("NURSING_CERTIFICATE");
  // ------------------------------------------------------
  // Reset form when nurse changes
  // ------------------------------------------------------
  useEffect(() => {
    setForm(getInitialForm(nurse));
    setCurrentStep(0);
    setProfileImage(null);
    setProfilePreview("");
    setCertificates([]);
    setCertificateName("");
    setCertificateType("NURSING_CERTIFICATE");
    setError("");
  }, [nurse]);
  // ------------------------------------------------------
  // Load departments and wards
  // ------------------------------------------------------
  useEffect(() => {
    let active = true;

    async function loadOptions() {
      setLoadingOptions(true);

      try {
        const [departmentData, wardData] = await Promise.all([
          getDepartments({ page: 1, limit: 200 }),
          getWards({ page: 1, limit: 200 }),
        ]);

        if (!active) return;

        setDepartments(departmentData.departments || []);

        setWards(
          (wardData.wards || []).map((ward) => ({
            ...ward,
            departmentId: ward.departmentId ?? undefined,
          }))
        );
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load departments and wards."
          );
        }
      } finally {
        if (active) {
          setLoadingOptions(false);
        }
      }
    }

    loadOptions();

    return () => {
      active = false;
    };
  }, []);
  // ------------------------------------------------------
  // Profile image preview
  // ------------------------------------------------------
  useEffect(() => {
    if (!profileImage) {
      setProfilePreview("");
      return;
    }
    const url = URL.createObjectURL(profileImage);
    setProfilePreview(url);
    return () => URL.revokeObjectURL(url);
  }, [profileImage]);
  const existingProfileImage = useMemo(
    () => getFileUrl(nurse?.profileImage),
    [nurse?.profileImage],
  );
  // ------------------------------------------------------
  // Filter wards by department
  // ------------------------------------------------------
  const availableWards = useMemo(() => {
    return wards.filter((ward) => {
      if (!form.departmentId || !ward.departmentId) return true;
      const departmentId =
        typeof ward.departmentId === "string"
          ? ward.departmentId
          : ward.departmentId._id;
      return departmentId === form.departmentId;
    });
  }, [wards, form.departmentId]);
  // ------------------------------------------------------
  // Form field update
  // ------------------------------------------------------
  function update<K extends keyof NurseFormState>(
    key: K,
    value: NurseFormState[K],
  ) {
    setForm((previous) => ({
      ...previous,
      [key]: value,
    }));
  }
  // ------------------------------------------------------
  // Profile image
  // ------------------------------------------------------
  function handleProfileImage(
    event: ChangeEvent<HTMLInputElement>,
  ) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setError("Profile image must be JPG, PNG or WEBP.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("Profile image maximum size is 5 MB.");
      return;
    }
    setError("");
    setProfileImage(file);
  }
  // ------------------------------------------------------
  // Certificates
  // ------------------------------------------------------
  function handleCertificateFile(
    event: ChangeEvent<HTMLInputElement>,
  ) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (
      ![
        "application/pdf",
        "image/jpeg",
        "image/png",
        "image/webp",
      ].includes(file.type)
    ) {
      setError("Certificate must be PDF, JPG, PNG or WEBP.");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setError("Certificate maximum size is 10 MB.");
      return;
    }
    if (!certificateName.trim()) {
      setError("Please enter the certificate name first.");
      return;
    }
    if (certificates.length >= 10) {
      setError("Maximum 10 certificates are allowed.");
      return;
    }
    setCertificates((previous) => [
      ...previous,
      {
        id: createDraftId(),
        certificateName: certificateName.trim(),
        certificateType,
        file,
      },
    ]);
    setCertificateName("");
    setError("");
  }
  function removeCertificate(id: string) {
    setCertificates((previous) =>
      previous.filter((item) => item.id !== id),
    );
  }
  // ------------------------------------------------------
  // Step validation
  // ------------------------------------------------------
  function validateStep(step: number): string {
    if (step === 0) {
      if (!form.firstName.trim()) return "First name is required.";
      if (!form.lastName.trim()) return "Last name is required.";
      if (!form.registrationNumber.trim()) {
        return "Registration number is required.";
      }
      if (!form.phone.trim()) return "Phone number is required.";
      if (!/^\+?[0-9]{10,15}$/.test(form.phone.trim())) {
        return "Enter a valid phone number.";
      }
      if (
        form.alternatePhone &&
        !/^\+?[0-9]{10,15}$/.test(form.alternatePhone.trim())
      ) {
        return "Enter a valid alternate phone number.";
      }
      if (!form.email.trim()) {
        return "Email is required for nurse login.";
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
        return "Enter a valid email address.";
      }
      if (
        form.dateOfBirth &&
        new Date(form.dateOfBirth).getTime() > Date.now()
      ) {
        return "Date of birth cannot be in the future.";
      }
      if (
        form.pincode &&
        !/^[0-9]{6}$/.test(form.pincode.trim())
      ) {
        return "Pincode must contain exactly 6 digits.";
      }
    }
    if (step === 1) {
      if (!form.qualification.trim()) {
        return "At least one qualification is required.";
      }
      const qualificationList = form.qualification
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean);
      if (!qualificationList.length) {
        return "Enter a valid qualification.";
      }
      const years = Number(form.experienceYears);
      if (!Number.isFinite(years) || years < 0 || years > 70) {
        return "Experience must be between 0 and 70 years.";
      }
    }
    return "";
  }
  // ------------------------------------------------------
  // Next step
  // ------------------------------------------------------
  function handleNext() {
    const validationError = validateStep(currentStep);
    if (validationError) {
      setError(validationError);
      return;
    }
    setError("");
    setCurrentStep((previous) =>
      Math.min(previous + 1, steps.length - 1),
    );
  }
  // ------------------------------------------------------
  // Previous step
  // ------------------------------------------------------
  function handlePrevious() {
    setError("");
    setCurrentStep((previous) =>
      Math.max(previous - 1, 0),
    );
  }
  // ------------------------------------------------------
  // Payload
  // ------------------------------------------------------
  function buildPayload(): Partial<NursePayload> {
    return {
      registrationNumber: form.registrationNumber.trim(),
      firstName: form.firstName.trim(),
      lastName: form.lastName.trim(),
      gender: form.gender,
      dateOfBirth: form.dateOfBirth || undefined,
      qualification: form.qualification
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean),
      specialization: form.specialization.trim() || undefined,
      experienceYears: Number(form.experienceYears || 0),
      phone: form.phone.trim(),
      alternatePhone: form.alternatePhone.trim() || undefined,
      email: form.email.trim().toLowerCase(),
      address: form.address.trim() || undefined,
      city: form.city.trim() || undefined,
      state: form.state.trim() || undefined,
      pincode: form.pincode.trim() || undefined,
      departmentId: form.departmentId || undefined,
      wardId: form.wardId || undefined,
      joiningDate: form.joiningDate || undefined,
      shift: form.shift,
      employmentType: form.employmentType,
      status: form.status,
    };
  }
  // ------------------------------------------------------
  // Final Save
  // ------------------------------------------------------
  const savingRef = useRef(false);
  async function handleFinalSave() {
    // Only Step 4 is allowed to submit the nurse form.
    if (currentStep !== steps.length - 1) return;
    // Prevent duplicate requests from rapid clicks.
    if (savingRef.current) return;
    // Validate every step before sending data to the API.
    for (let step = 0; step < steps.length - 1; step += 1) {
      const validationError = validateStep(step);
      if (validationError) {
        setCurrentStep(step);
        setError(validationError);
        return;
      }
    }
    const currentError = validateStep(currentStep);
    if (currentError) {
      setError(currentError);
      return;
    }
    savingRef.current = true;
    setLoading(true);
    setError("");
    try {
      const payload = buildPayload();
      const uploads: NurseUploadOptions = {
        profileImage,
        certificates: certificates.map((item) => ({
          certificateName: item.certificateName,
          certificateType: item.certificateType,
          file: item.file,
        })),
      };
      if (nurse) {
        const result = await updateNurse(nurse._id, payload, uploads);
        onSaved(result);
      } else {
        const result = await createNurse(payload, uploads);
        onSaved(result);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to save nurse.",
      );
    } finally {
      savingRef.current = false;
      setLoading(false);
    }
  }
  // ------------------------------------------------------
  // Step content
  // ------------------------------------------------------
  function renderPersonalInformation() {
    return (
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Field label="First Name *">
          <input
            required
            className={inputClass}
            value={form.firstName}
            onChange={(e) => update("firstName", e.target.value)}
            placeholder="Enter first name"
          />
        </Field>
        <Field label="Last Name *">
          <input
            required
            className={inputClass}
            value={form.lastName}
            onChange={(e) => update("lastName", e.target.value)}
            placeholder="Enter last name"
          />
        </Field>
        <Field label="Registration Number *">
          <input
            required
            className={inputClass}
            value={form.registrationNumber}
            onChange={(e) =>
              update("registrationNumber", e.target.value)
            }
            placeholder="Enter registration number"
          />
        </Field>
        <Field label="Gender">
          <select
            className={inputClass}
            value={form.gender}
            onChange={(e) =>
              update("gender", e.target.value as NurseGender)
            }
          >
            <option value="FEMALE">Female</option>
            <option value="MALE">Male</option>
            <option value="OTHER">Other</option>
          </select>
        </Field>
        <Field label="Date of Birth">
          <input
            type="date"
            className={inputClass}
            value={form.dateOfBirth}
            onChange={(e) => update("dateOfBirth", e.target.value)}
          />
        </Field>
        <Field label="Phone *">
          <input
            required
            type="tel"
            className={inputClass}
            value={form.phone}
            onChange={(e) => update("phone", e.target.value)}
            placeholder="9876543210"
          />
        </Field>
        <Field label="Alternate Phone">
          <input
            type="tel"
            className={inputClass}
            value={form.alternatePhone}
            onChange={(e) =>
              update("alternatePhone", e.target.value)
            }
          />
        </Field>
        <Field label="Email *">
          <input
            required
            type="email"
            className={inputClass}
            value={form.email}
            onChange={(e) => update("email", e.target.value)}
            placeholder="nurse@example.com"
          />
        </Field>
        <Field label="Joining Date">
          <input
            type="date"
            className={inputClass}
            value={form.joiningDate}
            onChange={(e) => update("joiningDate", e.target.value)}
          />
        </Field>
        <div className="md:col-span-3">
          <Field label="Address">
            <input
              className={inputClass}
              value={form.address}
              onChange={(e) => update("address", e.target.value)}
              placeholder="Enter address"
            />
          </Field>
        </div>
        <Field label="City">
          <input
            className={inputClass}
            value={form.city}
            onChange={(e) => update("city", e.target.value)}
          />
        </Field>
        <Field label="State">
          <input
            className={inputClass}
            value={form.state}
            onChange={(e) => update("state", e.target.value)}
          />
        </Field>
        <Field label="Pincode">
          <input
            maxLength={6}
            className={inputClass}
            value={form.pincode}
            onChange={(e) =>
              update(
                "pincode",
                e.target.value.replace(/\D/g, "").slice(0, 6),
              )
            }
          />
        </Field>
      </div>
    );
  }
  function renderProfessionalInformation() {
    return (
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="md:col-span-2">
          <Field label="Qualifications * (comma separated)">
            <input
              required
              className={inputClass}
              value={form.qualification}
              onChange={(e) =>
                update("qualification", e.target.value)
              }
              placeholder="B.Sc Nursing, GNM"
            />
          </Field>
        </div>
        <Field label="Experience (Years)">
          <input
            type="number"
            min="0"
            max="70"
            className={inputClass}
            value={form.experienceYears}
            onChange={(e) =>
              update("experienceYears", e.target.value)
            }
          />
        </Field>
        <Field label="Specialization">
          <input
            className={inputClass}
            value={form.specialization}
            onChange={(e) =>
              update("specialization", e.target.value)
            }
            placeholder="ICU, Emergency, General"
          />
        </Field>
        <Field label="Shift">
          <select
            className={inputClass}
            value={form.shift}
            onChange={(e) =>
              update("shift", e.target.value as NurseShift)
            }
          >
            <option value="MORNING">Morning</option>
            <option value="EVENING">Evening</option>
            <option value="NIGHT">Night</option>
            <option value="ROTATIONAL">Rotational</option>
          </select>
        </Field>
        <Field label="Employment Type">
          <select
            className={inputClass}
            value={form.employmentType}
            onChange={(e) =>
              update(
                "employmentType",
                e.target.value as EmploymentType,
              )
            }
          >
            <option value="FULL_TIME">Full Time</option>
            <option value="PART_TIME">Part Time</option>
            <option value="CONTRACT">Contract</option>
            <option value="TEMPORARY">Temporary</option>
          </select>
        </Field>
      </div>
    );
  }
  function renderDepartmentAssignment() {
    return (
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Field label="Department">
          <select
            className={inputClass}
            value={form.departmentId}
            disabled={loadingOptions}
            onChange={(e) => {
              update("departmentId", e.target.value);
              update("wardId", "");
            }}
          >
            <option value="">
              {loadingOptions ? "Loading..." : "Select department"}
            </option>
            {departments.map((department) => (
              <option key={department._id} value={department._id}>
                {department.departmentName}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Ward">
          <select
            className={inputClass}
            value={form.wardId}
            disabled={loadingOptions}
            onChange={(e) => update("wardId", e.target.value)}
          >
            <option value="">Select ward</option>
            {availableWards.map((ward) => (
              <option key={ward._id} value={ward._id}>
                {ward.wardName}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Status">
          <select
            className={inputClass}
            value={form.status}
            onChange={(e) =>
              update("status", e.target.value as NurseStatus)
            }
          >
            <option value="ACTIVE">Active</option>
            <option value="INACTIVE">Inactive</option>
            <option value="ON_LEAVE">On Leave</option>
          </select>
        </Field>
      </div>
    );
  }
  function renderDocuments() {
    return (
      <div className="space-y-7">
        {/* Profile image */}
        <div>
          <h3 className="mb-4 text-sm font-bold text-slate-800">
            Nurse Profile Image
          </h3>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <div className="flex h-28 w-28 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-slate-200 bg-slate-50">
              {profilePreview || existingProfileImage ? (
                <img
                  src={profilePreview || existingProfileImage}
                  alt="Nurse profile"
                  className="h-full w-full object-cover"
                />
              ) : (
                <span className="text-3xl font-bold text-slate-300">
                  {form.firstName.charAt(0) || "N"}
                </span>
              )}
            </div>
            <div>
              <label className="inline-flex cursor-pointer rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50">
                Choose Profile Image
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={handleProfileImage}
                />
              </label>
              <p className="mt-2 text-xs text-slate-500">
                JPG, PNG, WEBP. Maximum 5 MB.
              </p>
              {profileImage && (
                <button
                  type="button"
                  onClick={() => setProfileImage(null)}
                  className="mt-2 block text-xs font-semibold text-rose-600"
                >
                  Remove selected image
                </button>
              )}
            </div>
          </div>
        </div>
        {/* Existing certificates */}
        {nurse?.certificates?.length ? (
          <div>
            <h3 className="mb-3 text-sm font-bold text-slate-800">
              Existing Certificates
            </h3>
            <div className="space-y-2">
              {nurse.certificates.map((certificate) => (
                <div
                  key={certificate._id || certificate.filePath}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-800">
                      {certificate.certificateName}
                    </p>
                    <p className="text-xs text-slate-500">
                      {certificate.certificateType}
                    </p>
                  </div>
                  <a
                    href={getFileUrl(certificate.filePath)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs font-semibold text-emerald-700 hover:underline"
                  >
                    View
                  </a>
                </div>
              ))}
            </div>
          </div>
        ) : null}
        {/* New certificates */}
        <div>
          <h3 className="mb-4 text-sm font-bold text-slate-800">
            Upload New Certificates
          </h3>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <Field label="Certificate Name">
              <input
                className={inputClass}
                value={certificateName}
                onChange={(e) => setCertificateName(e.target.value)}
                placeholder="Nursing Certificate"
              />
            </Field>
            <Field label="Certificate Type">
              <select
                className={inputClass}
                value={certificateType}
                onChange={(e) =>
                  setCertificateType(
                    e.target.value as NurseCertificateType,
                  )
                }
              >
                {certificateTypes.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Certificate File">
              <input
                type="file"
                accept=".pdf,.jpg,.jpeg,.png,.webp"
                className={inputClass}
                onChange={handleCertificateFile}
              />
            </Field>
          </div>
          <p className="mt-2 text-xs text-slate-500">
            PDF, JPG, PNG or WEBP. Maximum 10 MB per file.
          </p>
          {certificates.length > 0 && (
            <div className="mt-4 space-y-2">
              {certificates.map((certificate) => (
                <div
                  key={certificate.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-100 bg-emerald-50/50 p-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-800">
                      {certificate.certificateName}
                    </p>
                    <p className="text-xs text-slate-500">
                      {certificate.certificateType} · {certificate.file.name}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeCertificate(certificate.id)}
                    className="rounded-lg px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }
  // ------------------------------------------------------
  // Render
  // ------------------------------------------------------
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-3 backdrop-blur-sm">
      <div className="flex max-h-[94vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              {nurse ? "Edit Nurse" : "Add New Nurse"}
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Complete all steps to {nurse ? "update" : "register"} nurse
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="rounded-lg px-3 py-2 text-sm text-slate-500 hover:bg-slate-100"
          >
            ✕
          </button>
        </div>
        {/* Stepper */}
        <div className="border-b border-slate-100 px-6 py-5">
          <div className="flex items-center">
            {steps.map((step, index) => {
              const completed = index < currentStep;
              const active = index === currentStep;
              return (
                <div
                  key={step.title}
                  className="flex flex-1 items-center last:flex-none"
                >
                  <div className="flex flex-col items-center">
                    <div
                      className={`flex h-9 w-9 items-center justify-center rounded-full text-sm font-bold ${completed
                        ? "bg-emerald-600 text-white"
                        : active
                          ? "bg-emerald-100 text-emerald-700 ring-2 ring-emerald-500"
                          : "bg-slate-100 text-slate-400"
                        }`}
                    >
                      {completed ? "✓" : index + 1}
                    </div>
                    <span
                      className={`mt-2 hidden text-center text-xs font-semibold sm:block ${active || completed
                        ? "text-slate-800"
                        : "text-slate-400"
                        }`}
                    >
                      {step.title}
                    </span>
                  </div>
                  {index < steps.length - 1 && (
                    <div
                      className={`mx-2 mb-5 h-0.5 flex-1 ${completed ? "bg-emerald-500" : "bg-slate-200"
                        }`}
                    />
                  )}
                </div>
              );
            })}
          </div>
          <div className="mt-4 sm:hidden">
            <p className="text-sm font-bold text-slate-800">
              Step {currentStep + 1}: {steps[currentStep].title}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {steps[currentStep].description}
            </p>
          </div>
        </div>
        {/* Form content */}
        <form
          onSubmit={(event) => {
            // Prevent implicit submission; saving is only through the Final Save button.
            event.preventDefault();
          }}
          onKeyDown={(event) => {
            if (
              event.key === "Enter" &&
              (event.target as HTMLElement).tagName !== "TEXTAREA"
            ) {
              event.preventDefault();
            }
          }}
          className="flex min-h-0 flex-1 flex-col"
        >
          <div className="flex-1 overflow-y-auto px-6 py-6">
            {error && (
              <div className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                {error}
              </div>
            )}
            <div className="mb-6">
              <h3 className="text-base font-bold text-slate-900">
                {steps[currentStep].title}
              </h3>
              <p className="mt-1 text-sm text-slate-500">
                {steps[currentStep].description}
              </p>
            </div>
            {currentStep === 0 && renderPersonalInformation()}
            {currentStep === 1 && renderProfessionalInformation()}
            {currentStep === 2 && renderDepartmentAssignment()}
            {currentStep === 3 && renderDocuments()}
          </div>
          {/* Footer buttons */}
          <div className="flex flex-col-reverse justify-between gap-3 border-t border-slate-100 bg-white px-6 py-4 sm:flex-row">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
            >
              Cancel
            </button>
            <div className="flex flex-col-reverse gap-2 sm:flex-row">
              {currentStep > 0 && (
                <button
                  type="button"
                  onClick={handlePrevious}
                  disabled={loading}
                  className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                >
                  ← Previous
                </button>
              )}
              {currentStep < steps.length - 1 ? (
                <button
                  type="button"
                  onClick={handleNext}
                  disabled={loading || loadingOptions}
                  className="rounded-xl bg-emerald-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Next →
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleFinalSave}
                  disabled={loading || savingRef.current}
                  className="rounded-xl bg-emerald-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {loading
                    ? "Saving..."
                    : nurse
                      ? "Final Save"
                      : "Final Save & Create Nurse"}
                </button>
              )}
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
