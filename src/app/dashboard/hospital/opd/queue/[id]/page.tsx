"use client";

import PatientQueueForm from "@/components/hospital/patient-queue-form";
import Link from "next/link";
import { useParams } from "next/navigation";

export default function EditPatientQueuePage() {
  const params = useParams<{ id: string }>();
  const id = params.id;

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-emerald-700">Clinical Management / Patient Queue</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">Queue Details</h1>
          <p className="mt-1 text-sm text-slate-500">View and update patient queue information.</p>
        </div>
        <Link href="/dashboard/hospital/opd/queue" className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-white">Back to Queue</Link>
      </div>
      <PatientQueueForm queueId={id} />
    </div>
  );
}
