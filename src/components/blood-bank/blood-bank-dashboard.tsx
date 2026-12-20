"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import {
  Activity, AlertTriangle, ClipboardList, Droplets,
  Plus, RefreshCw, Search, Users,
} from "lucide-react";
import {
  bloodBankRequest, responseData, responseItems, formatBloodLabel, formatDate, formatDateTime,
  type ApiRecord,
} from "@/lib/blood-bank-api";
import BloodBankShell from "./blood-bank-shell";
import {
  AutocompleteField, buttonClass, EmptyState, Field, inputClass, LoadingState,
  Notice, Panel, SelectInput, StatCard, TextArea, TextInput, secondaryButtonClass,
} from "./blood-bank-form";

type Section = "dashboard" | "donors" | "donations" | "screening" | "inventory" | "requests" | "crossmatch" | "issues" | "reports";
const BLOOD_GROUPS = ["A_POSITIVE", "A_NEGATIVE", "B_POSITIVE", "B_NEGATIVE", "AB_POSITIVE", "AB_NEGATIVE", "O_POSITIVE", "O_NEGATIVE"];
const COMPONENTS = ["WHOLE_BLOOD", "PACKED_RBC", "PLATELETS", "FFP", "CRYOPRECIPITATE"];
const TESTS = ["HIV_1_2", "HBSAG", "HCV", "MALARIA", "SYPHILIS"];

function displayName(item: ApiRecord) {
  return [item.firstName, item.lastName].filter(Boolean).join(" ") || item.name || item.donorCode || "—";
}
/**
 * Convert API identifiers (including populated MongoDB references and
 * aggregation _id objects) into deterministic string values for React keys.
 * React keys must never receive raw objects, because they become "[object Object]".
 */
function stableKey(value: any, fallback = "item"): string {
  if (value === null || value === undefined || value === "") return fallback;

  if (typeof value === "string" || typeof value === "number" || typeof value === "bigint") {
    return String(value);
  }

  if (typeof value === "object") {
    if (typeof value.toHexString === "function") {
      return value.toHexString();
    }

    const nestedId = value._id ?? value.id ?? value.$oid ?? value.oid;
    if (nestedId !== undefined && nestedId !== value) {
      return stableKey(nestedId, fallback);
    }

    if (Array.isArray(value)) {
      return value.map((part) => stableKey(part, "")).join("|") || fallback;
    }

    const serialized = Object.keys(value)
      .sort()
      .map((key) => `${key}:${stableKey(value[key], "")}`)
      .join("|");

    return serialized || fallback;
  }

  return fallback;
}

