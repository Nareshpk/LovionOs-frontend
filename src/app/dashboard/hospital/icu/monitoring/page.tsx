"use client";
import { useEffect,useState } from "react";
import { Activity, Plus } from "lucide-react";
import { icuApi } from "@/lib/icu-api";
import { Button,Cell,Empty,ErrorMessage,Field,Loading,Panel,SelectField,Table } from "@/components/icu/IcuUI";

export default function IcuMonitoringPage(){
 const [admissions,setAdmissions]=useState<any[]>([]);const [selected,setSelected]=useState("");const [items,setItems]=useState<any[]>([]);const [error,setError]=useState("");const [loading,setLoading]=useState(true);const [show,setShow]=useState(false);const [saving,setSaving]=useState(false);
 const [form,setForm]=useState<any>({type:"VITALS",systolicBP:"",diastolicBP:"",pulse:"",temperature:"",spo2:"",respiratoryRate:"",bloodGlucose:"",painScore:"",note:""});
 async function loadAdmissions(){try{const r=await icuApi.admissions("?status=ACTIVE");setAdmissions(r.items||[]);if(r.items?.[0])setSelected(r.items[0]._id);}catch(e:any){setError(e.message);}finally{setLoading(false);}}
 async function loadObservations(id:string){if(!id){setItems([]);return;}try{const r=await icuApi.observations(id);setItems(r.items||[]);}catch(e:any){setError(e.message);}}
 useEffect(()=>{loadAdmissions();},[]);useEffect(()=>{if(selected)loadObservations(selected);},[selected]);
 async function submit(e:React.FormEvent){e.preventDefault();setSaving(true);try{const body:any={admissionId:selected,type:form.type,note:form.note};["systolicBP","diastolicBP","pulse","temperature","spo2","respiratoryRate","bloodGlucose","painScore"].forEach(k=>{if(form[k]!=="")body[k]=Number(form[k]);});await icuApi.createObservation(body);setShow(false);await loadObservations(selected);}catch(e:any){setError(e.message);}finally{setSaving(false);}}
 if(loading)return <Loading/>;
 return <div className="space-y-5">{error&&<ErrorMessage message={error}/>}<Panel title="Select ICU Patient"><SelectField label="Active ICU Admission" value={selected} onChange={(e:any)=>setSelected(e.target.value)}><option value="">Select patient</option>{admissions.map(a=><option key={a._id} value={a._id}>{a.patientId?.fullName||a.patientId?.patientName||a.patientId?.firstName||a.patientId?.uhid||a._id} — {a.bedId?.bedNumber||"Bed"}</option>)}</SelectField></Panel>
 <div className="flex justify-end"><Button onClick={()=>setShow(!show)} disabled={!selected}><Plus className="h-4 w-4"/> Record Vitals</Button></div>
 {show&&<Panel title="New Patient Observation"><form onSubmit={submit} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
 <SelectField label="Record Type" value={form.type} onChange={(e:any)=>setForm({...form,type:e.target.value})}><option>VITALS</option><option>NURSING_NOTE</option><option>CLINICAL_EVENT</option></SelectField>
 {([["systolicBP","Systolic BP"],["diastolicBP","Diastolic BP"],["pulse","Pulse (bpm)"],["temperature","Temperature (°C)"],["spo2","SpO₂ (%)"],["respiratoryRate","Respiratory Rate"],["bloodGlucose","Blood Glucose"],["painScore","Pain Score"]] as any[]).map(([key,label])=><Field key={key} label={label} type="number" step="any" value={form[key]} onChange={(e:any)=>setForm({...form,[key]:e.target.value})}/>)}
 <div className="sm:col-span-2 lg:col-span-4"><Field label="Clinical Note" value={form.note} onChange={(e:any)=>setForm({...form,note:e.target.value})}/></div><div className="flex gap-2"><Button disabled={saving}>{saving?"Saving...":"Save Observation"}</Button><Button type="button" variant="secondary" onClick={()=>setShow(false)}>Cancel</Button></div>
 </form></Panel>}
 <Panel title="Observation History">{items.length?<Table headers={["Recorded At","BP","Pulse","Temp","SpO₂","Resp. Rate","Note"]}>{items.map(i=><tr key={i._id}><Cell>{new Date(i.recordedAt||i.createdAt).toLocaleString()}</Cell><Cell>{i.systolicBP??"—"}/{i.diastolicBP??"—"}</Cell><Cell>{i.pulse??"—"}</Cell><Cell>{i.temperature??"—"}</Cell><Cell>{i.spo2??"—"}</Cell><Cell>{i.respiratoryRate??"—"}</Cell><Cell>{i.note||"—"}</Cell></tr>)}</Table>:<Empty>Select an active admission to view observations.</Empty>}</Panel>
 </div>;
}
