"use client";
import { useCallback,useEffect,useState } from "react";
import { Activity,AlertTriangle,BedDouble,CalendarDays,IndianRupee,Pill,RefreshCw,Stethoscope,Users,Wallet } from "lucide-react";
import { Area,AreaChart,Bar,BarChart,CartesianGrid,Cell,Legend,Pie,PieChart,ResponsiveContainer,Tooltip,XAxis,YAxis } from "recharts";
import { AnalyticsData,getHospitalAnalytics } from "@/lib/analytics-api";

const today=()=>new Date().toISOString().slice(0,10);
const ago=(n:number)=>{const d=new Date();d.setDate(d.getDate()-n);return d.toISOString().slice(0,10);};
const fmt=(n:number)=>new Intl.NumberFormat("en-IN").format(n||0);
const money=(n:number)=>new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR",maximumFractionDigits:0}).format(n||0);

function Metric({title,value,change,Icon,sub}:{title:string;value:string;change?:number;Icon:any;sub?:string}){
 return <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
  <div className="flex justify-between gap-3"><div><p className="text-sm text-slate-500">{title}</p><p className="mt-2 text-2xl font-bold text-slate-900">{value}</p></div>
   <span className="rounded-xl bg-emerald-50 p-3 text-emerald-700"><Icon size={21}/></span></div>
  <p className="mt-4 text-xs text-slate-500">{change!==undefined?<span className={change>=0?"font-semibold text-emerald-700":"font-semibold text-rose-600"}>{change>=0?"+":""}{change}% vs previous period</span>:sub}</p>
 </div>;
}
function Panel({title,subtitle,children}:{title:string;subtitle?:string;children:React.ReactNode}){
 return <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="mb-5"><h2 className="font-semibold text-slate-900">{title}</h2>{subtitle&&<p className="mt-1 text-xs text-slate-500">{subtitle}</p>}</div>{children}</section>;
}
export default function HospitalAnalytics(){
 const [from,setFrom]=useState(ago(29)),[to,setTo]=useState(today());
 const [data,setData]=useState<AnalyticsData|null>(null),[loading,setLoading]=useState(true),[refreshing,setRefreshing]=useState(false),[error,setError]=useState("");
 const load=useCallback(async(refresh=false)=>{try{refresh?setRefreshing(true):setLoading(true);setError("");setData(await getHospitalAnalytics(from,to));}
 catch(e){setError(e instanceof Error?e.message:"Unable to load analytics");}finally{setLoading(false);setRefreshing(false);}},[from,to]);
 useEffect(()=>{void load();},[load]);
 if(loading)return <div className="grid min-h-96 place-items-center text-sm text-slate-500">Loading hospital analytics...</div>;
 const revenue=(data?.dailyRevenue||[]).map(x=>({...x,label:new Date(`${x.date}T00:00:00`).toLocaleDateString("en-IN",{day:"2-digit",month:"short"})}));
 const bedColors=["#059669","#0ea5e9","#f59e0b","#94a3b8","#e11d48"];
 return <div className="space-y-6">
  <header className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
   <div><p className="flex items-center gap-2 text-sm font-semibold text-emerald-700"><Activity size={16}/> HOSPITAL INTELLIGENCE</p><h1 className="mt-2 text-2xl font-bold text-slate-900">Hospital Analytics</h1><p className="mt-1 text-sm text-slate-500">Monitor hospital performance, revenue and operations.</p></div>
   <div className="flex flex-wrap items-end gap-2"><label className="text-xs text-slate-500">From<input type="date" value={from} max={to} onChange={e=>setFrom(e.target.value)} className="mt-1 block rounded-lg border border-slate-200 px-3 py-2 text-sm"/></label>
    <label className="text-xs text-slate-500">To<input type="date" value={to} min={from} max={today()} onChange={e=>setTo(e.target.value)} className="mt-1 block rounded-lg border border-slate-200 px-3 py-2 text-sm"/></label>
    <button onClick={()=>void load(true)} disabled={refreshing} className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"><RefreshCw size={15} className={refreshing?"animate-spin":""}/>Refresh</button>
   </div>
  </header>
  <div className="flex flex-wrap gap-2">{[{label:"7 Days",days:6},{label:"30 Days",days:29},{label:"90 Days",days:89},{label:"6 Months",days:179}].map(p=><button key={p.label} onClick={()=>{setFrom(ago(p.days));setTo(today());}} className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 hover:border-emerald-600 hover:text-emerald-700">{p.label}</button>)}</div>
  {error&&<div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700"><AlertTriangle size={18}/>{error}<button onClick={()=>void load()} className="ml-auto underline">Retry</button></div>}
  {data&&<>
   <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
    <Metric title="Total Patients" value={fmt(data.kpis.totalPatients)} change={data.kpis.patientGrowth} Icon={Users} sub={`${fmt(data.kpis.newPatients)} new in period`}/>
    <Metric title="OPD Visits" value={fmt(data.kpis.opdVisits)} change={data.kpis.opdGrowth} Icon={Stethoscope}/>
    <Metric title="IPD Admissions" value={fmt(data.kpis.admissions)} change={data.kpis.admissionGrowth} Icon={BedDouble} sub={`${fmt(data.kpis.discharges)} discharged`}/>
    <Metric title="Collected Revenue" value={money(data.kpis.collected)} change={data.kpis.revenueGrowth} Icon={IndianRupee}/>
   </div>
   <div className="grid gap-4 xl:grid-cols-3">
    <div className="xl:col-span-2"><Panel title="Revenue Trend" subtitle="Billed amount vs collected amount"><div className="h-72"><ResponsiveContainer width="100%" height="100%"><AreaChart data={revenue}><defs><linearGradient id="revenueFill" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#059669" stopOpacity={.22}/><stop offset="95%" stopColor="#059669" stopOpacity={0}/></linearGradient></defs><CartesianGrid strokeDasharray="3 3" vertical={false}/><XAxis dataKey="label" tick={{fontSize:11}}/><YAxis tick={{fontSize:11}} tickFormatter={v=>`₹${Number(v)/1000}k`}/><Tooltip formatter={(v:any)=>money(Number(v))}/><Area type="monotone" dataKey="billed" name="Billed" stroke="#0ea5e9" fill="#0ea5e9" fillOpacity={.08}/><Area type="monotone" dataKey="collected" name="Collected" stroke="#059669" fill="url(#revenueFill)" strokeWidth={2}/><Legend/></AreaChart></ResponsiveContainer></div></Panel></div>
    <Panel title="Revenue Summary" subtitle="Selected date range"><div className="space-y-5">{[["Total Billed",data.kpis.billed,"text-slate-900"],["Collected",data.kpis.collected,"text-emerald-700"],["Outstanding",data.kpis.outstanding,"text-amber-700"]].map(([label,value,color])=><div key={String(label)}><p className="text-xs text-slate-500">{label}</p><p className={`mt-1 text-xl font-bold ${color}`}>{money(Number(value))}</p></div>)}<p className="border-t pt-4 text-xs text-slate-500">{fmt(data.kpis.invoiceCount)} invoices in this period</p></div></Panel>
   </div>
   <div className="grid gap-4 xl:grid-cols-2">
    <Panel title="Bed Occupancy" subtitle="Current bed status across the hospital"><div className="grid gap-4 sm:grid-cols-2 sm:items-center"><div className="h-52"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={data.bedStatus} dataKey="count" nameKey="status" innerRadius={53} outerRadius={80} paddingAngle={3}>{data.bedStatus.map((x,i)=><Cell key={x.status} fill={bedColors[i%bedColors.length]}/>)}</Pie><Tooltip/><Legend/></PieChart></ResponsiveContainer></div><div><p className="text-3xl font-bold text-slate-900">{data.beds.occupancyRate}%</p><p className="text-xs text-slate-500">Occupancy rate</p><div className="mt-4 space-y-2 text-sm">{[["Occupied",data.beds.occupied],["Available",data.beds.available],["Reserved",data.beds.reserved],["Maintenance",data.beds.maintenance]].map(([k,v])=><div key={String(k)} className="flex justify-between"><span className="text-slate-500">{k}</span><b>{fmt(Number(v))}</b></div>)}</div><p className="mt-3 text-xs text-slate-500">Total beds: {fmt(data.beds.total)}</p></div></div></Panel>
    <Panel title="Department Performance" subtitle="OPD visits by department">{data.departments.length?<div className="h-64"><ResponsiveContainer width="100%" height="100%"><BarChart data={data.departments} layout="vertical" margin={{left:8,right:12}}><CartesianGrid strokeDasharray="3 3" horizontal={false}/><XAxis type="number"/><YAxis type="category" dataKey="department" width={105} tick={{fontSize:11}}/><Tooltip/><Bar dataKey="visits" name="OPD Visits" fill="#059669" radius={[0,6,6,0]}/></BarChart></ResponsiveContainer></div>:<p className="py-16 text-center text-sm text-slate-400">No department visits for this period.</p>}</Panel>
   </div>
   <div className="grid gap-4 md:grid-cols-2">
    <Panel title="Pharmacy Snapshot" subtitle="Current inventory indicators"><div className="grid grid-cols-2 gap-3">{[{label:"Medicine Items",value:data.pharmacy.medicineCount,Icon:Pill},{label:"Stock Units",value:data.pharmacy.stockUnits,Icon:Wallet},{label:"Low Stock Items",value:data.pharmacy.lowStock,Icon:AlertTriangle},{label:"Expired Items",value:data.pharmacy.expired,Icon:CalendarDays}].map(x=><div key={x.label} className="rounded-xl bg-slate-50 p-4"><x.Icon size={18} className="text-emerald-700"/><p className="mt-3 text-xl font-bold">{fmt(x.value)}</p><p className="mt-1 text-xs text-slate-500">{x.label}</p></div>)}</div></Panel>
    <Panel title="Appointment Status" subtitle="Appointments within selected period">{data.appointmentStatuses.length?<div className="space-y-4">{data.appointmentStatuses.map((x,i)=>{const total=data.appointmentStatuses.reduce((s,v)=>s+v.count,0);const colors=["bg-emerald-600","bg-sky-600","bg-amber-500","bg-rose-500","bg-slate-400"];return <div key={x.status}><div className="mb-1 flex justify-between text-sm"><span className="capitalize text-slate-600">{x.status.toLowerCase().replaceAll("_"," ")}</span><b>{fmt(x.count)}</b></div><div className="h-2 rounded-full bg-slate-100"><div className={`h-2 rounded-full ${colors[i%colors.length]}`} style={{width:`${total?x.count/total*100:0}%`}}/></div></div>})}</div>:<p className="py-16 text-center text-sm text-slate-400">No appointments for this period.</p>}</Panel>
   </div>
  </>}
  <p className="text-xs text-slate-400">Figures are calculated from records currently stored in PharmaOS. Verify collection and field names against your database.</p>
 </div>;
}
