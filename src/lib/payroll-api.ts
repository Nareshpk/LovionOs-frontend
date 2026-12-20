import { API_URL } from "@/lib/api";

export type PayrollStatus = "DRAFT" | "SUBMITTED" | "APPROVED" | "REJECTED" | "PAID";
export type Component = { name: string; type: "FIXED" | "PERCENTAGE"; value: number; taxable?: boolean };
export type SalaryStructurePayload = {
  staffId: string; departmentId?: string; basicSalary: number;
  allowances: Component[]; deductions: Component[];
  pfEnabled: boolean; pfPercentage: number; esiEnabled: boolean; esiPercentage: number;
  paidLeaveEnabled: boolean; currency: string; effectiveFrom: string;
};
export type PayrollRecord = {
  _id: string; staffId: any; departmentId?: any; month: number; year: number; period: string;
  attendance: { presentDays:number; lateDays:number; halfDays:number; absentDays:number; paidLeaveDays:number; unpaidLeaveDays:number; weekOffDays:number; payableDays:number; workingDays:number };
  basicSalary:number; grossEarnings:number; totalDeductions:number; netSalary:number;
  allowances:{name:string;amount:number;category?:string}[]; deductions:{name:string;amount:number;category?:string}[];
  status:PayrollStatus; paymentReference?:string; rejectionReason?:string;
};

async function request<T>(path:string, options:RequestInit={}):Promise<T>{
  const token = typeof window !== "undefined" ? localStorage.getItem("pharmaos_token") : null;
  const response = await fetch(`${API_URL}/hospital/payroll${path}`, {
    ...options, headers:{"Content-Type":"application/json",...(token?{Authorization:`Bearer ${token}`}:{ }),...options.headers}, cache:"no-store"
  });
  const body = await response.json().catch(()=>({}));
  if(!response.ok) throw new Error(body?.message || body?.error || `Request failed (${response.status})`);
  return body as T;
}
export const payrollApi = {
  structures:()=>request<any>("/salary-structures"),
  createStructure:(data:SalaryStructurePayload)=>request<any>("/salary-structures",{method:"POST",body:JSON.stringify(data)}),
  generate:(month:number,year:number)=>request<any>("/generate",{method:"POST",body:JSON.stringify({month,year})}),
  list:(filters:Record<string,string|number|undefined>)=>{
    const p=new URLSearchParams(); Object.entries(filters).forEach(([k,v])=>{if(v!==undefined&&v!=="")p.set(k,String(v));});
    return request<any>(`/?${p.toString()}`);
  },
  summary:(month:number,year:number)=>request<any>(`/summary?month=${month}&year=${year}`),
  get:(id:string)=>request<any>(`/${id}`),
  submit:(id:string)=>request<any>(`/${id}/submit`,{method:"PATCH"}),
  approve:(id:string)=>request<any>(`/${id}/approve`,{method:"PATCH"}),
  reject:(id:string,reason:string)=>request<any>(`/${id}/reject`,{method:"PATCH",body:JSON.stringify({reason})}),
  pay:(id:string,payload:any)=>request<any>(`/${id}/pay`,{method:"PATCH",body:JSON.stringify(payload)}),
};
export async function downloadPayslipPdf(id:string){
  const token=localStorage.getItem("pharmaos_token");
  const response=await fetch(`${API_URL}/hospital/payroll/${id}/payslip/pdf`,{headers:token?{Authorization:`Bearer ${token}`}:{ }});
  if(!response.ok){const b=await response.json().catch(()=>({}));throw new Error(b?.message||"Payslip download failed.");}
  const url=URL.createObjectURL(await response.blob()); const a=document.createElement("a");
  a.href=url;a.download=`payslip-${id}.pdf`;document.body.appendChild(a);a.click();a.remove();URL.revokeObjectURL(url);
}
