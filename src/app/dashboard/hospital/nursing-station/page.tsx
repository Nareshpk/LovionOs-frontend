"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { nursingApi, NursingDashboard } from "@/lib/nursing-station.api";
import { PageShell, Notice, StatCard, Panel, buttonClass } from "@/components/hospital/nursing-ui";
const shortcuts = [
  ["Patients", "View active IPD patients and assigned beds", "/dashboard/hospital/nursing-station/patients"],
  ["Vital Signs", "Record and review patient observations", "/dashboard/hospital/nursing-station/vitals"],
  ["Medication Administration", "Record prescribed medication doses", "/dashboard/hospital/nursing-station/medication-administration"],
  ["Nursing Notes", "Document assessments and care notes", "/dashboard/hospital/nursing-station/nursing-notes"],
  ["Intake & Output", "Track fluid intake and output", "/dashboard/hospital/nursing-station/intake-output"],
  ["Nursing Tasks", "Assign and complete nursing activities", "/dashboard/hospital/nursing-station/tasks"],
  ["Observations", "Record patient condition observations", "/dashboard/hospital/nursing-station/observations"],
];

export default function NursingStationPage() {
  const [data, setData] = useState<NursingDashboard | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    nursingApi.dashboard().then(setData).catch((e) => setError(e.message)).finally(() => setLoading(false));
  }, []);

  return <PageShell title="Nursing Station" description="Central workspace for inpatient nursing care, patient monitoring and clinical documentation.">
    {error && <Notice tone="error">{error}</Notice>}
    {loading ? <div className="rounded-xl border p-8 text-center text-sm text-slate-500">Loading dashboard...</div> : (
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard label="Active IPD Admissions" value={data?.activeAdmissions ?? 0} hint="Currently admitted patients" />
        <StatCard label="Pending Nursing Tasks" value={data?.pendingTasks ?? 0} hint="Tasks waiting to be completed" />
        <StatCard label="Urgent Tasks" value={data?.urgentTasks ?? 0} hint="Pending or in-progress urgent tasks" />
        <StatCard label="Today's Vital Records" value={data?.todayVitals ?? 0} hint="Vital sign entries recorded today" />
        <StatCard label="Critical Observations" value={data?.criticalObservations ?? 0} hint="Critical observations recorded" />
        <StatCard label="Medication Follow-up" value={data?.dueMedications ?? 0} hint="Held or not-given records" />
      </div>
    )}
    <Panel title="Nursing Workspaces" action={<Link className={buttonClass} href="/dashboard/hospital/nursing-station/patients">View Patients</Link>}>
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {shortcuts.map(([title, desc, href]) => <Link key={href} href={href} className="rounded-xl border border-slate-200 p-4 transition hover:border-emerald-300 hover:bg-emerald-50/50 dark:border-slate-700 dark:hover:bg-slate-800">
          <p className="font-semibold text-slate-900 dark:text-white">{title}</p>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{desc}</p>
          <p className="mt-3 text-xs font-semibold text-emerald-700">Open workspace →</p>
        </Link>)}
      </div>
    </Panel>
  </PageShell>;
}
