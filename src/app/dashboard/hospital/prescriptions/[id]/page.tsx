
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";

import {
  getPrescription,
  Prescription,
} from "@/lib/hospital-prescription-api";

// =====================================================
// TYPES
// =====================================================

type PopulatedPerson = {
  _id?: string;
  firstName?: string;
  lastName?: string;
  name?: string;
  uhid?: string;
  doctorCode?: string;
  phone?: string;
  email?: string;
  gender?: string;
  specialization?: string;
  qualification?: string[];
};

type PopulatedConsultation = {
  _id?: string;
  consultationDate?: string;
  chiefComplaint?: string;
  diagnosis?: string[];
  status?: string;
};

type PrescriptionDetails = Omit<
  Prescription,
  "patientId" | "doctorId" | "consultationId"
> & {
  patientId?: PopulatedPerson | string;
  doctorId?: PopulatedPerson | string;
  consultationId?: PopulatedConsultation | string;
};

// =====================================================
// HELPERS
// =====================================================

const statusClass: Record<string, string> = {
  DRAFT: "bg-slate-100 text-slate-700",
  ACTIVE: "bg-emerald-50 text-emerald-700",
  COMPLETED: "bg-blue-50 text-blue-700",
  CANCELLED: "bg-rose-50 text-rose-700",
};

const getFullName = (person?: PopulatedPerson | string) => {
  if (!person || typeof person === "string") return "—";

  return (
    [person.firstName, person.lastName]
      .filter(Boolean)
      .join(" ") ||
    person.name ||
    "—"
  );
};

const getDoctorName = (doctor?: PopulatedPerson | string) => {
  const name = getFullName(doctor);

  if (name === "—") return name;

  return name.toLowerCase().startsWith("dr.")
    ? name
    : `Dr. ${name}`;
};

const formatDate = (date?: string) => {
  if (!date) return "—";

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) return "—";

  return parsed.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
};

const formatDateTime = (date?: string) => {
  if (!date) return "—";

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) return "—";

  return parsed.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

// =====================================================
// REUSABLE COMPONENTS
// =====================================================

function DetailItem({
  label,
  value,
}: {
  label: string;
  value?: string | number | null;
}) {
  return (
    <div>
      <p className="text-xs font-medium text-slate-500">
        {label}
      </p>

      <p className="mt-1 break-words text-sm font-semibold text-slate-800">
        {value || "—"}
      </p>
    </div>
  );
}

function Section({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="mb-5">
        <h2 className="text-base font-bold text-slate-900">
          {title}
        </h2>

        {description && (
          <p className="mt-1 text-sm text-slate-500">
            {description}
          </p>
        )}
      </div>

      {children}
    </section>
  );
}

// =====================================================
// MAIN PAGE
// =====================================================

