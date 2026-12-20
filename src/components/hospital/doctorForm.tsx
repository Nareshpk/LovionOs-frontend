
"use client";

import { useEffect, useState } from "react";
import {
  HospitalDoctor,
  DoctorPayload,
  DoctorGender,
  DoctorStatus,
  DoctorCertificateType,
  DoctorUploadOptions,
} from "@/lib/hospital-doctor-api";
import { getDepartments } from "@/lib/hospital-department-api";

import {
  User,
  BriefcaseMedical,
  Phone,
  FileText,
  ChevronLeft,
  ChevronRight,
  Check,
  Plus,
  Trash2,
  Upload,
  Image as ImageIcon,
} from "lucide-react";

// =====================================================
// TYPES
// =====================================================

interface DepartmentOption {
  _id: string;
  departmentName: string;
  departmentCode: string;
}

interface CertificateDraft {
  id: string;
  certificateName: string;
  certificateType: DoctorCertificateType;
  file: File | null;
}

interface Props {
  initialData?: HospitalDoctor | null;
  onSubmit: (
    data: DoctorPayload,
    uploads: DoctorUploadOptions
  ) => Promise<void>;
  onCancel: () => void;
  submitting?: boolean;
}

// =====================================================
// CONSTANTS
// =====================================================

const steps = [
  {
    title: "Basic Information",
    description: "Doctor personal details",
    icon: User,
  },
  {
    title: "Professional Information",
    description: "Department and qualifications",
    icon: BriefcaseMedical,
  },
  {
    title: "Contact Information",
    description: "Email, phone and address",
    icon: Phone,
  },
  {
    title: "Documents & Profile",
    description: "Profile image and certificates",
    icon: FileText,
  },
];

const specializations = [
  "General Medicine",
  "Cardiology",
  "Neurology",
  "Neurosurgery",
  "Orthopedics",
  "Pediatrics",
  "Gynecology",
  "Obstetrics",
  "Dermatology",
  "ENT",
  "Ophthalmology",
  "Psychiatry",
  "Oncology",
  "Urology",
  "Nephrology",
  "Gastroenterology",
  "Pulmonology",
  "Anesthesiology",
  "Radiology",
  "Emergency Medicine",
  "General Surgery",
  "Plastic Surgery",
  "Dentistry",
  "Other",
];

const certificateTypes: {
  value: DoctorCertificateType;
  label: string;
}[] = [
    {
      value: "MEDICAL_DEGREE",
      label: "Medical Degree",
    },
    {
      value: "SPECIALIZATION",
      label: "Specialization Certificate",
    },
    {
      value: "MEDICAL_REGISTRATION",
      label: "Medical Registration",
    },
    {
      value: "EXPERIENCE",
      label: "Experience Certificate",
    },
    {
      value: "OTHER",
      label: "Other Certificate",
    },
  ];

const fieldClass =
  "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10";

const labelClass =
  "mb-1.5 block text-sm font-medium text-slate-700";

const initialForm = {
  departmentId: "",
  doctorCode: "",
  registrationNumber: "",
  firstName: "",
  lastName: "",
  gender: "MALE" as DoctorGender,
  dateOfBirth: "",
  email: "",
  phone: "",
  alternatePhone: "",
  qualification: ["MBBS"],
  specialization: "General Medicine",
  experienceYears: 0,
  consultationFee: 0,
  licenseNumber: "",
  joiningDate: "",
  address: "",
  city: "",
  state: "",
  pincode: "",
  status: "ACTIVE" as DoctorStatus,
};

type DoctorFormState = typeof initialForm;

// =====================================================
// HELPERS
// =====================================================

function getDepartmentId(
  departmentId: HospitalDoctor["departmentId"]
): string {
  if (!departmentId) return "";

  return typeof departmentId === "string"
    ? departmentId
    : departmentId._id;
}

