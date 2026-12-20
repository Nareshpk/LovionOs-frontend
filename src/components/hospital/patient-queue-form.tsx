"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  createQueueEntry,
  getQueueEntry,
  getQueueLookups,
  personId,
  personName,
  updateQueueEntry,
  type PatientQueueInput,
  type QueuePerson,
  type QueuePriority,
  type QueueVisitType,
} from "@/lib/hospital-patient-queue-api";

type Props = { queueId?: string };

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 disabled:bg-slate-100";
const labelClass = "mb-1.5 block text-sm font-medium text-slate-700";

const today = () => {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
};

export default function PatientQueueForm({ queueId }: Props) {
  const router = useRouter();
  const isEdit = Boolean(queueId);

  const [patients, setPatients] = useState<QueuePerson[]>([]);
  const [doctors, setDoctors] = useState<QueuePerson[]>([]);
  const [form, setForm] = useState<PatientQueueInput>({
    patientId: "",
    doctorId: "",
    departmentName: "",
    visitType: "WALK_IN",
    priority: "NORMAL",
    chiefComplaint: "",
    notes: "",
    queueDate: today(),
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        setLoading(true);
        const lookups = await getQueueLookups();
        if (!active) return;
        setPatients(lookups.patients);
        setDoctors(lookups.doctors);

        if (queueId) {
          const queue = await getQueueEntry(queueId);
          if (!active) return;
          const patient = queue.patientId as any;
          const doctor = queue.doctorId as any;
          setForm({
            patientId: personId(patient),
            doctorId: personId(doctor),
            departmentName: queue.departmentName || "",
            visitType: queue.visitType || "WALK_IN",
            priority: queue.priority || "NORMAL",
            chiefComplaint: queue.chiefComplaint || "",
            notes: queue.notes || "",
            queueDate: queue.queueDate ? new Date(queue.queueDate).toISOString().slice(0, 10) : today(),
          });
        }
      } catch (e) {
        if (active) setError(e instanceof Error ? e.message : "Unable to load form data.");
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => { active = false; };
  }, [queueId]);

  const setField = (key: keyof PatientQueueInput, value: string) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (!form.patientId || !form.departmentName.trim()) {
      setError("Please select a patient and enter the department.");
      return;
    }

    try {
      setSaving(true);
      const payload: PatientQueueInput = {
        ...form,
        doctorId: form.doctorId || null,
        departmentName: form.departmentName.trim(),
        queueDate: form.queueDate ? new Date(`${form.queueDate}T00:00:00`).toISOString() : undefined,
      };

      if (queueId) await updateQueueEntry(queueId, payload);
      else await createQueueEntry(payload);

      router.replace("/dashboard/hospital/opd/queue");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to save queue entry.");
      setSaving(false);
    }
  }

  if (loading) {
    return <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">Loading queue form...</div>;
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-5">
          <h2 className="text-base font-semibold text-slate-900">Patient & Doctor Details</h2>
          <p className="mt-1 text-sm text-slate-500">Select the registered patient and assign a doctor.</p>
        </div>
        <div className="grid gap-5 md:grid-cols-2">
          <div>
            <label className={labelClass}>Patient <span className="text-rose-500">*</span></label>
            <select className={inputClass} value={form.patientId} onChange={(e) => setField("patientId", e.target.value)} required>
              <option value="">Select patient</option>
              {patients.map((patient) => (
                <option key={patient._id} value={patient._id}>
                  {personName(patient)}{patient.uhid ? ` (${patient.uhid})` : ""}
                </option>
              ))}
            </select>
            {patients.length === 0 && <p className="mt-1 text-xs text-amber-600">No patients found. Register a patient first.</p>}
          </div>
          <div>
            <label className={labelClass}>Doctor</label>
            <select className={inputClass} value={form.doctorId || ""} onChange={(e) => setField("doctorId", e.target.value)}>
              <option value="">Unassigned</option>
              {doctors.map((doctor) => (
                <option key={doctor._id} value={doctor._id}>
                  {personName(doctor)}{doctor.specialization ? ` — ${doctor.specialization}` : ""}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelClass}>Department <span className="text-rose-500">*</span></label>
            <input className={inputClass} value={form.departmentName} onChange={(e) => setField("departmentName", e.target.value)} placeholder="e.g. General Medicine" required />
          </div>
          <div>
            <label className={labelClass}>Queue Date</label>
            <input type="date" className={inputClass} value={form.queueDate || today()} onChange={(e) => setField("queueDate", e.target.value)} />
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-5">
          <h2 className="text-base font-semibold text-slate-900">Visit Information</h2>
          <p className="mt-1 text-sm text-slate-500">Set visit type, priority and chief complaint.</p>
        </div>
        <div className="grid gap-5 md:grid-cols-2">
          <div>
            <label className={labelClass}>Visit Type</label>
            <select className={inputClass} value={form.visitType} onChange={(e) => setField("visitType", e.target.value as QueueVisitType)}>
              <option value="WALK_IN">Walk-in</option>
              <option value="APPOINTMENT">Appointment</option>
            </select>
          </div>
          <div>
            <label className={labelClass}>Priority</label>
            <select className={inputClass} value={form.priority} onChange={(e) => setField("priority", e.target.value as QueuePriority)}>
              <option value="NORMAL">Normal</option>
              <option value="URGENT">Urgent</option>
              <option value="EMERGENCY">Emergency</option>
            </select>
          </div>
          <div className="md:col-span-2">
            <label className={labelClass}>Chief Complaint</label>
            <input className={inputClass} value={form.chiefComplaint || ""} onChange={(e) => setField("chiefComplaint", e.target.value)} placeholder="Patient's primary complaint" />
          </div>
          <div className="md:col-span-2">
            <label className={labelClass}>Notes</label>
            <textarea rows={3} className={inputClass} value={form.notes || ""} onChange={(e) => setField("notes", e.target.value)} placeholder="Additional notes..." />
          </div>
        </div>
      </section>

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <button type="button" onClick={() => router.back()} className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50">
          Cancel
        </button>
        <button type="submit" disabled={saving} className="rounded-xl bg-emerald-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60">
          {saving ? "Saving..." : isEdit ? "Update Queue Entry" : "Add to Queue"}
        </button>
      </div>
    </form>
  );
}
