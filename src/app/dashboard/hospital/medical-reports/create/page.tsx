"use client";

import MedicalReportForm from "@/components/medical-reports/medical-report-form";
import { useSearchParams } from "next/navigation";


export default function CreateMedicalReportPage() {
  const searchParams = useSearchParams();
  return <MedicalReportForm patientId={searchParams.get("patientId") || undefined} />;
}
