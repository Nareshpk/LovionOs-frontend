import PatientQueueForm from "@/components/hospital/patient-queue-form";

export default function CreatePatientQueuePage() {
  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <p className="text-sm font-medium text-emerald-700">Clinical Management / Patient Queue</p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">Add Patient to Queue</h1>
        <p className="mt-1 text-sm text-slate-500">Register a patient for the OPD consultation queue.</p>
      </div>
      <PatientQueueForm />
    </div>
  );
}
