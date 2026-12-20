"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import ConsultationForm from "@/components/hospital/consultationForm";
import { createConsultation, ConsultationPayload } from "@/lib/hospital-consultation-api";

export default function CreateConsultationPage() {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (payload: ConsultationPayload) => {
    setSubmitting(true);
    setError("");
    try {
      const created = await createConsultation(payload);
      router.push(`/dashboard/hospital/consultations/${created._id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to create consultation");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50/70 p-4 md:p-6 lg:p-8">
      <div className="mx-auto max-w-5xl space-y-5">
        <div>
          <Link href="/dashboard/hospital/consultations" className="text-sm font-medium text-emerald-700 hover:underline">← Back to consultations</Link>
          <h1 className="mt-3 text-2xl font-bold text-slate-900">New OPD Consultation</h1>
          <p className="mt-1 text-sm text-slate-500">Record patient vitals, clinical assessment and treatment plan.</p>
        </div>
        {error && <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>}
        <ConsultationForm onSubmit={handleSubmit} onCancel={() => router.back()} submitting={submitting} />
      </div>
    </div>
  );
}
