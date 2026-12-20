"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import ConsultationForm from "@/components/hospital/consultationForm";
import {
  ConsultationRecord,
  ConsultationPayload,
  getConsultationById,
  updateConsultation,
} from "@/lib/hospital-consultation-api";

function name(value: any) {
  if (!value) return "—";
  return value.name || [value.firstName, value.lastName].filter(Boolean).join(" ") || value.uhid || "—";
}

export default function ConsultationDetailsPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const id = params.id;
  const [record, setRecord] = useState<ConsultationRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setRecord(await getConsultationById(id));
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to load consultation");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { void load(); }, [load]);

  const handleUpdate = async (payload: ConsultationPayload) => {
    setSubmitting(true);
    setError("");
    try {
      await updateConsultation(id, {
        vitals: payload.vitals,
        chiefComplaint: payload.chiefComplaint,
        symptoms: payload.symptoms,
        clinicalExamination: payload.clinicalExamination,
        diagnosis: payload.diagnosis,
        doctorNotes: payload.doctorNotes,
        treatmentPlan: payload.treatmentPlan,
        followUpDate: payload.followUpDate,
        status: payload.status,
      });
      setEditing(false);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to update consultation");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <div className="p-8 text-sm text-slate-500">Loading consultation...</div>;
  if (!record) return <div className="p-8"><p className="text-rose-600">{error || "Consultation not found"}</p><Link className="mt-3 inline-block text-emerald-700" href="/dashboard/hospital/consultations">Back</Link></div>;

  const vitals = record.vitals || {};
  return (
    <div className="min-h-screen bg-slate-50/70 p-4 md:p-6 lg:p-8">
      <div className="mx-auto max-w-5xl space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <Link href="/dashboard/hospital/consultations" className="text-sm font-medium text-emerald-700 hover:underline">← Back to consultations</Link>
            <h1 className="mt-3 text-2xl font-bold text-slate-900">Consultation Details</h1>
            <p className="mt-1 text-sm text-slate-500">Review and update clinical information.</p>
          </div>
          <button onClick={() => setEditing((value) => !value)} className="rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700">{editing ? "Cancel edit" : "Edit consultation"}</button>
        </div>
        {error && <div className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>}
        {editing ? (
          <ConsultationForm
            initialData={{
              appointmentId: typeof record.appointmentId === "object" ? record.appointmentId?._id : record.appointmentId,
              patientId: typeof record.patientId === "object" ? record.patientId?._id : record.patientId,
              doctorId: typeof record.doctorId === "object" ? record.doctorId?._id : record.doctorId,
              departmentId: typeof record.departmentId === "object" ? record.departmentId?._id : record.departmentId,
              consultationDate: record.consultationDate,
              vitals: record.vitals,
              chiefComplaint: record.chiefComplaint,
              symptoms: record.symptoms,
              clinicalExamination: record.clinicalExamination,
              diagnosis: record.diagnosis,
              doctorNotes: record.doctorNotes,
              treatmentPlan: record.treatmentPlan,
              followUpDate: record.followUpDate,
              status: record.status,
            }}
            onSubmit={handleUpdate}
            onCancel={() => setEditing(false)}
            submitting={submitting}
            submitLabel="Update consultation"
          />
        ) : (
          <>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {[
                ["Patient", name(record.patientId)],
                ["Doctor", name(record.doctorId)],
                ["Department", name(record.departmentId)],
              ].map(([label, value]) => <div key={label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><p className="text-xs text-slate-500">{label}</p><p className="mt-1 font-semibold text-slate-900">{value}</p></div>)}
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="font-semibold text-slate-900">Vital Signs</h2><span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">{record.status}</span></div>
              <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
                {[
                  ["Blood pressure", `${vitals.bloodPressureSystolic ?? "—"}/${vitals.bloodPressureDiastolic ?? "—"} mmHg`],
                  ["Pulse", `${vitals.pulse ?? "—"} bpm`],
                  ["Temperature", `${vitals.temperature ?? "—"}°${vitals.temperatureUnit || "C"}`],
                  ["SpO₂", `${vitals.spo2 ?? "—"}%`],
                  ["Respiratory rate", `${vitals.respiratoryRate ?? "—"}/min`],
                  ["Height", `${vitals.height ?? "—"} cm`],
                  ["Weight", `${vitals.weight ?? "—"} kg`],
                  ["BMI", `${vitals.bmi ?? "—"}`],
                ].map(([label, value]) => <div key={label}><p className="text-xs text-slate-500">{label}</p><p className="mt-1 font-semibold text-slate-800">{value}</p></div>)}
              </div>
            </div>
            {[
              ["Chief Complaint", record.chiefComplaint],
              ["Symptoms", record.symptoms?.join(", ") || "—"],
              ["Clinical Examination", record.clinicalExamination || "—"],
              ["Diagnosis", record.diagnosis?.join(", ") || "—"],
              ["Doctor Notes", record.doctorNotes || "—"],
              ["Treatment Plan", record.treatmentPlan || "—"],
              ["Follow-up Date", record.followUpDate ? new Date(record.followUpDate).toLocaleDateString() : "—"],
            ].map(([label, value]) => <div key={label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><h2 className="text-sm font-semibold text-slate-700">{label}</h2><p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-600">{value}</p></div>)}
          </>
        )}
      </div>
    </div>
  );
}