function getInitialForm(
  initialData?: HospitalDoctor | null
): DoctorFormState {
  if (!initialData) {
    return { ...initialForm };
  }

  return {
    departmentId: getDepartmentId(initialData.departmentId),
    doctorCode: initialData.doctorCode || "",
    registrationNumber: initialData.registrationNumber || "",
    firstName: initialData.firstName || "",
    lastName: initialData.lastName || "",
    gender: initialData.gender || "MALE",
    dateOfBirth: initialData.dateOfBirth?.slice(0, 10) || "",
    email: initialData.email || "",
    phone: initialData.phone || "",
    alternatePhone: initialData.alternatePhone || "",
    qualification: initialData.qualification?.length
      ? [...initialData.qualification]
      : ["MBBS"],
    specialization:
      initialData.specialization || "General Medicine",
    experienceYears: initialData.experienceYears ?? 0,
    consultationFee: initialData.consultationFee ?? 0,
    licenseNumber: initialData.licenseNumber || "",
    joiningDate: initialData.joiningDate?.slice(0, 10) || "",
    address: initialData.address || "",
    city: initialData.city || "",
    state: initialData.state || "",
    pincode: initialData.pincode || "",
    status: initialData.status || "ACTIVE",
  };
}

function isValidPhone(value: string): boolean {
  return /^\+?[0-9]{10,15}$/.test(value.replace(/\s/g, ""));
}

function createDraftId(): string {
  return crypto.randomUUID();
}

// =====================================================
// COMPONENT
// =====================================================