function idOf(value: any): string {
  return stableKey(value, "");
}
function statusClass(status?: string) {
  if (["ACTIVE", "AVAILABLE", "APPROVED", "NON_REACTIVE", "COMPATIBLE", "ISSUED", "TRANSFUSED", "READY"].includes(status || "")) return "bg-emerald-50 text-emerald-700";
  if (["REJECTED", "REACTIVE", "INCOMPATIBLE", "EXPIRED", "DISCARDED", "CANCELLED"].includes(status || "")) return "bg-rose-50 text-rose-700";
  return "bg-amber-50 text-amber-700";
}
function Status({ value }: { value?: string }) {
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${statusClass(value)}`}>{formatBloodLabel(value)}</span>;
}
function DataTable({ columns, rows, empty = "No records found." }: { columns: { label: string; render: (row: ApiRecord) => ReactNode }[]; rows: ApiRecord[]; empty?: string }) {
  if (!rows.length) return <EmptyState text={empty} />;
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[720px] text-left text-sm">
        <thead><tr className="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-500">{columns.map((c) => <th key={c.label} className="px-3 py-3 font-semibold">{c.label}</th>)}</tr></thead>
        <tbody className="divide-y divide-slate-100">{rows.map((row, i) => <tr key={`${stableKey(row._id ?? row.id, "row")}-${i}`} className="hover:bg-slate-50/70">{columns.map((c) => <td key={c.label} className="px-3 py-3.5 text-slate-700">{c.render(row)}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}
function PageTitle({ title, description, count }: { title: string; description: string; count?: number }) {
  return <div className="mb-5 flex flex-wrap items-end justify-between gap-3"><div><h2 className="text-xl font-bold text-slate-900">{title}</h2><p className="mt-1 text-sm text-slate-500">{description}</p></div>{count !== undefined && <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">{count} records</span>}</div>;
}

export default function BloodBankDashboard({ section }: { section: Section }) {
  const [data, setData] = useState<ApiRecord[]>([]);
  const [summary, setSummary] = useState<ApiRecord>({});
  const [donors, setDonors] = useState<ApiRecord[]>([]);
  const [donations, setDonations] = useState<ApiRecord[]>([]);
  const [units, setUnits] = useState<ApiRecord[]>([]);
  const [requests, setRequests] = useState<ApiRecord[]>([]);
  const [patients, setPatients] = useState<ApiRecord[]>([]);
  const [doctors, setDoctors] = useState<ApiRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [search, setSearch] = useState("");
  const [form, setForm] = useState<ApiRecord>({ gender: "MALE", bloodGroup: "O_POSITIVE", donationType: "WHOLE_BLOOD", volumeMl: 350, component: "PACKED_RBC", unitsRequired: 1, priority: "ROUTINE", status: "ACTIVE", result: "" });

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const [donorRes, donationRes, unitRes, requestRes, patientRes, doctorRes] = await Promise.all([
        bloodBankRequest("/donors?limit=100"),
        bloodBankRequest("/donations?limit=100"),
        bloodBankRequest("/inventory?limit=100"),
        bloodBankRequest("/requests?limit=100"),
        bloodBankRequest(`${"/../patients?page=1&limit=100"}`),
        bloodBankRequest(`${"/../doctors?page=1&limit=100"}`),
      ]);
      setDonors(responseItems(donorRes));
      setDonations(responseItems(donationRes));
      setUnits(responseItems(unitRes));
      setRequests(responseItems(requestRes));
      const patientData = (patientRes as any)?.patients || responseData<any>(patientRes)?.items || responseData<any>(patientRes) || [];
      const doctorData = (doctorRes as any)?.doctors || responseData<any>(doctorRes)?.items || responseData<any>(doctorRes) || [];
      setPatients(Array.isArray(patientData) ? patientData : []);
      setDoctors(Array.isArray(doctorData) ? doctorData : []);
      if (section === "dashboard") {
        const dash = await bloodBankRequest("/dashboard");
        setSummary(responseData<ApiRecord>(dash));
      }
      const sectionPath: Record<Section, string> = {
        dashboard: "", donors: "/donors", donations: "/donations", screening: "/screenings",
        inventory: "/inventory", requests: "/requests", crossmatch: "/crossmatches", issues: "/issues", reports: "/inventory/summary",
      };
      if (sectionPath[section] && section !== "dashboard") {
        const result = await bloodBankRequest(`${sectionPath[section]}?limit=100`);
        if (section === "reports") setData(Array.isArray(responseData<any>(result)) ? responseData<any>(result) : responseItems(result));
        else setData(responseItems(result));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load Blood Bank data.");
    } finally {
      setLoading(false);
    }
  }, [section]);

  useEffect(() => { void load(); }, [load]);

  function update(key: string, value: any) { setForm((old) => ({ ...old, [key]: value })); }
  async function submit(event: FormEvent<HTMLFormElement>, path: string, payload: ApiRecord, reset: ApiRecord = {}) {
    event.preventDefault(); setSaving(true); setError(""); setSuccess("");
    try {
      await bloodBankRequest(path, { method: "POST", body: JSON.stringify(payload) });
      setSuccess("Saved successfully.");
      setForm({ gender: "MALE", bloodGroup: "O_POSITIVE", donationType: "WHOLE_BLOOD", volumeMl: 350, component: "PACKED_RBC", unitsRequired: 1, priority: "ROUTINE", status: "ACTIVE", result: "", ...reset });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to save record.");
    } finally { setSaving(false); }
  }
  async function patch(path: string, payload: ApiRecord) {
    setError(""); setSuccess("");
    try {
      await bloodBankRequest(path, { method: "PATCH", body: JSON.stringify(payload) });
      setSuccess("Status updated successfully.");
      await load();
    } catch (err) { setError(err instanceof Error ? err.message : "Unable to update record."); }
  }

  const filtered = useMemo(() => data.filter((row) => JSON.stringify(row).toLowerCase().includes(search.toLowerCase())), [data, search]);
  const donorOptions = donors.map((d, index) => ({ _id: idOf(d._id) || stableKey(d, `donor-${index}`), label: displayName(d), subtitle: `${d.donorCode || ""} · ${formatBloodLabel(d.bloodGroup)} · ${d.phone || ""}` }));
  const patientOptions = patients.map((p, index) => ({ _id: idOf(p._id) || stableKey(p, `patient-${index}`), label: [p.firstName, p.lastName].filter(Boolean).join(" "), subtitle: `${p.uhid || ""} · ${p.phone || ""}` }));
  const doctorOptions = doctors.map((d, index) => ({ _id: idOf(d._id) || stableKey(d, `doctor-${index}`), label: `Dr. ${displayName(d)}`, subtitle: `${d.doctorCode || ""} · ${d.specialization || ""}` }));

  // Cross-match options must match the selected request exactly, as required by the API.
  const selectedCrossmatchRequest: any = requests.find(
    (request) => idOf(request._id) === String(form.requestId || "")
  );

  const eligibleCrossmatchUnits = units.filter((unit) => {
    const isAvailable = unit.status === "AVAILABLE";
    const isScreened = unit.screeningStatus === "NON_REACTIVE";
    const isNotExpired =
      unit.expiryDate && new Date(unit.expiryDate).getTime() > Date.now();

    return (
      isAvailable &&
      isScreened &&
      Boolean(isNotExpired) &&
      Boolean(selectedCrossmatchRequest) &&
      String(unit.bloodGroup || "").trim().toUpperCase() ===
      String(selectedCrossmatchRequest.bloodGroup || "").trim().toUpperCase() &&
      String(unit.component || "").trim().toUpperCase() ===
      String(selectedCrossmatchRequest.component || "").trim().toUpperCase()
    );
  });

  const searchBar = <div className="relative w-full sm:max-w-xs"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><input className={`${inputClass} pl-9`} value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search records..." /></div>;
  const refreshButton = <button type="button" onClick={() => void load()} className={secondaryButtonClass}><RefreshCw className="mr-2 h-4 w-4" /> Refresh</button>;

  return (
    <BloodBankShell>
      {error && <div className="mb-4"><Notice>{error}</Notice></div>}
      {success && <div className="mb-4"><Notice type="success">{success}</Notice></div>}
      {loading ? <LoadingState /> : (
        <>
          {section === "dashboard" && (
            <>
              <PageTitle title="Blood Bank Overview" description="Real-time blood stock, donor and request summary." />
              <div className="mb-5 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <StatCard label="Active Donors" value={summary.donors ?? donors.length} detail="Registered active donors" icon={<Users className="h-5 w-5" />} />
                <StatCard label="Available Units" value={summary.availableUnits ?? 0} detail="Screened and valid stock" icon={<Droplets className="h-5 w-5" />} />
                <StatCard label="Expiring in 7 Days" value={summary.expiringWithin7Days ?? 0} detail="Review expiry dates" icon={<AlertTriangle className="h-5 w-5" />} />
                <StatCard label="Pending Requests" value={summary.pendingRequests ?? 0} detail="Awaiting action" icon={<ClipboardList className="h-5 w-5" />} />
              </div>
              <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
                <Panel title="Blood Group Stock" description="Available units by blood group">
                  {summary.stockByBloodGroup?.length ? <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">{summary.stockByBloodGroup.map((x: ApiRecord, index: number) => <div key={`${stableKey(x._id, "blood-group")}-${index}`} className="rounded-xl bg-slate-50 p-4"><p className="text-sm text-slate-500">{formatBloodLabel(x._id)}</p><p className="mt-1 text-2xl font-bold text-slate-900">{x.units}</p></div>)}</div> : <EmptyState text="No available screened blood units." />}
                </Panel>
                <Panel title="Component Stock" description="Available units by component">
                  {summary.stockByComponent?.length ? <div className="space-y-3">{summary.stockByComponent.map((x: ApiRecord, index: number) => <div key={`${stableKey(x._id, "component")}-${index}`} className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3"><span className="text-sm font-medium text-slate-700">{formatBloodLabel(x._id)}</span><span className="font-bold text-slate-900">{x.units}</span></div>)}</div> : <EmptyState text="No component stock available." />}
                </Panel>
              </div>
              <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
                <StatCard label="Donations Today" value={summary.donationsToday ?? 0} icon={<Droplets className="h-5 w-5" />} />
                <StatCard label="Issues Today" value={summary.issuedToday ?? 0} icon={<Activity className="h-5 w-5" />} />
                <StatCard label="Total Requests" value={requests.length} icon={<ClipboardList className="h-5 w-5" />} />
              </div>
            </>
          )}

          {section === "donors" && <>
            <PageTitle title="Donor Management" description="Register and maintain blood donor records." count={data.length} />
            <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]">
              <Panel title="Register Donor" description="Enter donor details">
                <form className="grid grid-cols-1 gap-4 sm:grid-cols-2" onSubmit={(e) => submit(e, "/donors", { ...form, dateOfBirth: form.dateOfBirth })}>
                  <Field label="First Name"><TextInput required value={form.firstName || ""} onChange={(e) => update("firstName", e.target.value)} /></Field>
                  <Field label="Last Name"><TextInput value={form.lastName || ""} onChange={(e) => update("lastName", e.target.value)} /></Field>
                  <Field label="Date of Birth"><TextInput required type="date" value={form.dateOfBirth || ""} onChange={(e) => update("dateOfBirth", e.target.value)} /></Field>
                  <Field label="Gender"><SelectInput value={form.gender} onChange={(e) => update("gender", e.target.value)}><option value="MALE">Male</option><option value="FEMALE">Female</option><option value="OTHER">Other</option></SelectInput></Field>
                  <Field label="Blood Group"><SelectInput value={form.bloodGroup} onChange={(e) => update("bloodGroup", e.target.value)}>{BLOOD_GROUPS.map((x) => <option key={x} value={x}>{formatBloodLabel(x)}</option>)}</SelectInput></Field>
                  <Field label="Phone"><TextInput required value={form.phone || ""} onChange={(e) => update("phone", e.target.value)} /></Field>
                  <Field label="Email"><TextInput type="email" value={form.email || ""} onChange={(e) => update("email", e.target.value)} /></Field>
                  <Field label="City"><TextInput value={form.city || ""} onChange={(e) => update("city", e.target.value)} /></Field>
                  <div className="sm:col-span-2"><Field label="Address"><TextArea rows={2} value={form.address || ""} onChange={(e) => update("address", e.target.value)} /></Field></div>
                  <div className="sm:col-span-2"><Field label="Notes"><TextArea rows={2} value={form.notes || ""} onChange={(e) => update("notes", e.target.value)} /></Field></div>
                  <div className="sm:col-span-2"><button className={buttonClass} disabled={saving}><Plus className="mr-2 h-4 w-4" />{saving ? "Saving..." : "Register Donor"}</button></div>
                </form>
              </Panel>
              <Panel title="Donor List" action={refreshButton}>{searchBar}<div className="mt-4"><DataTable rows={filtered} columns={[
                { label: "Donor", render: (r) => <><p className="font-semibold text-slate-900">{displayName(r)}</p><p className="text-xs text-slate-500">{r.donorCode}</p></> },
                { label: "Blood Group", render: (r) => formatBloodLabel(r.bloodGroup) },
                { label: "Phone", render: (r) => r.phone },
                { label: "Last Donation", render: (r) => formatDate(r.lastDonationDate) },
                { label: "Status", render: (r) => <Status value={r.status} /> },
              ]} /></div></Panel>
            </div>
          </>}

          {section === "donations" && <>
            <PageTitle title="Blood Donations" description="Record donor collections and donation details." count={data.length} />
            <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
              <Panel title="Record Donation">
                <form className="space-y-4" onSubmit={(e) => submit(e, "/donations", { ...form, volumeMl: Number(form.volumeMl) })}>
                  <AutocompleteField label="Donor" value={form.donorId || ""} onChange={(v) => update("donorId", v)} items={donorOptions} placeholder="Search donor name or donor code..." required />
                  <div className="grid grid-cols-2 gap-3">
                    <Field label="Donation Date"><TextInput required type="date" value={form.donationDate || new Date().toISOString().slice(0, 10)} onChange={(e) => update("donationDate", e.target.value)} /></Field>
                    <Field label="Donation Type"><SelectInput value={form.donationType} onChange={(e) => update("donationType", e.target.value)}><option value="WHOLE_BLOOD">Whole Blood</option><option value="APHERESIS">Apheresis</option></SelectInput></Field>
                    <Field label="Volume (ml)"><TextInput required type="number" min="1" value={form.volumeMl} onChange={(e) => update("volumeMl", e.target.value)} /></Field>
                    <Field label="Collected By"><TextInput value={form.collectedBy || ""} onChange={(e) => update("collectedBy", e.target.value)} /></Field>
                  </div>
                  <Field label="Notes"><TextArea rows={2} value={form.notes || ""} onChange={(e) => update("notes", e.target.value)} /></Field>
                  <button className={buttonClass} disabled={saving || !form.donorId}>{saving ? "Saving..." : "Save Donation"}</button>
                </form>
              </Panel>
              <Panel title="Donation History" action={refreshButton}>{searchBar}<div className="mt-4"><DataTable rows={filtered} columns={[
                { label: "Donation ID", render: (r) => <span className="font-semibold">{r.donationCode}</span> },
                { label: "Donor", render: (r) => displayName(donors.find((d) => idOf(d._id) === idOf(r.donorId)) || {}) },
                { label: "Date", render: (r) => formatDate(r.donationDate) },
                { label: "Volume", render: (r) => `${r.volumeMl} ml` },
                { label: "Status", render: (r) => <Status value={r.status} /> },
              ]} /></div></Panel>
            </div>
          </>}

          {section === "screening" && <>
            <PageTitle title="Blood Screening" description="Record mandatory infection screening results for each donation." count={data.length} />
            <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
              <Panel title="Add Screening Results" description="Results must be entered by authorized laboratory staff.">
                <form className="space-y-4" onSubmit={(e) => submit(e, "/screenings", { donationId: form.donationId, testedBy: form.testedBy, remarks: form.remarks, results: TESTS.map((test) => ({ testName: test, result: form[test] || "NOT_DONE" })) })}>
                  <Field label="Donation"><SelectInput required value={form.donationId || ""} onChange={(e) => update("donationId", e.target.value)}><option value="">Select donation</option>{donations.map((d, index) => <option key={`${stableKey(d._id, "donation")}-${index}`} value={idOf(d._id)}>{d.donationCode} · {displayName(donors.find((x) => idOf(x._id) === idOf(d.donorId)) || {})}</option>)}</SelectInput></Field>
                  {TESTS.map((test) => <Field key={test} label={formatBloodLabel(test)}><SelectInput value={form[test] || "NOT_DONE"} onChange={(e) => update(test, e.target.value)}><option value="NOT_DONE">Not Done</option><option value="NON_REACTIVE">Non Reactive</option><option value="REACTIVE">Reactive</option><option value="INDETERMINATE">Indeterminate</option></SelectInput></Field>)}
                  <Field label="Tested By"><TextInput required value={form.testedBy || ""} onChange={(e) => update("testedBy", e.target.value)} /></Field>
                  <Field label="Remarks"><TextArea rows={2} value={form.remarks || ""} onChange={(e) => update("remarks", e.target.value)} /></Field>
                  <button className={buttonClass} disabled={saving || !form.donationId}>{saving ? "Saving..." : "Save Screening"}</button>
                </form>
              </Panel>
              <Panel title="Screening History" action={refreshButton}><DataTable rows={data} columns={[
                { label: "Donation", render: (r) => String(idOf(r.donationId)).slice(-8) },
                { label: "Tests", render: (r) => r.results?.length || 0 },
                { label: "Overall Result", render: (r) => <Status value={r.overallStatus} /> },
                { label: "Tested By", render: (r) => r.testedBy || "—" },
                { label: "Tested At", render: (r) => formatDateTime(r.testedAt) },
              ]} /></Panel>
            </div>
          </>}

          {section === "inventory" && <>
            <PageTitle title="Blood Inventory" description="Track component units, screening status and expiry." count={data.length} />
            <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
              <Panel title="Add Blood Component Unit" description="New units remain quarantined until screening is non-reactive.">
                <form className="space-y-4" onSubmit={(e) => submit(e, "/inventory/units", { ...form, volumeMl: Number(form.volumeMl) })}>
                  <Field label="Donation"><SelectInput required value={form.donationId || ""} onChange={(e) => update("donationId", e.target.value)}><option value="">Select donation</option>{donations.map((d, index) => <option key={`${stableKey(d._id, "donation")}-${index}`} value={idOf(d._id)}>{d.donationCode}</option>)}</SelectInput></Field>
                  <div className="grid grid-cols-2 gap-3">
                    <Field label="Blood Group"><SelectInput value={form.bloodGroup} onChange={(e) => update("bloodGroup", e.target.value)}>{BLOOD_GROUPS.map((x) => <option key={x} value={x}>{formatBloodLabel(x)}</option>)}</SelectInput></Field>
                    <Field label="Component"><SelectInput value={form.component} onChange={(e) => update("component", e.target.value)}>{COMPONENTS.map((x) => <option key={x} value={x}>{formatBloodLabel(x)}</option>)}</SelectInput></Field>
                    <Field label="Volume (ml)"><TextInput type="number" min="1" required value={form.volumeMl} onChange={(e) => update("volumeMl", e.target.value)} /></Field>
                    <Field label="Collection Date"><TextInput type="date" required value={form.collectionDate || ""} onChange={(e) => update("collectionDate", e.target.value)} /></Field>
                    <Field label="Expiry Date"><TextInput type="date" required value={form.expiryDate || ""} onChange={(e) => update("expiryDate", e.target.value)} /></Field>
                    <Field label="Storage Location"><TextInput value={form.storageLocation || ""} onChange={(e) => update("storageLocation", e.target.value)} /></Field>
                  </div>
                  <button className={buttonClass} disabled={saving || !form.donationId}>{saving ? "Saving..." : "Add Unit"}</button>
                </form>
              </Panel>
              <Panel title="Inventory Units" action={refreshButton}>{searchBar}<div className="mt-4"><DataTable rows={filtered} columns={[
                { label: "Unit Number", render: (r) => <span className="font-semibold">{r.unitNumber}</span> },
                { label: "Blood Group", render: (r) => formatBloodLabel(r.bloodGroup) },
                { label: "Component", render: (r) => formatBloodLabel(r.component) },
                { label: "Expiry", render: (r) => formatDate(r.expiryDate) },
                { label: "Screening", render: (r) => <Status value={r.screeningStatus} /> },
                { label: "Status", render: (r) => <Status value={r.status} /> },
              ]} /></div></Panel>
            </div>
          </>}

          {section === "requests" && <>
            <PageTitle title="Blood Requests" description="Create and process patient blood component requests." count={data.length} />
            <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
              <Panel title="Create Blood Request">
                <form className="grid grid-cols-1 gap-4 sm:grid-cols-2" onSubmit={(e) => submit(e, "/requests", { ...form, unitsRequired: Number(form.unitsRequired), patientAge: form.patientAge ? Number(form.patientAge) : undefined })}>
                  <div className="sm:col-span-2"><AutocompleteField label="Patient" value={form.patientId || ""} onChange={(v) => { update("patientId", v); const p = patients.find((x) => idOf(x._id) === idOf(v)); if (p) { update("patientName", [p.firstName, p.lastName].filter(Boolean).join(" ")); update("patientUhid", p.uhid || ""); } }} items={patientOptions} placeholder="Search patient name or UHID..." /></div>
                  <Field label="Patient Name"><TextInput required value={form.patientName || ""} onChange={(e) => update("patientName", e.target.value)} /></Field>
                  <Field label="UHID"><TextInput value={form.patientUhid || ""} onChange={(e) => update("patientUhid", e.target.value)} /></Field>
                  <Field label="Doctor"><SelectInput value={form.doctorId || ""} onChange={(e) => { update("doctorId", e.target.value); const d = doctors.find((x) => idOf(x._id) === idOf(e.target.value)); update("doctorName", d ? `Dr. ${displayName(d)}` : ""); }}><option value="">Select doctor</option>{doctors.map((d, index) => <option key={`${stableKey(d._id, "doctor")}-${index}`} value={idOf(d._id)}>Dr. {displayName(d)}</option>)}</SelectInput></Field>
                  <Field label="Ward / Department"><TextInput value={form.wardOrDepartment || ""} onChange={(e) => update("wardOrDepartment", e.target.value)} /></Field>
                  <Field label="Blood Group"><SelectInput value={form.bloodGroup} onChange={(e) => update("bloodGroup", e.target.value)}>{BLOOD_GROUPS.map((x) => <option key={x} value={x}>{formatBloodLabel(x)}</option>)}</SelectInput></Field>
                  <Field label="Component"><SelectInput value={form.component} onChange={(e) => update("component", e.target.value)}>{COMPONENTS.map((x) => <option key={x} value={x}>{formatBloodLabel(x)}</option>)}</SelectInput></Field>
                  <Field label="Units Required"><TextInput required type="number" min="1" value={form.unitsRequired} onChange={(e) => update("unitsRequired", e.target.value)} /></Field>
                  <Field label="Priority"><SelectInput value={form.priority} onChange={(e) => update("priority", e.target.value)}><option value="ROUTINE">Routine</option><option value="URGENT">Urgent</option><option value="EMERGENCY">Emergency</option></SelectInput></Field>
                  <div className="sm:col-span-2"><Field label="Clinical Indication"><TextArea required rows={2} value={form.indication || ""} onChange={(e) => update("indication", e.target.value)} /></Field></div>
                  <div className="sm:col-span-2"><button className={buttonClass} disabled={saving}>{saving ? "Saving..." : "Create Request"}</button></div>
                </form>
              </Panel>
              <Panel title="Request Queue" action={refreshButton}>{searchBar}<div className="mt-4"><DataTable rows={filtered} columns={[
                { label: "Request", render: (r) => <><p className="font-semibold">{r.requestNumber}</p><p className="text-xs text-slate-500">{r.patientName}</p></> },
                { label: "Requirement", render: (r) => `${formatBloodLabel(r.bloodGroup)} · ${formatBloodLabel(r.component)} × ${r.unitsRequired}` },
                { label: "Priority", render: (r) => <Status value={r.priority} /> },
                { label: "Status", render: (r) => <Status value={r.status} /> },
                { label: "Actions", render: (r) => <div className="flex flex-wrap gap-1">{r.status === "PENDING" && <><button className="rounded-lg bg-emerald-50 px-2 py-1 text-xs font-semibold text-emerald-700" onClick={() => void patch(`/requests/${r._id}/status`, { status: "APPROVED" })}>Approve</button><button className="rounded-lg bg-rose-50 px-2 py-1 text-xs font-semibold text-rose-700" onClick={() => void patch(`/requests/${r._id}/status`, { status: "REJECTED" })}>Reject</button></>}</div> },
              ]} /></div></Panel>
            </div>
          </>}

          {section === "crossmatch" && <>
            <PageTitle title="Cross Matching" description="Record the laboratory compatibility decision for a requested unit." count={data.length} />
            <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
              <Panel
                title="Record Cross Match"
                description="Only available, non-reactive, non-expired units matching the selected request are shown."
              >
                <form
                  className="space-y-4"
                  onSubmit={(e) => {
                    e.preventDefault();

                    const payload = {
                      requestId: String(form.requestId || "").trim(),
                      unitId: String(form.unitId || "").trim(),
                      result: String(form.result || "").trim(),
                      method: String(form.method || "").trim(),
                      performedBy: String(form.performedBy || "").trim(),
                      remarks: String(form.remarks || "").trim(),
                    };

                    const selectedUnit = eligibleCrossmatchUnits.find(
                      (unit) => idOf(unit._id) === payload.unitId
                    );

                    if (!payload.requestId || !payload.unitId || !payload.result || !payload.performedBy) {
                      setError("Please select a request, matching blood unit and result, and enter the performed-by name.");
                      setSuccess("");
                      return;
                    }

                    if (!selectedCrossmatchRequest || !selectedUnit) {
                      setError("The selected blood unit is not eligible for this request. Please select the request again and choose a matching available unit.");
                      setSuccess("");
                      return;
                    }

                    // Submit only the fields required by the cross-match API.
                    void submit(e, "/crossmatches", payload, {
                      requestId: "",
                      unitId: "",
                      result: "",
                      method: "",
                      performedBy: "",
                      remarks: "",
                    });
                  }}
                >
                  <Field label="Approved Blood Request">
                    <SelectInput
                      required
                      value={form.requestId || ""}
                      onChange={(e) => {
                        const requestId = e.target.value;
                        setForm((old) => ({
                          ...old,
                          requestId,
                          unitId: "",
                          result: "",
                        }));
                        setError("");
                        setSuccess("");
                      }}
                    >
                      <option value="">Select request</option>
                      {requests
                        .filter((request) =>
                          ["APPROVED", "CROSSMATCH_PENDING", "READY"].includes(request.status)
                        )
                        .map((request) => (
                          <option key={`${stableKey(request._id, "request")}-${request.requestNumber || "option"}`} value={idOf(request._id)}>
                            {request.requestNumber} · {request.patientName} ·{" "}
                            {formatBloodLabel(request.bloodGroup)} ·{" "}
                            {formatBloodLabel(request.component)}
                          </option>
                        ))}
                    </SelectInput>
                  </Field>

                  {selectedCrossmatchRequest && (
                    <div className="rounded-xl border border-blue-100 bg-blue-50 px-3.5 py-3 text-sm text-blue-800">
                      <p className="font-semibold">Requested blood details</p>
                      <p className="mt-1">
                        Blood Group: {formatBloodLabel(selectedCrossmatchRequest.bloodGroup)}
                      </p>
                      <p>
                        Component: {formatBloodLabel(selectedCrossmatchRequest.component)}
                      </p>
                      <p>
                        Units Required: {selectedCrossmatchRequest.unitsRequired ?? "—"}
                      </p>
                    </div>
                  )}

                  <Field
                    label="Matching Available Blood Unit"
                    hint="The unit must match the request's blood group and component exactly."
                  >
                    <SelectInput
                      required
                      value={form.unitId || ""}
                      disabled={!selectedCrossmatchRequest || eligibleCrossmatchUnits.length === 0}
                      onChange={(e) => update("unitId", e.target.value)}
                    >
                      <option value="">Select matching unit</option>
                      {eligibleCrossmatchUnits.map((unit, index) => (
                        <option key={`${stableKey(unit._id, "crossmatch-unit")}-${index}`} value={idOf(unit._id)}>
                          {unit.unitNumber} · {formatBloodLabel(unit.bloodGroup)} ·{" "}
                          {formatBloodLabel(unit.component)} · Expires {formatDate(unit.expiryDate)}
                        </option>
                      ))}
                    </SelectInput>
                  </Field>

                  {selectedCrossmatchRequest && eligibleCrossmatchUnits.length === 0 && (
                    <Notice type="info">
                      No eligible units match this request. Check that inventory contains a unit
                      with blood group{" "}
                      <strong>{formatBloodLabel(selectedCrossmatchRequest.bloodGroup)}</strong>{" "}
                      and component{" "}
                      <strong>{formatBloodLabel(selectedCrossmatchRequest.component)}</strong>,
                      with status Available, screening Non Reactive, and a future expiry date.
                    </Notice>
                  )}

                  <Field label="Cross Match Result">
                    <SelectInput
                      required
                      value={form.result || ""}
                      onChange={(e) => update("result", e.target.value)}
                    >
                      <option value="">Select actual laboratory result</option>
                      <option value="COMPATIBLE">Compatible</option>
                      <option value="INCOMPATIBLE">Incompatible</option>
                      <option value="INDETERMINATE">Indeterminate</option>
                    </SelectInput>
                  </Field>

                  <Field label="Method">
                    <TextInput
                      value={form.method || ""}
                      onChange={(e) => update("method", e.target.value)}
                      placeholder="Enter test method"
                    />
                  </Field>

                  <Field label="Performed By">
                    <TextInput
                      required
                      value={form.performedBy || ""}
                      onChange={(e) => update("performedBy", e.target.value)}
                      placeholder="Enter qualified laboratory staff name"
                    />
                  </Field>

                  <Field label="Remarks">
                    <TextArea
                      rows={2}
                      value={form.remarks || ""}
                      onChange={(e) => update("remarks", e.target.value)}
                    />
                  </Field>

                  <button
                    type="submit"
                    className={buttonClass}
                    disabled={
                      saving ||
                      !form.requestId ||
                      !form.unitId ||
                      !form.result ||
                      !String(form.performedBy || "").trim() ||
                      !eligibleCrossmatchUnits.some((unit) => idOf(unit._id) === String(form.unitId))
                    }
                  >
                    {saving ? "Saving..." : "Save Cross Match"}
                  </button>
                </form>
              </Panel>

              <Panel title="Cross Match Records" action={refreshButton}>
                <DataTable
                  rows={data}
                  columns={[
                    { label: "Request", render: (r) => String(idOf(r.requestId)).slice(-8) },
                    { label: "Unit", render: (r) => String(idOf(r.unitId)).slice(-8) },
                    { label: "Result", render: (r) => <Status value={r.result} /> },
                    { label: "Performed By", render: (r) => r.performedBy || "—" },
                    { label: "Date", render: (r) => formatDateTime(r.performedAt) },
                  ]}
                />
              </Panel>
            </div>
          </>}

          {section === "issues" && <>
            <PageTitle title="Blood Issue Management" description="Issue reserved, screened and cross-matched units against approved requests." count={data.length} />
            <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
              <Panel title="Issue Blood Unit">
                <form className="space-y-4" onSubmit={(e) => submit(e, "/issues", form)}>
                  <Field label="Ready Blood Request"><SelectInput required value={form.requestId || ""} onChange={(e) => update("requestId", e.target.value)}><option value="">Select ready request</option>{requests.filter((r) => ["READY", "PARTIALLY_ISSUED"].includes(r.status)).map((r, index) => <option key={`${stableKey(r._id, "ready-request")}-${index}`} value={idOf(r._id)}>{r.requestNumber} · {r.patientName}</option>)}</SelectInput></Field>
                  <Field label="Reserved Blood Unit"><SelectInput required value={form.unitId || ""} onChange={(e) => update("unitId", e.target.value)}><option value="">Select reserved unit</option>{units.filter((u) => u.status === "RESERVED").map((u, index) => <option key={`${stableKey(u._id, "reserved-unit")}-${index}`} value={idOf(u._id)}>{u.unitNumber} · {formatBloodLabel(u.bloodGroup)}</option>)}</SelectInput></Field>
                  <Field label="Issued By"><TextInput required value={form.issuedBy || ""} onChange={(e) => update("issuedBy", e.target.value)} /></Field>
                  <Field label="Received By"><TextInput value={form.receivedBy || ""} onChange={(e) => update("receivedBy", e.target.value)} /></Field>
                  <Field label="Notes"><TextArea rows={2} value={form.notes || ""} onChange={(e) => update("notes", e.target.value)} /></Field>
                  <button className={buttonClass} disabled={saving || !form.requestId || !form.unitId}>{saving ? "Issuing..." : "Issue Blood"}</button>
                </form>
              </Panel>
              <Panel title="Issued Units" action={refreshButton}><DataTable rows={data} columns={[
                { label: "Issue No.", render: (r) => <span className="font-semibold">{r.issueNumber}</span> },
                { label: "Patient", render: (r) => r.patientName },
                { label: "Unit", render: (r) => String(idOf(r.unitId)).slice(-8) },
                { label: "Blood Group", render: (r) => formatBloodLabel(r.bloodGroup) },
                { label: "Issued At", render: (r) => formatDateTime(r.issuedAt) },
                { label: "Status", render: (r) => <div className="flex flex-col gap-2"><Status value={r.status} />{r.status === "ISSUED" && <select className="rounded-lg border border-slate-200 px-2 py-1 text-xs" defaultValue="" onChange={(e) => e.target.value && void patch(`/issues/${r._id}/status`, { status: e.target.value })}><option value="" disabled>Update status</option><option value="TRANSFUSED">Transfused</option><option value="RETURNED">Returned</option><option value="DISCARDED">Discarded</option></select>}</div> },
              ]} /></Panel>
            </div>
          </>}

          {section === "reports" && <>
            <PageTitle title="Blood Bank Reports" description="Inventory summary grouped by blood group, component and status." count={data.length} />
            <Panel title="Inventory Summary" action={refreshButton}>
              <DataTable rows={filtered} columns={[
                { label: "Blood Group", render: (r) => formatBloodLabel(r._id?.bloodGroup) },
                { label: "Component", render: (r) => formatBloodLabel(r._id?.component) },
                { label: "Status", render: (r) => <Status value={r._id?.status} /> },
                { label: "Units", render: (r) => <span className="font-bold text-slate-900">{r.count}</span> },
                { label: "Total Volume", render: (r) => `${r.volumeMl || 0} ml` },
              ]} />
            </Panel>
          </>}
        </>
      )}
    </BloodBankShell>
  );
}
