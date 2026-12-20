"use client";

import { useCallback, useEffect, useState } from "react";
import type { ReactNode } from "react";
import {
  Activity, AlertCircle, BedDouble, CalendarClock, CheckCircle2, Clock3,
  RefreshCw, Stethoscope, Users, UserRound, ClipboardList, Radio
} from "lucide-react";
import { getLiveOperations, LiveOperationsData } from "@/lib/live-operations-api";

const number = (value: number) => new Intl.NumberFormat("en-IN").format(value || 0);
const time = (value: string | null) => value ? new Date(value).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }) : "—";
const dateTime = (value: string | null) => value ? new Date(value).toLocaleString("en-IN", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }) : "—";
const shortId = (value: string | null) => value ? `${value.slice(0, 6)}…${value.slice(-4)}` : "Not linked";

function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`rounded-2xl border border-slate-200 bg-white p-5 shadow-sm ${className}`}>{children}</section>;
}
function Stat({ label, value, note, Icon, tone = "emerald" }: {
  label: string; value: number; note: string; Icon: any; tone?: "emerald" | "blue" | "amber" | "violet";
}) {
  const styles = {
    emerald: "bg-emerald-50 text-emerald-700", blue: "bg-sky-50 text-sky-700",
    amber: "bg-amber-50 text-amber-700", violet: "bg-violet-50 text-violet-700"
  };
  return <Card><div className="flex items-start justify-between gap-3"><div><p className="text-sm text-slate-500">{label}</p>
    <p className="mt-2 text-3xl font-bold tracking-tight text-slate-900">{number(value)}</p></div>
    <span className={`rounded-xl p-3 ${styles[tone]}`}><Icon size={21}/></span></div>
    <p className="mt-4 text-xs text-slate-500">{note}</p></Card>;
}
function SectionTitle({ title, subtitle, right }: { title: string; subtitle?: string; right?: ReactNode }) {
  return <div className="mb-4 flex flex-wrap items-end justify-between gap-2"><div><h2 className="font-semibold text-slate-900">{title}</h2>
    {subtitle && <p className="mt-1 text-xs text-slate-500">{subtitle}</p>}</div>{right}</div>;
}
function StatusPill({ value }: { value: string }) {
  const status = value.toUpperCase();
  const cls = ["COMPLETED", "DISCHARGED", "AVAILABLE"].includes(status) ? "bg-emerald-50 text-emerald-700"
    : ["CANCELLED", "REJECTED"].includes(status) ? "bg-rose-50 text-rose-700"
    : ["WAITING", "PENDING", "RESERVED", "CHECKED_IN"].includes(status) ? "bg-amber-50 text-amber-700"
    : "bg-sky-50 text-sky-700";
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold ${cls}`}>{status.replaceAll("_", " ")}</span>;
}
function Empty({ text }: { text: string }) {
  return <div className="py-10 text-center text-sm text-slate-400">{text}</div>;
}

export default function LiveOperations() {
  const [data, setData] = useState<LiveOperationsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const load = useCallback(async (manual = false) => {
    try {
      manual ? setRefreshing(true) : setLoading((old) => old && !data);
      setError("");
      const result = await getLiveOperations();
      setData(result);
      setLastUpdated(new Date());
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to load live operations");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [data]);

  useEffect(() => {
    void load();
    const timer = window.setInterval(() => { void load(true); }, 20000);
    return () => window.clearInterval(timer);
  }, [load]);

  if (loading && !data) return <div className="grid min-h-96 place-items-center text-sm text-slate-500">Loading live operations...</div>;

  return <div className="space-y-6">
    <header className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
      <div><div className="flex items-center gap-2 text-sm font-semibold text-emerald-700"><Activity size={16}/> HOSPITAL CONTROL CENTER</div>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">Live Operations</h1>
        <p className="mt-1 text-sm text-slate-500">A real-time snapshot of today&apos;s hospital activity.</p></div>
      <div className="flex items-center gap-3"><div className="text-right"><div className="flex items-center justify-end gap-1.5 text-xs font-semibold text-emerald-700"><span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500"/> AUTO REFRESH</div>
        <p className="mt-1 text-[11px] text-slate-400">Updated {lastUpdated ? lastUpdated.toLocaleTimeString("en-IN") : "—"} · every 20 sec</p></div>
        <button onClick={() => void load(true)} disabled={refreshing} className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"><RefreshCw size={15} className={refreshing ? "animate-spin" : ""}/>Refresh</button>
      </div>
    </header>

    {error && <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700"><AlertCircle size={18}/>{error}<button onClick={() => void load(true)} className="ml-auto font-semibold underline">Retry</button></div>}

    {data && <>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="OPD Registrations Today" value={data.summary.opdToday} note={`${number(data.summary.opdWaiting)} waiting · ${number(data.summary.opdInProgress)} in progress`} Icon={Users}/>
        <Stat label="Appointments Today" value={data.summary.appointmentsToday} note={`${number(data.summary.appointmentsUpcoming)} upcoming from now`} Icon={CalendarClock} tone="blue"/>
        <Stat label="Current IPD Admissions" value={data.summary.ipdAdmitted} note="Patients with ADMITTED status" Icon={Stethoscope} tone="violet"/>
        <Stat label="Occupied Beds" value={data.summary.bedsOccupied} note={`${data.summary.bedOccupancyRate}% occupancy rate`} Icon={BedDouble} tone="amber"/>
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <SectionTitle title="OPD Patient Queue" subtitle="Today's registrations that are not marked completed or cancelled" right={<span className="text-xs text-slate-500">{number(data.opdQueue.length)} shown</span>}/>
          {data.opdQueue.length ? <div className="overflow-x-auto"><table className="w-full min-w-[620px] text-left text-sm">
            <thead><tr className="border-b border-slate-100 text-xs text-slate-400"><th className="pb-3 font-medium">Token</th><th className="pb-3 font-medium">Patient reference</th><th className="pb-3 font-medium">Department</th><th className="pb-3 font-medium">Registered</th><th className="pb-3 font-medium">Status</th></tr></thead>
            <tbody>{data.opdQueue.map((row) => <tr key={row.id} className="border-b border-slate-50 last:border-0"><td className="py-3 font-semibold text-slate-800">{row.tokenNumber ?? "—"}</td><td className="py-3 text-slate-600">{shortId(row.patientId)}</td><td className="py-3 text-slate-600">{row.department}</td><td className="py-3 text-slate-500">{time(row.registeredAt)}</td><td className="py-3"><StatusPill value={row.status}/></td></tr>)}</tbody>
          </table></div> : <Empty text="No active OPD queue records found today."/>}
        </Card>
        <Card>
          <SectionTitle title="OPD Overview" subtitle="Status distribution today"/>
          {data.opdStatuses.length ? <div className="space-y-4">{data.opdStatuses.map((item) => {
            const total = data.opdStatuses.reduce((sum, x) => sum + x.count, 0);
            return <div key={item.status}><div className="mb-1.5 flex justify-between text-sm"><span className="text-slate-600">{item.status.replaceAll("_", " ")}</span><b className="text-slate-800">{number(item.count)}</b></div>
              <div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-emerald-600" style={{ width: `${total ? item.count / total * 100 : 0}%` }}/></div></div>;
          })}</div> : <Empty text="No OPD registrations today."/>}
          <div className="mt-5 grid grid-cols-2 gap-2 border-t border-slate-100 pt-4"><div><p className="text-xs text-slate-500">Completed</p><p className="mt-1 text-xl font-bold text-emerald-700">{number(data.summary.opdCompleted)}</p></div><div><p className="text-xs text-slate-500">In progress</p><p className="mt-1 text-xl font-bold text-sky-700">{number(data.summary.opdInProgress)}</p></div></div>
        </Card>
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <Card>
          <SectionTitle title="Upcoming Appointments" subtitle="Today's appointments from current time onwards"/>
          {data.upcomingAppointments.length ? <div className="space-y-3">{data.upcomingAppointments.map((item) => <div key={item.id} className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 p-3">
            <div className="flex min-w-0 items-center gap-3"><span className="rounded-lg bg-white p-2 text-emerald-700"><CalendarClock size={18}/></span><div className="min-w-0"><p className="truncate text-sm font-semibold text-slate-800">Patient {shortId(item.patientId)}</p><p className="mt-1 text-xs text-slate-500">Doctor {shortId(item.doctorId)} · Dept {shortId(item.departmentId)}</p></div></div>
            <div className="shrink-0 text-right"><p className="text-sm font-semibold text-slate-800">{time(item.appointmentAt)}</p><div className="mt-1"><StatusPill value={item.status}/></div></div>
          </div>)}</div> : <Empty text="No upcoming appointments found."/>}
        </Card>
        <Card>
          <SectionTitle title="Bed Management" subtitle="Current bed availability across the hospital"/>
          <div className="mb-5 flex items-end justify-between"><div><p className="text-3xl font-bold text-slate-900">{data.summary.bedOccupancyRate}%</p><p className="text-xs text-slate-500">Occupancy rate</p></div><p className="text-sm text-slate-500">{number(data.summary.bedsOccupied)} / {number(data.summary.bedsTotal)} occupied</p></div>
          <div className="h-3 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-emerald-600" style={{ width: `${Math.min(100, data.summary.bedOccupancyRate)}%` }}/></div>
          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">{[
            ["Available", data.summary.bedsAvailable, "text-emerald-700"], ["Occupied", data.summary.bedsOccupied, "text-sky-700"],
            ["Reserved", data.summary.bedsReserved, "text-amber-700"], ["Maintenance", data.summary.bedsMaintenance, "text-rose-700"]
          ].map(([label, value, color]) => <div key={String(label)} className="rounded-xl bg-slate-50 p-3"><p className="text-xs text-slate-500">{label}</p><p className={`mt-1 text-xl font-bold ${color}`}>{number(Number(value))}</p></div>)}</div>
        </Card>
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <Card>
          <SectionTitle title="Current IPD Admissions" subtitle="Latest inpatient admissions with ADMITTED status"/>
          {data.currentAdmissions.length ? <div className="overflow-x-auto"><table className="w-full min-w-[480px] text-left text-sm"><thead><tr className="border-b border-slate-100 text-xs text-slate-400"><th className="pb-3 font-medium">Patient reference</th><th className="pb-3 font-medium">Bed reference</th><th className="pb-3 font-medium">Admission type</th><th className="pb-3 font-medium">Admitted on</th></tr></thead>
            <tbody>{data.currentAdmissions.map((x) => <tr key={x.id} className="border-b border-slate-50 last:border-0"><td className="py-3 text-slate-700">{shortId(x.patientId)}</td><td className="py-3 text-slate-600">{shortId(x.bedId)}</td><td className="py-3 text-slate-600">{x.admissionType}</td><td className="py-3 text-slate-500">{dateTime(x.admissionDate)}</td></tr>)}</tbody></table></div> : <Empty text="No active IPD admissions found."/>}
        </Card>
        <Card>
          <SectionTitle title="Recent Hospital Activity" subtitle="Latest patient, OPD, appointment and discharge records"/>
          {data.activities.length ? <div className="space-y-4">{data.activities.map((item) => <div key={`${item.type}-${item.id}`} className="flex gap-3"><span className="mt-0.5 rounded-lg bg-emerald-50 p-2 text-emerald-700"><Activity size={16}/></span><div className="min-w-0 flex-1"><p className="text-sm font-medium text-slate-800">{item.title}</p><p className="mt-0.5 truncate text-xs text-slate-500">{item.detail}</p></div><time className="shrink-0 text-[11px] text-slate-400">{dateTime(item.at)}</time></div>)}</div> : <Empty text="No recent activity found."/>}
        </Card>
      </div>
    </>}

    <p className="text-xs text-slate-400">Dashboard refreshes every 20 seconds. This is periodic API polling; it does not use a push-based Socket.IO connection.</p>
  </div>;
}
