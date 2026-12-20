import PaymentView from "@/components/payments/payment-view";
export default async function PaymentDetailsPage({params}:{params:Promise<{id:string}>}){ const {id}=await params; return <PaymentView id={id}/>; }
