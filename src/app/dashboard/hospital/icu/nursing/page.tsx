"use client";
import { useEffect,useState } from "react";
import { Plus } from "lucide-react";
import { icuApi } from "@/lib/icu-api";
import { Button,Cell,Empty,ErrorMessage,Field,Loading,Panel,SelectField,Table,TextArea } from "@/components/icu/IcuUI";

export default function IcuNursingPage(){
 const [admissions,setAdmissions]=useState<any[]>([]);const [selected,setSelected]=useState("");const [items,setItems]=useState<any[]>([]);const [error,setError]=useState("");const [show,setShow]=useState(false);const [note,setNote]=useState("");const [category,setCategory]=useState("GENERAL");
 async function load(){try{const r=await icuApi.admissions("?status=ACTIVE");setAdmissions(r.items||[]);if(!selected&&r.items?.[0])setSelected(r.items[0]._id);}catch(e:any){setError(e.message);}}
 async function loadRecords(id:string){try{const r=await icuApi.nursingRecords(id);setItems(r.items||[]);}catch(e:any){setError(e.message);}}
 useEffect(()=>{load();},[]);useEffect(()=>{if(selected)loadRecords(selected);},[selected]);
 async function submit(e:React.FormEvent){e.preventDefault();try{await icuApi.createNursingRecord({admissionId:selected,category,note});setNote("");setShow(false);await loadRecords(selected);}catch(e:any){setError(e.message);}}
 return <div className="space-y-5">{error&&<ErrorMessage message={error}/>}<Panel title="Select Patient"><SelectField label="Active ICU Admission" value={selected} onChange={(e:any)=>setSelected(e.target.value)}><option value="">Select</option>{admissions.map(a=><option key={a._id} value={a._id}>{a.patientId?.fullName||a.patientId?.firstName||a._id} - {a.bedId?.bedNumber}</option>)}</SelectField></Panel><div className="flex justify-end"><Button disabled={!selected} onClick={()=>setShow(!show)}><Plus className="h-4 w-4"/> Add Nursing Record</Button></div>
 {show&&<Panel title="New Nursing Record"><form onSubmit={submit} className="space-y-3"><SelectField label="Category" value={category} onChange={(e:any)=>setCategory(e.target.value)}><option>GENERAL</option><option>ASSESSMENT</option><option>CARE_PLAN</option><option>HANDOVER</option><option>INCIDENT</option></SelectField><TextArea label="Nursing Note" rows={4} value={note} onChange={(e:any)=>setNote(e.target.value)} required/><Button>Save Record</Button></form></Panel>}
 <Panel title="Nursing Record History">{items.length?<Table headers={["Date","Category","Nursing Note"]}>{items.map(i=><tr key={i._id}><Cell>{new Date(i.recordedAt||i.createdAt).toLocaleString()}</Cell><Cell>{i.category}</Cell><Cell>{i.note}</Cell></tr>)}</Table>:<Empty>No nursing records for this admission.</Empty>}</Panel></div>;
}
