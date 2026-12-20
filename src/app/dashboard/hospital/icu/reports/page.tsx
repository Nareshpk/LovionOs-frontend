"use client";
import { useEffect,useState } from "react";
import { Download, RefreshCw } from "lucide-react";
import { icuApi,patientName } from "@/lib/icu-api";
import { Button,Cell,Empty,ErrorMessage,Loading,Panel,Table } from "@/components/icu/IcuUI";

export default function IcuReportsPage(){
 const [items,setItems]=useState<any[]>([]);const [loading,setLoading]=useState(true);const [error,setError]=useState("");
 async function load(){try{setError("");const r=await icuApi.admissions();setItems(r.items||[]);}catch(e:any){setError(e.message);}finally{setLoading(false);}}
 useEffect(()=>{load();},[]);
 function exportCsv(){const rows=[["Patient","Bed","Diagnosis","Acuity","Status","Admitted At","Discharged At"],...items.map(a=>[patientName(a.patientId),a.bedId?.bedNumber||"",a.diagnosis,a.acuity,a.status,a.admittedAt||"",a.dischargedAt||""])];const csv=rows.map(row=>row.map(v=>`"${String(v??"").replace(/"/g,'""')}"`).join(",")).join("\n");const blob=new Blob([csv],{type:"text/csv;charset=utf-8;"});const url=URL.createObjectURL(blob);const link=document.createElement("a");link.href=url;link.download="icu-admissions-report.csv";link.click();URL.revokeObjectURL(url);}
 return <div className="space-y-5">{error&&<ErrorMessage message={error}/>}<div className="flex justify-end gap-2"><Button variant="secondary" onClick={load}><RefreshCw className="h-4 w-4"/> Refresh</Button><Button onClick={exportCsv} disabled={!items.length}><Download className="h-4 w-4"/> Export CSV</Button></div><Panel title="ICU Admission Report">{loading?<Loading/>:items.length?<Table headers={["Patient","Bed","Diagnosis","Acuity","Status","Admitted At"]}>{items.map(a=><tr key={a._id}><Cell>{patientName(a.patientId)}</Cell><Cell>{a.bedId?.bedNumber||"—"}</Cell><Cell>{a.diagnosis}</Cell><Cell>{a.acuity}</Cell><Cell>{a.status}</Cell><Cell>{a.admittedAt?new Date(a.admittedAt).toLocaleString():"—"}</Cell></tr>)}</Table>:<Empty>No ICU admissions found.</Empty>}</Panel></div>;
}
