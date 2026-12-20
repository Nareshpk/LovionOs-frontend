import { API_URL } from "@/lib/api";
export type AnalyticsData={
 range:{from:string;to:string};
 kpis:{totalPatients:number;newPatients:number;patientGrowth:number;opdVisits:number;opdGrowth:number;
 admissions:number;admissionGrowth:number;discharges:number;billed:number;collected:number;
 outstanding:number;invoiceCount:number;revenueGrowth:number};
 beds:{total:number;occupied:number;available:number;reserved:number;maintenance:number;occupancyRate:number};
 bedStatus:{status:string;count:number}[];
 departments:{department:string;visits:number}[];
 pharmacy:{medicineCount:number;lowStock:number;expired:number;stockUnits:number};
 dailyRevenue:{date:string;billed:number;collected:number}[];
 appointmentStatuses:{status:string;count:number}[];
};
export async function getHospitalAnalytics(from:string,to:string):Promise<AnalyticsData>{
 const token=typeof window!=="undefined"?localStorage.getItem("pharmaos_token"):null;
 if(!token) throw new Error("Please login again. Authentication token not found.");
 const q=new URLSearchParams({from,to});
 const response=await fetch(`${API_URL}/hospital/analytics/overview?${q}`,{
  headers:{Authorization:`Bearer ${token}`},cache:"no-store"
 });
 const result=await response.json().catch(()=>null);
 if(!response.ok||!result?.success) throw new Error(result?.message||"Failed to load analytics");
 return result.data as AnalyticsData;
}
