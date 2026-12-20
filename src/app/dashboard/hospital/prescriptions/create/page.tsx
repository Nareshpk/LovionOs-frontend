"use client";

import Link from "next/link";
import PrescriptionForm from "@/components/hospital/prescriptionForm";

export default function CreatePrescriptionPage() {
  return (
    <main className="space-y-5 p-4 md:p-6">
      <div>
        <Link href="/dashboard/hospital/prescriptions" className="text-sm font-medium text-emerald-700 hover:underline">← Back to prescriptions</Link>
        <h1 className="mt-3 text-2xl font-bold text-slate-900">Create prescription</h1>
        <p className="mt-1 text-sm text-slate-500">Prepare a prescription linked to an OPD consultation.</p>
      </div>
      <PrescriptionForm mode="create" />
    </main>
  );
}