export default function PrescriptionDetailsPage() {
  const params = useParams();
  const router = useRouter();

  const id = params.id as string;

  const [prescription, setPrescription] =
    useState<PrescriptionDetails | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // ===================================================
  // LOAD PRESCRIPTION
  // ===================================================

  const loadPrescription = useCallback(async () => {
    if (!id) return;

    try {
      setLoading(true);
      setError("");

      const result = await getPrescription(id);

      if (!result?.data) {
        throw new Error("Prescription not found");
      }

      setPrescription(result.data as PrescriptionDetails);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load prescription"
      );
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadPrescription();
  }, [loadPrescription]);

  // ===================================================
  // PRINT
  // ===================================================

  const handlePrint = () => {
    window.print();
  };

  // ===================================================
  // LOADING
  // ===================================================

  if (loading) {
    return (
      <main className="flex min-h-[60vh] items-center justify-center">
        <div className="text-center">
          <div className="mx-auto h-9 w-9 animate-spin rounded-full border-4 border-emerald-100 border-t-emerald-600" />

          <p className="mt-3 text-sm text-slate-500">
            Loading prescription...
          </p>
        </div>
      </main>
    );
  }

  // ===================================================
  // ERROR
  // ===================================================

  if (error || !prescription) {
    return (
      <main className="p-6">
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6">
          <h2 className="font-semibold text-rose-800">
            Unable to load prescription
          </h2>

          <p className="mt-2 text-sm text-rose-600">
            {error || "Prescription not found"}
          </p>

          <button
            onClick={() =>
              router.push("/dashboard/hospital/prescriptions")
            }
            className="mt-4 rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white"
          >
            Back to Prescriptions
          </button>
        </div>
      </main>
    );
  }

  // ===================================================
  // DATA
  // ===================================================

  const patient = prescription.patientId;
  const doctor = prescription.doctorId;
  const consultation = prescription.consultationId;

  const patientName = getFullName(patient);
  const doctorName = getDoctorName(doctor);

  const patientData =
    typeof patient === "object" ? patient : undefined;

  const doctorData =
    typeof doctor === "object" ? doctor : undefined;

  const consultationData =
    typeof consultation === "object"
      ? consultation
      : undefined;

  const medicines = prescription.medicines || [];

  const canEdit =
    prescription.status !== "COMPLETED" &&
    prescription.status !== "CANCELLED";

  // ===================================================
  // RENDER
  // ===================================================

  return (
    <main className="space-y-6 p-4 md:p-6">

      {/* ===============================================
          HEADER - HIDE WHEN PRINTING
      =============================================== */}

      <div className="print:hidden">
        <div className="mb-4">
          <Link
            href="/dashboard/hospital/prescriptions"
            className="text-sm font-medium text-slate-500 hover:text-emerald-700"
          >
            ← Back to Prescriptions
          </Link>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-emerald-700">
              Hospital / Clinical Management
            </p>

            <h1 className="mt-1 text-2xl font-bold text-slate-900">
              Prescription Details
            </h1>

            <p className="mt-1 text-sm text-slate-500">
              {prescription.prescriptionNumber}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50"
            >
              Print Prescription
            </button>

            {canEdit && (
              <Link
                href={`/dashboard/hospital/prescriptions/${id}?edit=true`}
                className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700"
              >
                Edit Prescription
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* ===============================================
          PRINTABLE CONTENT
      =============================================== */}

      <div id="prescription-print" className="space-y-5">

        {/* PRESCRIPTION HEADER */}

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm print:rounded-none print:border-b-2 print:border-x-0 print:border-t-0 print:shadow-none">

          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-emerald-700">
                PharmaOS
              </p>

              <h2 className="mt-2 text-2xl font-bold text-slate-900">
                Medical Prescription
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Hospital Clinical Management
              </p>
            </div>

            <div className="text-left sm:text-right">
              <span
                className={`inline-flex rounded-full px-3 py-1 text-xs font-bold ${statusClass[prescription.status] ||
                  statusClass.DRAFT
                  }`}
              >
                {prescription.status}
              </span>

              <p className="mt-3 text-xs text-slate-500">
                Prescription Number
              </p>

              <p className="mt-1 text-sm font-bold text-slate-900">
                {prescription.prescriptionNumber}
              </p>

              <p className="mt-2 text-xs text-slate-500">
                Date: {formatDate(prescription.prescriptionDate)}
              </p>
            </div>
          </div>

        </section>

        {/* PATIENT DETAILS */}

        <Section
          title="Patient Information"
          description="Registered patient details"
        >
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">

            <DetailItem
              label="Patient Name"
              value={patientName}
            />

            <DetailItem
              label="UHID"
              value={patientData?.uhid}
            />

            <DetailItem
              label="Gender"
              value={patientData?.gender}
            />

            <DetailItem
              label="Phone Number"
              value={patientData?.phone}
            />

            <DetailItem
              label="Email"
              value={patientData?.email}
            />

          </div>
        </Section>

        {/* DOCTOR DETAILS */}

        <Section
          title="Doctor Information"
          description="Consulting doctor details"
        >
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">

            <DetailItem
              label="Doctor Name"
              value={doctorName}
            />

            <DetailItem
              label="Doctor Code"
              value={doctorData?.doctorCode}
            />

            <DetailItem
              label="Specialization"
              value={doctorData?.specialization}
            />

            <DetailItem
              label="Phone Number"
              value={doctorData?.phone}
            />

            <DetailItem
              label="Qualification"
              value={doctorData?.qualification?.join(", ")}
            />

          </div>
        </Section>

        {/* CONSULTATION DETAILS */}

        <Section
          title="Consultation Information"
          description="Related clinical consultation"
        >
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">

            <DetailItem
              label="Consultation Date"
              value={formatDateTime(
                consultationData?.consultationDate
              )}
            />

            <DetailItem
              label="Consultation Status"
              value={consultationData?.status}
            />

            <DetailItem
              label="Chief Complaint"
              value={consultationData?.chiefComplaint}
            />

          </div>
        </Section>

        {/* DIAGNOSIS */}

        <Section
          title="Diagnosis"
          description="Doctor's clinical diagnosis"
        >
          {prescription.diagnosis?.length ? (
            <div className="flex flex-wrap gap-2">
              {prescription.diagnosis.map(
                (item, index) => (
                  <span
                    key={index}
                    className="rounded-lg bg-emerald-50 px-3 py-2 text-sm font-semibold text-emerald-800"
                  >
                    {item}
                  </span>
                )
              )}
            </div>
          ) : (
            <p className="text-sm text-slate-500">
              No diagnosis available.
            </p>
          )}
        </Section>

        {/* MEDICINES */}

        <Section
          title="Prescribed Medicines"
          description={`${medicines.length} medicine(s) prescribed`}
        >
          {medicines.length === 0 ? (
            <p className="text-sm text-slate-500">
              No medicines prescribed.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[650px] text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500 print:bg-slate-100">
                  <tr>
                    <th className="px-3 py-3">Medicine</th>
                    <th className="px-3 py-3">Dosage</th>
                    <th className="px-3 py-3">Frequency</th>
                    <th className="px-3 py-3">Duration</th>
                    <th className="px-3 py-3">Quantity</th>
                    <th className="px-3 py-3">Food Timing</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {medicines.map((medicine, index) => (
                    <tr key={medicine._id || index}>
                      <td className="px-3 py-4">
                        <p className="font-semibold text-slate-900">
                          {medicine.medicineName}
                        </p>

                        {medicine.genericName && (
                          <p className="mt-1 text-xs text-slate-500">
                            {medicine.genericName}
                          </p>
                        )}

                        {medicine.strength && (
                          <p className="mt-1 text-xs text-slate-500">
                            {medicine.strength}
                          </p>
                        )}
                      </td>

                      <td className="px-3 py-4">
                        {medicine.dosage}
                      </td>

                      <td className="px-3 py-4">
                        {medicine.frequency}
                      </td>

                      <td className="px-3 py-4">
                        {medicine.durationDays} day(s)
                      </td>

                      <td className="px-3 py-4">
                        {medicine.quantity}
                      </td>

                      <td className="px-3 py-4">
                        {medicine.foodTiming?.replaceAll("_", " ")}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* MEDICINE INSTRUCTIONS */}

          {medicines.some((item) => item.instructions) && (
            <div className="mt-5 space-y-3">
              <h3 className="text-sm font-semibold text-slate-800">
                Medicine Instructions
              </h3>

              {medicines.map((medicine, index) =>
                medicine.instructions ? (
                  <div
                    key={medicine._id || index}
                    className="rounded-xl bg-slate-50 p-3"
                  >
                    <p className="text-xs font-semibold text-slate-700">
                      {medicine.medicineName}
                    </p>

                    <p className="mt-1 text-sm text-slate-600">
                      {medicine.instructions}
                    </p>
                  </div>
                ) : null
              )}
            </div>
          )}
        </Section>

        {/* GENERAL INSTRUCTIONS */}

        {prescription.generalInstructions && (
          <Section
            title="General Instructions"
            description="Additional medical advice"
          >
            <p className="whitespace-pre-wrap text-sm leading-7 text-slate-700">
              {prescription.generalInstructions}
            </p>
          </Section>
        )}

        {/* FOLLOW UP */}

        <Section
          title="Follow-up Information"
          description="Next consultation details"
        >
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <DetailItem
              label="Follow-up Date"
              value={formatDate(prescription.followUpDate)}
            />

            <DetailItem
              label="Prescription Created"
              value={formatDateTime(prescription.createdAt)}
            />
          </div>
        </Section>

        {/* SIGNATURE */}

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm print:rounded-none print:border print:shadow-none">
          <div className="flex flex-wrap justify-between gap-8 pt-8">

            <div>
              <p className="text-sm font-semibold text-slate-800">
                Patient Signature
              </p>

              <div className="mt-12 w-48 border-t border-slate-400" />
            </div>

            <div>
              <p className="text-sm font-semibold text-slate-800">
                Doctor Signature
              </p>

              <div className="mt-12 w-48 border-t border-slate-400" />

              <p className="mt-2 text-sm font-semibold text-slate-700">
                {doctorName}
              </p>

              <p className="text-xs text-slate-500">
                {doctorData?.specialization || ""}
              </p>
            </div>

          </div>
        </section>

        {/* PRINT FOOTER */}

        <div className="hidden text-center text-xs text-slate-500 print:block">
          Generated by PharmaOS • Prescription:{" "}
          {prescription.prescriptionNumber}
        </div>

      </div>
    </main>
  );
}