export default function DoctorForm({
  initialData,
  onSubmit,
  onCancel,
  submitting = false,
}: Props) {
  const [currentStep, setCurrentStep] = useState(0);

  const [departments, setDepartments] = useState<
    DepartmentOption[]
  >([]);

  const [departmentsLoading, setDepartmentsLoading] =
    useState(true);

  const [departmentsError, setDepartmentsError] = useState("");

  const [error, setError] = useState("");

  const [profileImage, setProfileImage] =
    useState<File | null>(null);

  const [certificates, setCertificates] = useState<
    CertificateDraft[]
  >([]);

  const [form, setForm] = useState<DoctorFormState>(
    () => getInitialForm(initialData)
  );

  // ---------------------------------------------------
  // Update form when editing another doctor
  // ---------------------------------------------------

  useEffect(() => {
    setForm(getInitialForm(initialData));
    setProfileImage(null);
    setCertificates([]);
    setCurrentStep(0);
    setError("");
  }, [initialData?._id]);

  // ---------------------------------------------------
  // Load departments
  // ---------------------------------------------------

  useEffect(() => {
    let active = true;

    async function loadDepartments() {
      try {
        setDepartmentsLoading(true);
        setDepartmentsError("");

        const result = await getDepartments({
          page: 1,
          limit: 100,
          status: "ACTIVE",
        });

        if (active) {
          setDepartments(result.departments || []);
        }
      } catch (err) {
        if (active) {
          setDepartments([]);
          setDepartmentsError(
            err instanceof Error
              ? err.message
              : "Unable to load departments."
          );
        }
      } finally {
        if (active) {
          setDepartmentsLoading(false);
        }
      }
    }

    loadDepartments();

    return () => {
      active = false;
    };
  }, []);

  // ---------------------------------------------------
  // Field change
  // ---------------------------------------------------

  function change<K extends keyof DoctorFormState>(
    key: K,
    value: DoctorFormState[K]
  ) {
    setForm((current) => ({
      ...current,
      [key]: value,
    }));
  }

  // ---------------------------------------------------
  // Qualifications
  // ---------------------------------------------------

  function changeQualification(
    index: number,
    value: string
  ) {
    setForm((current) => ({
      ...current,
      qualification: current.qualification.map(
        (item, i) => (i === index ? value : item)
      ),
    }));
  }

  function addQualification() {
    setForm((current) => ({
      ...current,
      qualification: [...current.qualification, ""],
    }));
  }

  function removeQualification(index: number) {
    setForm((current) => ({
      ...current,
      qualification: current.qualification.filter(
        (_, i) => i !== index
      ),
    }));
  }

  // ---------------------------------------------------
  // Certificates
  // ---------------------------------------------------

  function addCertificate() {
    setCertificates((current) => [
      ...current,
      {
        id: createDraftId(),
        certificateName: "",
        certificateType: "MEDICAL_DEGREE",
        file: null,
      },
    ]);
  }

  function updateCertificate(
    id: string,
    key: keyof CertificateDraft,
    value: string | File | null
  ) {
    setCertificates((current) =>
      current.map((certificate) =>
        certificate.id === id
          ? { ...certificate, [key]: value }
          : certificate
      )
    );
  }

  function removeCertificate(id: string) {
    setCertificates((current) =>
      current.filter((certificate) => certificate.id !== id)
    );
  }

  // ---------------------------------------------------
  // Step validation
  // ---------------------------------------------------

  function validateStep(step: number): boolean {
    setError("");

    if (step === 0) {
      if (
        !form.doctorCode.trim() ||
        !form.registrationNumber.trim() ||
        !form.firstName.trim() ||
        !form.lastName.trim() ||
        !form.licenseNumber.trim()
      ) {
        setError(
          "Please fill all required basic information."
        );
        return false;
      }

      if (
        form.firstName.trim().length < 2 ||
        form.lastName.trim().length < 2
      ) {
        setError("Doctor name must contain at least 2 characters.");
        return false;
      }
    }

    if (step === 1) {
      const qualifications = form.qualification
        .map((item) => item.trim())
        .filter(Boolean);

      if (!form.departmentId) {
        setError("Please select a department.");
        return false;
      }

      if (!form.specialization.trim()) {
        setError("Please select a specialization.");
        return false;
      }

      if (qualifications.length === 0) {
        setError("Please add at least one qualification.");
        return false;
      }

      if (
        !Number.isFinite(form.experienceYears) ||
        form.experienceYears < 0 ||
        !Number.isFinite(form.consultationFee) ||
        form.consultationFee < 0
      ) {
        setError(
          "Experience and consultation fee must be valid non-negative numbers."
        );
        return false;
      }
    }

    if (step === 2) {
      if (!form.email.trim() || !form.phone.trim()) {
        setError("Email and phone number are required.");
        return false;
      }

      if (
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
          form.email.trim()
        )
      ) {
        setError("Please enter a valid email address.");
        return false;
      }

      if (!isValidPhone(form.phone)) {
        setError(
          "Phone must contain 10 to 15 digits."
        );
        return false;
      }

      if (
        form.alternatePhone &&
        !isValidPhone(form.alternatePhone)
      ) {
        setError("Please enter a valid alternate phone number.");
        return false;
      }

      if (
        form.pincode &&
        !/^[0-9]{6}$/.test(form.pincode.trim())
      ) {
        setError("Pincode must contain 6 digits.");
        return false;
      }
    }

    if (step === 3) {
      for (const certificate of certificates) {
        if (!certificate.certificateName.trim()) {
          setError(
            "Please enter a name for every new certificate."
          );
          return false;
        }

        if (!certificate.file) {
          setError(
            "Please select a file for every new certificate."
          );
          return false;
        }
      }
    }

    return true;
  }

  // ---------------------------------------------------
  // Next / Previous
  // ---------------------------------------------------

  function handleNext() {
    if (!validateStep(currentStep)) return;

    setCurrentStep((current) =>
      Math.min(current + 1, steps.length - 1)
    );

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  }

  function handlePrevious() {
    setError("");

    setCurrentStep((current) =>
      Math.max(current - 1, 0)
    );

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  }

  // ---------------------------------------------------
  // Final save
  // ---------------------------------------------------

  async function handleFinalSave() {
    for (let step = 0; step < steps.length; step++) {
      if (!validateStep(step)) {
        setCurrentStep(step);
        return;
      }
    }

    try {
      setError("");

      const qualifications = form.qualification
        .map((item) => item.trim())
        .filter(Boolean);

      const payload: DoctorPayload = {
        ...form,
        departmentId: form.departmentId,
        qualification: qualifications,
        doctorCode: form.doctorCode.trim().toUpperCase(),
        registrationNumber: form.registrationNumber
          .trim()
          .toUpperCase(),
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        email: form.email.trim().toLowerCase(),
        phone: form.phone.trim(),
        alternatePhone: form.alternatePhone.trim(),
        licenseNumber: form.licenseNumber.trim().toUpperCase(),
        dateOfBirth: form.dateOfBirth || undefined,
        joiningDate: form.joiningDate || undefined,
        address: form.address.trim(),
        city: form.city.trim(),
        state: form.state.trim(),
        pincode: form.pincode.trim(),
        experienceYears: Number(form.experienceYears),
        consultationFee: Number(form.consultationFee),
      };

      const uploads: DoctorUploadOptions = {
        profileImage,
        certificates: certificates.map((certificate) => ({
          certificateName: certificate.certificateName.trim(),
          certificateType: certificate.certificateType,
          file: certificate.file!,
        })),
      };

      await onSubmit(payload, uploads);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to save doctor."
      );
    }
  }

  // ---------------------------------------------------
  // Render
  // ---------------------------------------------------

  const StepIcon = steps[currentStep].icon;

  return (
    <div className="space-y-6">
      {/* STEP HEADER */}

      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <div className="mb-5 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-600">
              Doctor Registration
            </p>

            <h3 className="mt-1 text-lg font-bold text-slate-900">
              {initialData ? "Edit Doctor" : "Create New Doctor"}
            </h3>
          </div>

          <div className="rounded-xl bg-emerald-50 px-3 py-2 text-sm font-semibold text-emerald-700">
            Step {currentStep + 1} of {steps.length}
          </div>
        </div>

        {/* Progress bar */}

        <div className="mb-5 h-2 overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full rounded-full bg-emerald-600 transition-all duration-300"
            style={{
              width: `${((currentStep + 1) / steps.length) * 100}%`,
            }}
          />
        </div>

        {/* Step navigation */}

        <div className="grid grid-cols-4 gap-2">
          {steps.map((step, index) => {
            const Icon = step.icon;
            const completed = index < currentStep;
            const active = index === currentStep;

            return (
              <div
                key={step.title}
                className="flex min-w-0 flex-col items-center gap-2 text-center"
              >
                <div
                  className={`flex h-10 w-10 items-center justify-center rounded-xl transition ${active
                    ? "bg-emerald-600 text-white shadow-md shadow-emerald-600/20"
                    : completed
                      ? "bg-emerald-100 text-emerald-700"
                      : "bg-slate-100 text-slate-400"
                    }`}
                >
                  {completed ? (
                    <Check size={18} />
                  ) : (
                    <Icon size={18} />
                  )}
                </div>

                <div className="hidden sm:block">
                  <p
                    className={`text-xs font-semibold ${active
                      ? "text-emerald-700"
                      : completed
                        ? "text-slate-700"
                        : "text-slate-400"
                      }`}
                  >
                    {step.title}
                  </p>
                </div>

                <div className="sm:hidden">
                  <p className="text-[10px] font-medium text-slate-500">
                    {index + 1}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* FORM CONTENT */}

      <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-7">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
            <StepIcon size={21} />
          </div>

          <div>
            <h3 className="text-base font-bold text-slate-900">
              {steps[currentStep].title}
            </h3>

            <p className="text-xs text-slate-500">
              {steps[currentStep].description}
            </p>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
          >
            {error}
          </div>
        )}

        {/* STEP 1: BASIC INFORMATION */}

        {currentStep === 0 && (
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className={labelClass}>Doctor Code *</label>
              <input
                className={fieldClass}
                value={form.doctorCode}
                onChange={(e) =>
                  change("doctorCode", e.target.value.toUpperCase())
                }
                placeholder="DOC-001"
              />
            </div>

            <div>
              <label className={labelClass}>
                Registration Number *
              </label>
              <input
                className={fieldClass}
                value={form.registrationNumber}
                onChange={(e) =>
                  change("registrationNumber", e.target.value)
                }
                placeholder="TNMC-123456"
              />
            </div>

            <div>
              <label className={labelClass}>
                Medical License Number *
              </label>
              <input
                className={fieldClass}
                value={form.licenseNumber}
                onChange={(e) =>
                  change("licenseNumber", e.target.value.toUpperCase())
                }
                placeholder="TNMC-123456"
              />
            </div>

            <div>
              <label className={labelClass}>First Name *</label>
              <input
                className={fieldClass}
                value={form.firstName}
                onChange={(e) =>
                  change("firstName", e.target.value)
                }
                placeholder="Arun"
              />
            </div>

            <div>
              <label className={labelClass}>Last Name *</label>
              <input
                className={fieldClass}
                value={form.lastName}
                onChange={(e) =>
                  change("lastName", e.target.value)
                }
                placeholder="Kumar"
              />
            </div>

            <div>
              <label className={labelClass}>Gender *</label>
              <select
                className={fieldClass}
                value={form.gender}
                onChange={(e) =>
                  change("gender", e.target.value as DoctorGender)
                }
              >
                <option value="MALE">Male</option>
                <option value="FEMALE">Female</option>
                <option value="OTHER">Other</option>
              </select>
            </div>

            <div>
              <label className={labelClass}>Date of Birth</label>
              <input
                type="date"
                className={fieldClass}
                value={form.dateOfBirth}
                onChange={(e) =>
                  change("dateOfBirth", e.target.value)
                }
              />
            </div>

            <div>
              <label className={labelClass}>Joining Date</label>
              <input
                type="date"
                className={fieldClass}
                value={form.joiningDate}
                onChange={(e) =>
                  change("joiningDate", e.target.value)
                }
              />
            </div>

            <div>
              <label className={labelClass}>Status</label>
              <select
                className={fieldClass}
                value={form.status}
                onChange={(e) =>
                  change("status", e.target.value as DoctorStatus)
                }
              >
                <option value="ACTIVE">Active</option>
                <option value="INACTIVE">Inactive</option>
                <option value="ON_LEAVE">On Leave</option>
              </select>
            </div>
          </section>
        )}

        {/* STEP 2: PROFESSIONAL INFORMATION */}

        {currentStep === 1 && (
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className={labelClass}>Department *</label>

              <select
                className={fieldClass}
                value={form.departmentId}
                onChange={(e) =>
                  change("departmentId", e.target.value)
                }
                disabled={departmentsLoading}
              >
                <option value="">
                  {departmentsLoading
                    ? "Loading departments..."
                    : "Select Department"}
                </option>

                {departments.map((department) => (
                  <option
                    key={department._id}
                    value={department._id}
                  >
                    {department.departmentName} (
                    {department.departmentCode})
                  </option>
                ))}
              </select>

              {departmentsError && (
                <p className="mt-1 text-xs text-rose-600">
                  {departmentsError}
                </p>
              )}
            </div>

            <div>
              <label className={labelClass}>Specialization *</label>

              <select
                className={fieldClass}
                value={form.specialization}
                onChange={(e) =>
                  change("specialization", e.target.value)
                }
              >
                {specializations.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className={labelClass}>
                Experience (Years) *
              </label>

              <input
                type="number"
                min="0"
                step="1"
                className={fieldClass}
                value={form.experienceYears}
                onChange={(e) =>
                  change(
                    "experienceYears",
                    e.target.value === ""
                      ? 0
                      : Number(e.target.value)
                  )
                }
              />
            </div>

            <div>
              <label className={labelClass}>
                Consultation Fee (₹) *
              </label>

              <input
                type="number"
                min="0"
                step="0.01"
                className={fieldClass}
                value={form.consultationFee}
                onChange={(e) =>
                  change(
                    "consultationFee",
                    e.target.value === ""
                      ? 0
                      : Number(e.target.value)
                  )
                }
              />
            </div>

            <div className="sm:col-span-2 lg:col-span-3">
              <label className={labelClass}>Qualifications *</label>

              <div className="space-y-2">
                {form.qualification.map((qualification, index) => (
                  <div key={index} className="flex gap-2">
                    <input
                      className={fieldClass}
                      value={qualification}
                      onChange={(e) =>
                        changeQualification(index, e.target.value)
                      }
                      placeholder="e.g. MBBS, MD, DM"
                    />

                    <button
                      type="button"
                      onClick={() => removeQualification(index)}
                      disabled={form.qualification.length === 1}
                      className="rounded-xl border border-rose-200 px-3 text-sm font-semibold text-rose-600 disabled:opacity-40"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                ))}

                <button
                  type="button"
                  onClick={addQualification}
                  className="inline-flex items-center gap-1 text-sm font-semibold text-emerald-700"
                >
                  <Plus size={16} />
                  Add Qualification
                </button>
              </div>
            </div>
          </section>
        )}

        {/* STEP 3: CONTACT INFORMATION */}

        {currentStep === 2 && (
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className={labelClass}>Email *</label>
              <input
                type="email"
                className={fieldClass}
                value={form.email}
                onChange={(e) =>
                  change("email", e.target.value)
                }
                placeholder="doctor@hospital.com"
              />
            </div>

            <div>
              <label className={labelClass}>Phone *</label>
              <input
                type="tel"
                className={fieldClass}
                value={form.phone}
                onChange={(e) =>
                  change("phone", e.target.value)
                }
                placeholder="9876543210"
              />
            </div>

            <div>
              <label className={labelClass}>Alternate Phone</label>
              <input
                type="tel"
                className={fieldClass}
                value={form.alternatePhone}
                onChange={(e) =>
                  change("alternatePhone", e.target.value)
                }
                placeholder="9876501234"
              />
            </div>

            <div className="sm:col-span-2 lg:col-span-3">
              <label className={labelClass}>Address</label>
              <input
                className={fieldClass}
                value={form.address}
                onChange={(e) =>
                  change("address", e.target.value)
                }
                placeholder="Street, area..."
              />
            </div>

            <div>
              <label className={labelClass}>City</label>
              <input
                className={fieldClass}
                value={form.city}
                onChange={(e) =>
                  change("city", e.target.value)
                }
                placeholder="Chennai"
              />
            </div>

            <div>
              <label className={labelClass}>State</label>
              <input
                className={fieldClass}
                value={form.state}
                onChange={(e) =>
                  change("state", e.target.value)
                }
                placeholder="Tamil Nadu"
              />
            </div>

            <div>
              <label className={labelClass}>Pincode</label>
              <input
                className={fieldClass}
                value={form.pincode}
                onChange={(e) =>
                  change(
                    "pincode",
                    e.target.value.replace(/\D/g, "").slice(0, 6)
                  )
                }
                placeholder="600002"
                maxLength={6}
              />
            </div>
          </section>
        )}

        {/* STEP 4: DOCUMENTS AND PROFILE */}

        {currentStep === 3 && (
          <section className="space-y-6">
            {/* Profile Image */}

            <div>
              <h4 className="mb-3 text-sm font-semibold text-slate-900">
                Doctor Profile Image
              </h4>

              <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 p-6 text-center transition hover:border-emerald-500 hover:bg-emerald-50/50">
                <ImageIcon
                  className="mb-2 text-emerald-600"
                  size={30}
                />

                <span className="text-sm font-semibold text-slate-800">
                  {profileImage
                    ? profileImage.name
                    : "Choose Profile Image"}
                </span>

                <span className="mt-1 text-xs text-slate-500">
                  JPG, PNG or WEBP · Maximum 5 MB
                </span>

                <input
                  type="file"
                  accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0] || null;

                    if (
                      file &&
                      ![
                        "image/jpeg",
                        "image/png",
                        "image/webp",
                      ].includes(file.type)
                    ) {
                      setError("Only JPG, PNG and WEBP images are allowed.");
                      e.target.value = "";
                      return;
                    }

                    if (file && file.size > 5 * 1024 * 1024) {
                      setError(
                        "Profile image must be less than 5 MB."
                      );
                      e.target.value = "";
                      return;
                    }

                    setError("");
                    setProfileImage(file);
                    e.target.value = "";
                  }}
                />
              </label>

              {initialData?.profileImage && !profileImage && (
                <p className="mt-2 text-xs text-slate-500">
                  Existing profile image is saved. Upload a new
                  image to replace it.
                </p>
              )}

              {profileImage && (
                <button
                  type="button"
                  onClick={() => setProfileImage(null)}
                  className="mt-2 text-xs font-semibold text-rose-600"
                >
                  Remove selected image
                </button>
              )}
            </div>

            {/* Existing Certificates */}

            {initialData?.certificates &&
              initialData.certificates.length > 0 && (
                <div>
                  <h4 className="mb-3 text-sm font-semibold text-slate-900">
                    Existing Certificates
                  </h4>

                  <div className="space-y-2">
                    {initialData.certificates.map((certificate) => (
                      <div
                        key={certificate._id}
                        className="flex items-center gap-3 rounded-xl border border-slate-200 p-3"
                      >
                        <FileText
                          className="shrink-0 text-emerald-600"
                          size={20}
                        />

                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-slate-800">
                            {certificate.certificateName}
                          </p>

                          <p className="text-xs text-slate-500">
                            {certificate.certificateType}
                          </p>
                        </div>

                        <span className="text-xs text-emerald-700">
                          Saved
                        </span>
                      </div>
                    ))}
                  </div>

                  <p className="mt-2 text-xs text-slate-500">
                    Existing certificates will be retained when you save.
                  </p>
                </div>
              )}

            {/* New Certificates */}

            <div>
              <div className="mb-3 flex items-center justify-between gap-3">
                <div>
                  <h4 className="text-sm font-semibold text-slate-900">
                    Upload Certificates
                  </h4>

                  <p className="text-xs text-slate-500">
                    Upload multiple medical certificates.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={addCertificate}
                  className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                >
                  <Plus size={15} />
                  Add Certificate
                </button>
              </div>

              {certificates.length === 0 && (
                <div className="rounded-xl border border-dashed border-slate-300 p-6 text-center">
                  <Upload
                    className="mx-auto mb-2 text-slate-400"
                    size={26}
                  />

                  <p className="text-sm text-slate-600">
                    No new certificates selected.
                  </p>

                  <p className="mt-1 text-xs text-slate-400">
                    Click Add Certificate to upload documents.
                  </p>
                </div>
              )}

              <div className="space-y-4">
                {certificates.map((certificate, index) => (
                  <div
                    key={certificate.id}
                    className="rounded-xl border border-slate-200 bg-slate-50 p-4"
                  >
                    <div className="mb-3 flex items-center justify-between">
                      <h5 className="text-sm font-semibold text-slate-800">
                        Certificate {index + 1}
                      </h5>

                      <button
                        type="button"
                        onClick={() =>
                          removeCertificate(certificate.id)
                        }
                        className="rounded-lg p-2 text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label className={labelClass}>
                          Certificate Name *
                        </label>

                        <input
                          className={fieldClass}
                          value={certificate.certificateName}
                          onChange={(e) =>
                            updateCertificate(
                              certificate.id,
                              "certificateName",
                              e.target.value
                            )
                          }
                          placeholder="MBBS Certificate"
                        />
                      </div>

                      <div>
                        <label className={labelClass}>
                          Certificate Type *
                        </label>

                        <select
                          className={fieldClass}
                          value={certificate.certificateType}
                          onChange={(e) =>
                            updateCertificate(
                              certificate.id,
                              "certificateType",
                              e.target.value
                            )
                          }
                        >
                          {certificateTypes.map((type) => (
                            <option
                              key={type.value}
                              value={type.value}
                            >
                              {type.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="sm:col-span-2">
                        <label className={labelClass}>
                          Certificate File *
                        </label>

                        <input
                          type="file"
                          accept=".pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/jpeg,image/png,image/webp"
                          className={fieldClass}
                          onChange={(e) => {
                            const file = e.target.files?.[0] || null;

                            if (
                              file &&
                              ![
                                "application/pdf",
                                "image/jpeg",
                                "image/png",
                                "image/webp",
                              ].includes(file.type)
                            ) {
                              setError(
                                "Only PDF, JPG, PNG and WEBP files are allowed."
                              );
                              e.target.value = "";
                              return;
                            }

                            if (
                              file &&
                              file.size > 10 * 1024 * 1024
                            ) {
                              setError(
                                "Each certificate must be less than 10 MB."
                              );
                              e.target.value = "";
                              return;
                            }

                            setError("");

                            updateCertificate(
                              certificate.id,
                              "file",
                              file
                            );

                            e.target.value = "";
                          }}
                        />

                        {certificate.file && (
                          <p className="mt-2 text-xs text-emerald-700">
                            Selected: {certificate.file.name}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Summary */}

            <div className="rounded-xl border border-emerald-100 bg-emerald-50 p-4">
              <h4 className="mb-2 text-sm font-semibold text-emerald-900">
                Document Summary
              </h4>

              <div className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <p className="text-xs text-emerald-700">
                    Profile Image
                  </p>

                  <p className="font-semibold text-emerald-900">
                    {profileImage ? "Selected" : "Not changed"}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-emerald-700">
                    New Certificates
                  </p>

                  <p className="font-semibold text-emerald-900">
                    {certificates.length}
                  </p>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* FOOTER BUTTONS */}

        <div className="mt-8 flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
          <button
            type="button"
            onClick={
              currentStep === 0 ? onCancel : handlePrevious
            }
            disabled={submitting}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
          >
            <ChevronLeft size={17} />
            {currentStep === 0 ? "Cancel" : "Previous"}
          </button>

          {currentStep < steps.length - 1 ? (
            <button
              type="button"
              onClick={handleNext}
              disabled={submitting}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-50"
            >
              Next
              <ChevronRight size={17} />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleFinalSave}
              disabled={submitting}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Check size={17} />

              {submitting
                ? "Saving..."
                : initialData
                  ? "Final Save / Update Doctor"
                  : "Final Save / Create Doctor"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
