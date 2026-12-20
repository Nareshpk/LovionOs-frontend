"use client";

import MedicalReportsDashboard from "@/components/medical-reports/medical-reports-dashboard";
import { useParams } from "next/navigation";


export default function PatientMedicalReportsPage() {
  const params = useParams<{ patientId: string }>();
  return <MedicalReportsDashboard patientId={params.patientId} />;
}
