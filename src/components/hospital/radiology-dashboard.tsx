"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity, CalendarClock, CheckCircle2, ClipboardList, FileText, Plus,
  RefreshCw, ScanLine, Search, Stethoscope, X,
} from "lucide-react";
import {
  radiologyApi, unwrapRadiologyList, displayPerson,
  type RadiologyCategory, type RadiologyTest, type RadiologyOrder,
  type RadiologyAppointment, type RadiologyResult, type PatientOption, type DoctorOption,
} from "@/lib/radiology-api";
import { API_URL } from "@/lib/api";
import {
  PageShell, Panel, Field, inputClass, buttonClass, secondaryButtonClass,
  Notice, Empty, Loading, StatCard, formatDate, money,
} from "@/components/hospital/radiology-ui";

type Tab = "overview" | "orders" | "tests" | "categories" | "appointments" | "results";
const modalities = ["X_RAY", "CT", "MRI", "ULTRASOUND", "MAMMOGRAPHY", "DOPPLER", "PET_CT", "DEXA", "FLUOROSCOPY", "OTHER"];
const emptyTest = { categoryId: "", name: "", code: "", modality: "X_RAY", bodyPart: "", description: "", contrastRequired: false, preparationInstructions: "", turnaroundTimeHours: 24, price: 0 };
const emptyOrder = { patientId: "", doctorId: "", source: "OPD", priority: "NORMAL", clinicalIndication: "", notes: "", testIds: [] as string[] };
const emptyAppointment = { orderId: "", scheduledAt: "", modality: "X_RAY", roomName: "", technicianName: "", notes: "" };
const emptyResult = { orderId: "", orderItemId: "", findings: "", impression: "", reportText: "" };

function getError(error: unknown) { return error instanceof Error ? error.message : "Something went wrong."; }
function getData<T>(response: any): T { return response?.data as T; }
function personLabel(p: PatientOption | DoctorOption) {
  return displayPerson(p) + ("uhid" in p && p.uhid ? ` · ${p.uhid}` : "");
}


type AutocompleteOption = { id: string; label: string };

function AutocompleteField({
  label,
  value,
  onChange,
  items,
  placeholder,
  required = false,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  items: AutocompleteOption[];
  placeholder: string;
  required?: boolean;
}) {
  const [searchText, setSearchText] = useState("");
  const [open, setOpen] = useState(false);

  const selectedItem = items.find((item) => item.id === value);

  useEffect(() => {
    setSearchText(selectedItem?.label || "");
  }, [selectedItem?.label, value]);

  const filteredItems = items.filter((item) =>
    item.label.toLowerCase().includes(searchText.trim().toLowerCase())
  );

  function selectItem(item: AutocompleteOption) {
    onChange(item.id);
    setSearchText(item.label);
    setOpen(false);
  }

  return (
    <Field label={label}>
      <div className="relative">
        <input
          type="text"
          role="combobox"
          aria-expanded={open}
          aria-autocomplete="list"
          autoComplete="off"
          required={required && !value}
          className={inputClass}
          value={searchText}
          placeholder={placeholder}
          onFocus={() => setOpen(true)}
          onChange={(event) => {
            setSearchText(event.target.value);
            setOpen(true);
            if (value) onChange("");
          }}
          onBlur={() => setOpen(false)}
        />

        {open && (
          <div
            role="listbox"
            onMouseDown={(event) => event.preventDefault()}
            className="absolute z-50 mt-1 max-h-60 w-full overflow-y-auto rounded-xl border border-slate-200 bg-white py-1 shadow-xl"
          >
            {filteredItems.length > 0 ? (
              filteredItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  role="option"
                  aria-selected={item.id === value}
                  onClick={() => selectItem(item)}
                  className={`block w-full px-3.5 py-2.5 text-left text-sm transition hover:bg-emerald-50 ${item.id === value
                    ? "bg-emerald-50 font-semibold text-emerald-700"
                    : "text-slate-700"
                    }`}
                >
                  {item.label}
                </button>
              ))
            ) : (
              <p className="px-3.5 py-3 text-sm text-slate-500">
                No matching {label.toLowerCase()} found.
              </p>
            )}
          </div>
        )}

        {value && selectedItem && (
          <p className="mt-1 text-xs text-emerald-700">
            <span className="mr-1">✓</span> Selected
          </p>
        )}
      </div>
    </Field>
  );
}

