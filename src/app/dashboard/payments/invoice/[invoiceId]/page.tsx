import InvoicePaymentHistory from "@/components/payments/invoice-payment-history";
export default async function InvoicePaymentHistoryPage({params}:{params:Promise<{invoiceId:string}>}){ const {invoiceId}=await params; return <InvoicePaymentHistory invoiceId={invoiceId}/>; }
