import LedgerView from "@/components/accounts/ledger-view";
export default async function Page({ params }: { params: Promise<{ accountId: string }> }) { const { accountId } = await params; return <LedgerView accountId={accountId}/>; }