export default function RadiologyDashboard({ initialTab = "overview" }: { initialTab?: Tab }) {
  const [tab, setTab] = useState<Tab>(initialTab);
  const [dashboard, setDashboard] = useState<any>(null);
  const [categories, setCategories] = useState<RadiologyCategory[]>([]);
  const [tests, setTests] = useState<RadiologyTest[]>([]);
  const [orders, setOrders] = useState<RadiologyOrder[]>([]);
  const [appointments, setAppointments] = useState<RadiologyAppointment[]>([]);
  const [results, setResults] = useState<RadiologyResult[]>([]);
  const [patients, setPatients] = useState<PatientOption[]>([]);
  const [doctors, setDoctors] = useState<DoctorOption[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [modal, setModal] = useState<"" | "category" | "test" | "order" | "appointment" | "result">("");
  const [categoryForm, setCategoryForm] = useState({ name: "", code: "", description: "" });
  const [testForm, setTestForm] = useState(emptyTest);
  const [orderForm, setOrderForm] = useState(emptyOrder);
  const [appointmentForm, setAppointmentForm] = useState(emptyAppointment);
  const [resultForm, setResultForm] = useState(emptyResult);

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const [dash, cats, testRes, orderRes, appointmentRes, resultRes] = await Promise.all([
        radiologyApi.dashboard(), radiologyApi.categories(),
        radiologyApi.tests({ page: 1, limit: 100, search }),
        radiologyApi.orders({ page: 1, limit: 100, search }),
        radiologyApi.appointments({ page: 1, limit: 100 }),
        radiologyApi.results({ page: 1, limit: 100 }),
      ]);
      setDashboard(getData<any>(dash));
      setCategories(unwrapRadiologyList<RadiologyCategory>(cats));
      setTests(unwrapRadiologyList<RadiologyTest>(testRes));
      setOrders(unwrapRadiologyList<RadiologyOrder>(orderRes));
      setAppointments(unwrapRadiologyList<RadiologyAppointment>(appointmentRes));
      setResults(unwrapRadiologyList<RadiologyResult>(resultRes));
    } catch (e) { setError(getError(e)); }
    finally { setLoading(false); }
  }, [search]);

  useEffect(() => { void load(); }, [load]);

  useEffect(() => {
    const token = localStorage.getItem("pharmaos_token");
    if (!token) { window.location.href = "/login"; return; }
    const headers = { Authorization: `Bearer ${token}` };
    Promise.all([
      fetch(`${API_URL}/hospital/patients?page=1&limit=100`, { headers, cache: "no-store" }).then(r => r.json()),
      fetch(`${API_URL}/hospital/doctors?page=1&limit=100`, { headers, cache: "no-store" }).then(r => r.json()),
    ]).then(([p, d]) => {
      setPatients(unwrapRadiologyList<PatientOption>(p));
      setDoctors(unwrapRadiologyList<DoctorOption>(d));
    }).catch(() => undefined);
  }, []);

  const summary = dashboard?.summary || {};
  const patientOptions = useMemo(() => patients.map(p => ({ id: p._id, label: personLabel(p) })), [patients]);
  const doctorOptions = useMemo(() => doctors.map(d => ({ id: d._id, label: `Dr. ${displayPerson(d)}` })), [doctors]);

  async function submit(e: FormEvent) {
    e.preventDefault(); setSaving(true); setError(""); setSuccess("");
    try {
      if (modal === "category") {
        await radiologyApi.createCategory(categoryForm);
        setSuccess("Radiology category created.");
      } else if (modal === "test") {
        await radiologyApi.createTest(testForm);
        setSuccess("Imaging test created.");
      } else if (modal === "order") {
        if (!orderForm.testIds.length) throw new Error("Select at least one imaging test.");
        await radiologyApi.createOrder({
          patientId: orderForm.patientId, doctorId: orderForm.doctorId || undefined,
          source: orderForm.source, priority: orderForm.priority,
          clinicalIndication: orderForm.clinicalIndication, notes: orderForm.notes,
          items: orderForm.testIds.map(testId => ({ testId })),
        });
        setSuccess("Radiology order created.");
      } else if (modal === "appointment") {
        await radiologyApi.createAppointment({
          ...appointmentForm,
          scheduledAt: new Date(appointmentForm.scheduledAt).toISOString(),
        });
        setSuccess("Radiology appointment scheduled.");
      } else if (modal === "result") {
        await radiologyApi.saveResult(resultForm);
        setSuccess("Radiology result saved as draft.");
      }
      setModal(""); await load();
    } catch (e) { setError(getError(e)); }
    finally { setSaving(false); }
  }

  async function updateStatus(order: RadiologyOrder, status: string) {
    try { await radiologyApi.updateOrderStatus(order._id, status); setSuccess("Order status updated."); await load(); }
    catch (e) { setError(getError(e)); }
  }

  const titleMap: Record<Tab, [string, string]> = {
    overview: ["Radiology Overview", "Imaging workflow, orders and department activity"],
    orders: ["Radiology Orders", "Create and monitor imaging requests"],
    tests: ["Imaging Tests", "Manage radiology procedures and pricing"],
    categories: ["Test Categories", "Organise imaging tests by category"],
    appointments: ["Radiology Appointments", "Schedule and manage imaging slots"],
    results: ["Radiology Results", "Review findings and finalize reports"],
  };
  const [title, description] = titleMap[tab];

  return (
    <PageShell title={title} description={description}>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input className={`${inputClass} pl-9`} value={search} onChange={e => setSearch(e.target.value)} placeholder="Search orders or tests..." />
        </div>
        <div className="flex flex-wrap gap-2">
          <button className={secondaryButtonClass} onClick={() => void load()}><RefreshCw className="h-4 w-4" />Refresh</button>
          {tab === "categories" && <button className={buttonClass} onClick={() => setModal("category")}><Plus className="h-4 w-4" />Add Category</button>}
          {tab === "tests" && <button className={buttonClass} onClick={() => setModal("test")}><Plus className="h-4 w-4" />Add Test</button>}
          {tab === "orders" && <button className={buttonClass} onClick={() => setModal("order")}><Plus className="h-4 w-4" />New Order</button>}
          {tab === "appointments" && <button className={buttonClass} onClick={() => setModal("appointment")}><Plus className="h-4 w-4" />Schedule</button>}
          {tab === "results" && <button className={buttonClass} onClick={() => setModal("result")}><Plus className="h-4 w-4" />Add Result</button>}
        </div>
      </div>

      {error && <Notice>{error}</Notice>}
      {success && <Notice type="success">{success}</Notice>}

      <div className="flex gap-2 overflow-x-auto pb-1">
        {(["overview", "orders", "tests", "categories", "appointments", "results"] as Tab[]).map(item => (
          <button key={item} onClick={() => setTab(item)} className={`shrink-0 rounded-xl px-4 py-2 text-sm font-semibold capitalize ${tab === item ? "bg-emerald-600 text-white" : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"}`}>{item === "tests" ? "Imaging Tests" : item}</button>
        ))}
      </div>

      {loading ? <Loading /> : tab === "overview" ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <StatCard label="Active Imaging Tests" value={summary.totalTests ?? tests.length} detail="Available test catalogue" icon={ScanLine} />
            <StatCard label="Test Categories" value={summary.totalCategories ?? categories.length} detail="Active categories" icon={Activity} />
            <StatCard label="Today's Orders" value={summary.todayOrders ?? 0} detail="Orders created today" icon={ClipboardList} />
            <StatCard label="Pending Orders" value={summary.pendingOrders ?? 0} detail="Awaiting completion" icon={CalendarClock} />
            <StatCard label="Completed Orders" value={summary.completedOrders ?? 0} detail="Completed to date" icon={CheckCircle2} />
            <StatCard label="Today's Appointments" value={summary.todayAppointments ?? 0} detail="Scheduled today" icon={Stethoscope} />
          </div>
          <Panel title="Recent Radiology Orders" description="Latest imaging requests">
            <OrderTable orders={orders.slice(0, 8)} onStatus={updateStatus} />
          </Panel>
        </>
      ) : tab === "categories" ? (
        <Panel title="Radiology Categories" description={`${categories.length} categories configured`}>
          {categories.length ? <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{categories.map(c => <div key={c._id} className="rounded-xl border border-slate-200 p-4">
            <div className="flex items-start justify-between"><div><p className="font-semibold text-slate-900">{c.name}</p><p className="mt-1 text-xs text-slate-500">{c.code || "No code"}</p></div><span className={`rounded-full px-2 py-1 text-xs ${c.isActive ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"}`}>{c.isActive ? "Active" : "Inactive"}</span></div>
            <p className="mt-3 text-sm text-slate-500">{c.description || "No description"}</p>
            <button className="mt-4 text-sm font-semibold text-emerald-700" onClick={async () => { try { await radiologyApi.updateCategory(c._id, { isActive: !c.isActive }); await load(); } catch (e) { setError(getError(e)); } }}>{c.isActive ? "Deactivate" : "Activate"}</button>
          </div>)}</div> : <Empty>No radiology categories yet.</Empty>}
        </Panel>
      ) : tab === "tests" ? (
        <Panel title="Imaging Test Catalogue" description={`${tests.length} tests`}>
          {tests.length ? <div className="overflow-x-auto"><table className="w-full min-w-[760px] text-left text-sm"><thead className="text-xs uppercase text-slate-500"><tr><th className="pb-3">Test</th><th className="pb-3">Code</th><th className="pb-3">Modality</th><th className="pb-3">Body Part</th><th className="pb-3">Turnaround</th><th className="pb-3 text-right">Price</th><th className="pb-3">Status</th></tr></thead><tbody className="divide-y divide-slate-100">{tests.map(t => <tr key={t._id}><td className="py-3 font-medium text-slate-800">{t.name}</td><td className="py-3 text-slate-500">{t.code}</td><td className="py-3">{t.modality.replaceAll("_", " ")}</td><td className="py-3">{t.bodyPart || "—"}</td><td className="py-3">{t.turnaroundTimeHours} hrs</td><td className="py-3 text-right font-semibold">{money(t.price)}</td><td className="py-3"><span className="rounded-full bg-emerald-50 px-2 py-1 text-xs text-emerald-700">{t.isActive ? "Active" : "Inactive"}</span></td></tr>)}</tbody></table></div> : <Empty>No imaging tests found.</Empty>}
        </Panel>
      ) : tab === "orders" ? (
        <Panel title="Radiology Orders" description={`${orders.length} orders`}>
          <OrderTable orders={orders} onStatus={updateStatus} />
        </Panel>
      ) : tab === "appointments" ? (
        <Panel title="Appointments" description={`${appointments.length} scheduled appointments`}>
          {appointments.length ? <div className="overflow-x-auto"><table className="w-full min-w-[720px] text-left text-sm"><thead className="text-xs uppercase text-slate-500"><tr><th className="pb-3">Appointment</th><th className="pb-3">Patient</th><th className="pb-3">Date & Time</th><th className="pb-3">Modality</th><th className="pb-3">Room / Technician</th><th className="pb-3">Status</th></tr></thead><tbody className="divide-y divide-slate-100">{appointments.map(a => <tr key={a._id}><td className="py-3 font-semibold">{a.appointmentNumber}</td><td className="py-3">{a.patientName}</td><td className="py-3">{formatDate(a.scheduledAt)}</td><td className="py-3">{a.modality}</td><td className="py-3">{[a.roomName, a.technicianName].filter(Boolean).join(" / ") || "—"}</td><td className="py-3"><span className="rounded-full bg-blue-50 px-2 py-1 text-xs text-blue-700">{a.status}</span></td></tr>)}</tbody></table></div> : <Empty>No appointments scheduled.</Empty>}
        </Panel>
      ) : (
        <Panel title="Radiology Results" description={`${results.length} result records`}>
          {results.length ? <div className="space-y-3">{results.map(r => <div key={r._id} className="rounded-xl border border-slate-200 p-4"><div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between"><div><p className="font-semibold text-slate-900">{r.testName}</p><p className="mt-1 text-sm text-slate-500">{r.patientName} · {formatDate(r.createdAt)}</p></div><span className={`w-fit rounded-full px-2 py-1 text-xs ${r.status === "FINAL" ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>{r.status}</span></div><p className="mt-3 text-sm text-slate-700"><b>Impression:</b> {r.impression || "Not entered"}</p><p className="mt-1 line-clamp-2 text-sm text-slate-500">{r.findings || r.reportText || "No findings entered."}</p>{r.status !== "FINAL" && <button className="mt-3 text-sm font-semibold text-emerald-700" onClick={async () => { try { await radiologyApi.finalizeResult(r._id); setSuccess("Result finalized."); await load(); } catch (e) { setError(getError(e)); } }}>Finalize report</button>}</div>)}</div> : <Empty>No radiology results found.</Empty>}
        </Panel>
      )}

      {modal && <Modal title={{ category: "Add Radiology Category", test: "Add Imaging Test", order: "Create Radiology Order", appointment: "Schedule Radiology Appointment", result: "Enter Radiology Result" }[modal]} onClose={() => setModal("")}>
        <form onSubmit={submit} className="space-y-4">
          {modal === "category" && <>
            <Field label="Category Name"><input required className={inputClass} value={categoryForm.name} onChange={e => setCategoryForm({ ...categoryForm, name: e.target.value })} placeholder="e.g. CT Scan" /></Field>
            <Field label="Category Code"><input className={inputClass} value={categoryForm.code} onChange={e => setCategoryForm({ ...categoryForm, code: e.target.value })} placeholder="CT" /></Field>
            <Field label="Description"><textarea className={inputClass} rows={3} value={categoryForm.description} onChange={e => setCategoryForm({ ...categoryForm, description: e.target.value })} /></Field>
          </>}
          {modal === "test" && <>
            <Field label="Test Name"><input required className={inputClass} value={testForm.name} onChange={e => setTestForm({ ...testForm, name: e.target.value })} /></Field>
            <div className="grid gap-4 sm:grid-cols-2"><Field label="Test Code"><input required className={inputClass} value={testForm.code} onChange={e => setTestForm({ ...testForm, code: e.target.value })} /></Field><Field label="Category"><select required className={inputClass} value={testForm.categoryId} onChange={e => setTestForm({ ...testForm, categoryId: e.target.value })}><option value="">Select category</option>{categories.filter(c => c.isActive).map(c => <option key={c._id} value={c._id}>{c.name}</option>)}</select></Field></div>
            <div className="grid gap-4 sm:grid-cols-2"><Field label="Modality"><select className={inputClass} value={testForm.modality} onChange={e => setTestForm({ ...testForm, modality: e.target.value })}>{modalities.map(m => <option key={m} value={m}>{m.replaceAll("_", " ")}</option>)}</select></Field><Field label="Body Part"><input className={inputClass} value={testForm.bodyPart} onChange={e => setTestForm({ ...testForm, bodyPart: e.target.value })} /></Field></div>
            <div className="grid gap-4 sm:grid-cols-2"><Field label="Price (₹)"><input type="number" min="0" required className={inputClass} value={testForm.price} onChange={e => setTestForm({ ...testForm, price: Number(e.target.value) })} /></Field><Field label="Turnaround (hours)"><input type="number" min="1" className={inputClass} value={testForm.turnaroundTimeHours} onChange={e => setTestForm({ ...testForm, turnaroundTimeHours: Number(e.target.value) })} /></Field></div>
            <Field label="Preparation Instructions"><textarea className={inputClass} rows={2} value={testForm.preparationInstructions} onChange={e => setTestForm({ ...testForm, preparationInstructions: e.target.value })} /></Field>
            <label className="flex items-center gap-2 text-sm text-slate-700"><input type="checkbox" checked={testForm.contrastRequired} onChange={e => setTestForm({ ...testForm, contrastRequired: e.target.checked })} /> Contrast required</label>
          </>}
          {modal === "order" && <>
            <AutocompleteField
              label="Patient"
              value={orderForm.patientId}
              onChange={(value) => setOrderForm({ ...orderForm, patientId: value })}
              items={patientOptions}
              placeholder="Search patient name or UHID..."
              required
            />
            <AutocompleteField
              label="Referring Doctor"
              value={orderForm.doctorId}
              onChange={(value) => setOrderForm({ ...orderForm, doctorId: value })}
              items={doctorOptions}
              placeholder="Search doctor name..."
            />
            <div className="grid gap-4 sm:grid-cols-2"><Field label="Source"><select className={inputClass} value={orderForm.source} onChange={e => setOrderForm({ ...orderForm, source: e.target.value })}>{["OPD", "IPD", "EMERGENCY", "WALK_IN"].map(x => <option key={x}>{x}</option>)}</select></Field><Field label="Priority"><select className={inputClass} value={orderForm.priority} onChange={e => setOrderForm({ ...orderForm, priority: e.target.value })}>{["NORMAL", "URGENT", "STAT"].map(x => <option key={x}>{x}</option>)}</select></Field></div>
            <Field label="Select Imaging Tests"><div className="max-h-44 space-y-2 overflow-y-auto rounded-xl border border-slate-200 p-3">{tests.filter(t => t.isActive).map(t => <label key={t._id} className="flex items-center justify-between gap-3 text-sm"><span><input type="checkbox" className="mr-2" checked={orderForm.testIds.includes(t._id)} onChange={e => setOrderForm({ ...orderForm, testIds: e.target.checked ? [...orderForm.testIds, t._id] : orderForm.testIds.filter(id => id !== t._id) })} />{t.name} <span className="text-xs text-slate-400">({t.modality})</span></span><b>{money(t.price)}</b></label>)}</div></Field>
            <Field label="Clinical Indication"><textarea className={inputClass} rows={2} value={orderForm.clinicalIndication} onChange={e => setOrderForm({ ...orderForm, clinicalIndication: e.target.value })} /></Field>
            <Field label="Notes"><textarea className={inputClass} rows={2} value={orderForm.notes} onChange={e => setOrderForm({ ...orderForm, notes: e.target.value })} /></Field>
          </>}
          {modal === "appointment" && <>
            <Field label="Radiology Order"><select required className={inputClass} value={appointmentForm.orderId} onChange={e => { const o = orders.find(x => x._id === e.target.value); setAppointmentForm({ ...appointmentForm, orderId: e.target.value, modality: o?.items?.[0]?.modality || "X_RAY" }); }}><option value="">Select order</option>{orders.filter(o => !["COMPLETED", "CANCELLED"].includes(o.status)).map(o => <option key={o._id} value={o._id}>{o.orderNumber} · {o.patientName}</option>)}</select></Field>
            <Field label="Date & Time"><input required type="datetime-local" className={inputClass} value={appointmentForm.scheduledAt} onChange={e => setAppointmentForm({ ...appointmentForm, scheduledAt: e.target.value })} /></Field>
            <div className="grid gap-4 sm:grid-cols-2"><Field label="Modality"><select className={inputClass} value={appointmentForm.modality} onChange={e => setAppointmentForm({ ...appointmentForm, modality: e.target.value })}>{modalities.map(m => <option key={m}>{m}</option>)}</select></Field><Field label="Room"><input className={inputClass} value={appointmentForm.roomName} onChange={e => setAppointmentForm({ ...appointmentForm, roomName: e.target.value })} /></Field></div>
            <Field label="Technician"><input className={inputClass} value={appointmentForm.technicianName} onChange={e => setAppointmentForm({ ...appointmentForm, technicianName: e.target.value })} /></Field>
          </>}
          {modal === "result" && <>
            <Field label="Radiology Order"><select required className={inputClass} value={resultForm.orderId} onChange={e => setResultForm({ ...resultForm, orderId: e.target.value, orderItemId: "" })}><option value="">Select order</option>{orders.filter(o => !["CANCELLED"].includes(o.status)).map(o => <option key={o._id} value={o._id}>{o.orderNumber} · {o.patientName}</option>)}</select></Field>
            <Field label="Order Test"><select required className={inputClass} value={resultForm.orderItemId} onChange={e => setResultForm({ ...resultForm, orderItemId: e.target.value })}><option value="">Select test</option>{orders.find(o => o._id === resultForm.orderId)?.items?.map(i => <option key={i._id} value={i._id}>{i.testName}</option>)}</select></Field>
            <Field label="Findings"><textarea rows={3} className={inputClass} value={resultForm.findings} onChange={e => setResultForm({ ...resultForm, findings: e.target.value })} /></Field>
            <Field label="Impression"><textarea rows={2} className={inputClass} value={resultForm.impression} onChange={e => setResultForm({ ...resultForm, impression: e.target.value })} /></Field>
            <Field label="Full Report"><textarea rows={3} className={inputClass} value={resultForm.reportText} onChange={e => setResultForm({ ...resultForm, reportText: e.target.value })} /></Field>
          </>}
          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4"><button type="button" className={secondaryButtonClass} onClick={() => setModal("")}>Cancel</button><button disabled={saving} className={buttonClass}>{saving ? "Saving..." : "Save"}</button></div>
        </form>
      </Modal>}
    </PageShell>
  );
}

function OrderTable({ orders, onStatus }: { orders: RadiologyOrder[]; onStatus: (order: RadiologyOrder, status: string) => void }) {
  if (!orders.length) return <Empty>No radiology orders found.</Empty>;
  return <div className="overflow-x-auto"><table className="w-full min-w-[850px] text-left text-sm"><thead className="text-xs uppercase text-slate-500"><tr><th className="pb-3">Order</th><th className="pb-3">Patient</th><th className="pb-3">Tests</th><th className="pb-3">Priority</th><th className="pb-3">Date</th><th className="pb-3 text-right">Amount</th><th className="pb-3">Status</th></tr></thead><tbody className="divide-y divide-slate-100">{orders.map(o => <tr key={o._id}><td className="py-3 font-semibold text-slate-900">{o.orderNumber}</td><td className="py-3">{o.patientName}<span className="block text-xs text-slate-400">{o.patientCode}</span></td><td className="py-3">{o.items?.map(i => i.testName).join(", ") || "—"}</td><td className="py-3"><span className={`rounded-full px-2 py-1 text-xs ${o.priority === "STAT" ? "bg-rose-50 text-rose-700" : o.priority === "URGENT" ? "bg-amber-50 text-amber-700" : "bg-slate-100 text-slate-600"}`}>{o.priority}</span></td><td className="py-3">{formatDate(o.createdAt)}</td><td className="py-3 text-right font-semibold">{money(o.totalAmount)}</td><td className="py-3"><select aria-label={`Update status for ${o.orderNumber}`} disabled={["COMPLETED", "CANCELLED"].includes(o.status)} value={o.status} onChange={e => onStatus(o, e.target.value)} className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs"><option>ORDERED</option><option>SCHEDULED</option><option>ARRIVED</option><option>IN_PROGRESS</option><option>COMPLETED</option><option>CANCELLED</option></select></td></tr>)}</tbody></table></div>;
}

function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}>
    <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
      <div className="sticky top-0 flex items-center justify-between border-b border-slate-100 bg-white px-5 py-4"><h2 className="font-semibold text-slate-900">{title}</h2><button onClick={onClose} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"><X className="h-5 w-5" /></button></div>
      <div className="p-5">{children}</div>
    </div>
  </div>;
}
