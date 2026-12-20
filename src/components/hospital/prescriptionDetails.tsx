"use client";

import { Prescription } from "@/lib/hospital-prescription-api";

const foodLabels: Record<string, string> = {
  BEFORE_FOOD: "Before food",
  AFTER_FOOD: "After food",
  WITH_FOOD: "With food",
  ANY_TIME: "Any time",
};

export default function PrescriptionDetails({ prescription }: { prescription: Prescription }) {
  const patient = prescription.patientId;
  const doctor = prescription.doctorId;

  return (
    <div id="prescription-print" className="space-y-5 rounded-2xl bg-white p-6 text-slate-800 shadow-sm print:rounded-none print:shadow-none">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-700">PharmaOS · Prescription</p>
          <h1 className="mt-2 text-2xl font-bold text-slate-900">Medical Prescription</h1>
          <p className="mt-1 text-sm text-slate-500">{prescription.prescriptionNumber}</p>
        </div>
        <div className="text-right text-sm">
          <p><span className="text-slate-500">Date: </span>{new Date(prescription.prescriptionDate).toLocaleDateString()}</p>
          <p className="mt-1"><span className="text-slate-500">Status: </span>{prescription.status}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-xl bg-slate-50 p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Patient</p>
          <p className="mt-2 font-semibold">{patient?.name || patient?.patientName || "Patient"}</p>
          <p className="mt-1 text-sm text-slate-600">{patient?.uhid || ""}</p>
          <p className="text-sm text-slate-600">{patient?.phone || ""}</p>
        </div>
        <div className="rounded-xl bg-slate-50 p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Prescribed by</p>
          <p className="mt-2 font-semibold">{doctor?.name || doctor?.doctorName || "Doctor"}</p>
          <p className="mt-1 text-sm text-slate-600">{doctor?.specialization || ""}</p>
        </div>
      </div>

      {!!prescription.diagnosis?.length && (
        <div>
          <h2 className="mb-2 text-sm font-semibold text-slate-900">Diagnosis</h2>
          <p className="text-sm text-slate-700">{prescription.diagnosis.join(", ")}</p>
        </div>
      )}

      <div>
        <h2 className="mb-3 text-sm font-semibold text-slate-900">Medicines</h2>
        <div className="overflow-x-auto rounded-xl border border-slate-200">
          <table className="w-full min-w-[700px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3">Medicine</th>
                <th className="px-4 py-3">Dosage</th>
                <th className="px-4 py-3">Frequency</th>
                <th className="px-4 py-3">Duration</th>
                <th className="px-4 py-3">Qty</th>
                <th className="px-4 py-3">Food</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {prescription.medicines.map((medicine, index) => (
                <tr key={medicine._id || index}>
                  <td className="px-4 py-3">
                    <p className="font-semibold">{medicine.medicineName}</p>
                    <p className="text-xs text-slate-500">{[medicine.genericName, medicine.strength].filter(Boolean).join(" · ")}</p>
                    {medicine.instructions && <p className="mt-1 text-xs text-slate-500">{medicine.instructions}</p>}
                  </td>
                  <td className="px-4 py-3">{medicine.dosage}</td>
                  <td className="px-4 py-3">{medicine.frequency}</td>
                  <td className="px-4 py-3">{medicine.durationDays} days</td>
                  <td className="px-4 py-3">{medicine.quantity}</td>
                  <td className="px-4 py-3">{foodLabels[medicine.foodTiming] || medicine.foodTiming}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {prescription.generalInstructions && (
        <div>
          <h2 className="mb-2 text-sm font-semibold">General instructions</h2>
          <p className="whitespace-pre-wrap text-sm text-slate-700">{prescription.generalInstructions}</p>
        </div>
      )}
      {prescription.followUpDate && (
        <p className="text-sm"><span className="font-semibold">Follow-up: </span>{new Date(prescription.followUpDate).toLocaleDateString()}</p>
      )}
      <div className="border-t border-slate-200 pt-8 text-right">
        <p className="text-sm font-semibold">Doctor&apos;s Signature</p>
        <p className="mt-8 text-xs text-slate-500">This prescription was generated electronically.</p>
      </div>
    </div>
  );
}
