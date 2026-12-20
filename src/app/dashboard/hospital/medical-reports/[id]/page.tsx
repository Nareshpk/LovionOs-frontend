"use client";

import MedicalReportView from "@/components/medical-reports/medical-report-view";
import { useParams } from "next/navigation";


export default function MedicalReportDetailsPage() {
  const params = useParams<{ id: string }>();
  return <MedicalReportView reportId={params.id} />;
}
